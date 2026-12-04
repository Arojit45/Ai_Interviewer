import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CandidateProvider } from '../store/CandidateProvider';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { PublicOnlyRoute } from '../components/auth/PublicOnlyRoute';
import LandingPage from '../features/landing/LandingPage';
import LoginPage from '../features/auth/LoginPage';
import SignUpPage from '../features/auth/SignUpPage';
import { authApi } from '../services/api/authApi';

vi.mock('../services/api/authApi', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    getMe: vi.fn(),
  },
}));

function renderAppAt(initialPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CandidateProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignUpPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>Private Dashboard</div>} />
              <Route path="/setup" element={<div>Private Setup</div>} />
              <Route path="/interview/:sessionId" element={<div>Private Interview</div>} />
              <Route path="*" element={<div>Private Fallback</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CandidateProvider>
    </QueryClientProvider>
  );
}

describe('Authentication and Route Protection', () => {
  it('renders Landing page with Log In and Sign Up buttons and navigates to Sign Up', async () => {
    const user = userEvent.setup();
    renderAppAt('/');

    expect(
      screen.getByText(/Ace Your Next Interview with/i)
    ).toBeInTheDocument();

    const signUpBtn = screen.getByRole('button', { name: /^Sign Up$/i });
    const logInBtn = screen.getByRole('button', { name: /^Log In$/i });
    expect(signUpBtn).toBeInTheDocument();
    expect(logInBtn).toBeInTheDocument();

    await user.click(signUpBtn);
    expect(await screen.findByText(/Create your account/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users trying to reach protected routes to /login', async () => {
    renderAppAt('/dashboard');
    expect(await screen.findByText(/Log in to your account/i)).toBeInTheDocument();
    expect(screen.queryByText('Private Dashboard')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users trying to reach interview workspace to /login', async () => {
    renderAppAt('/interview/some-session-id');
    expect(await screen.findByText(/Log in to your account/i)).toBeInTheDocument();
    expect(screen.queryByText('Private Interview')).not.toBeInTheDocument();
  });

  it('registers a user with username, email, phoneNumber, and password and handles duplicate email', async () => {
    authApi.register
      .mockRejectedValueOnce(new Error('An account with this email already exists.'))
      .mockResolvedValueOnce({
        accessToken: 'jwt-token-123',
        tokenType: 'Bearer',
        expiresInSeconds: 86400,
        user: {
          id: 'user-1',
          username: 'Jane Doe',
          email: 'jane@example.com',
          phoneNumber: '+91 9876543210',
        },
      });
    authApi.getMe.mockResolvedValue({
      id: 'user-1',
      username: 'Jane Doe',
      email: 'jane@example.com',
      phoneNumber: '+91 9876543210',
    });

    const user = userEvent.setup();
    renderAppAt('/signup');

    await user.type(screen.getByLabelText(/User name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/Email address/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/Phone number/i), '+91 9876543210');
    await user.type(screen.getByLabelText('Password'), 'Password123');

    await user.click(screen.getByRole('button', { name: /Sign Up/i }));
    expect(await screen.findByText(/An account with this email already exists/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Sign Up/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        username: 'Jane Doe',
        email: 'jane@example.com',
        phoneNumber: '+91 9876543210',
        password: 'Password123',
      });
    });

    expect(await screen.findByText('Private Dashboard')).toBeInTheDocument();
  });

  it('logs in with email and password and redirects to originally requested protected route', async () => {
    authApi.login.mockResolvedValue({
      accessToken: 'jwt-login-token',
      tokenType: 'Bearer',
      expiresInSeconds: 86400,
      user: {
        id: 'user-2',
        username: 'Alex',
        email: 'alex@example.com',
        phoneNumber: '9876543210',
      },
    });
    authApi.getMe.mockResolvedValue({
      id: 'user-2',
      username: 'Alex',
      email: 'alex@example.com',
      phoneNumber: '9876543210',
    });

    const user = userEvent.setup();
    renderAppAt('/setup');

    // Redirected to login first
    expect(await screen.findByText(/Log in to your account/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass99');
    await user.click(screen.getByRole('button', { name: /Log In/i }));

    expect(await screen.findByText('Private Setup')).toBeInTheDocument();
  });
});
