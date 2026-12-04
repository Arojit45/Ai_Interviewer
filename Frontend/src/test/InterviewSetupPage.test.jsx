import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import InterviewSetupPage from '../features/interview-setup/InterviewSetupPage';
import { sessionsApi } from '../services/api/sessionsApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/sessionsApi', () => ({
  sessionsApi: {
    createSession: vi.fn(),
    startSession: vi.fn(),
  },
}));

describe('InterviewSetupPage', () => {
  it('validates role and topics before creating a session', async () => {
    const user = userEvent.setup();
    renderWithProviders(<InterviewSetupPage />, { initialEntries: ['/setup'], routePath: '/setup' });

    const roleInput = screen.getByLabelText(/Role title/i);
    await user.clear(roleInput);

    // Deselect default Java and Spring Boot topics
    await user.click(screen.getByRole('button', { name: /Core Language\s*Java/i }));
    await user.click(screen.getByRole('button', { name: /Backend Framework\s*Spring Boot/i }));

    await user.click(screen.getByRole('button', { name: /Start Interview/i }));

    expect(await screen.findByText(/Please enter a target role/i)).toBeInTheDocument();
    expect(screen.getByText(/Select at least 1 topic/i)).toBeInTheDocument();
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });

  it('creates and starts a backend session with selected topics, difficulty, and count', async () => {
    sessionsApi.createSession.mockResolvedValue({ id: 'sess-new', status: 'CREATED' });
    sessionsApi.startSession.mockResolvedValue({ id: 'sess-new', status: 'IN_PROGRESS' });

    const user = userEvent.setup();
    renderWithProviders(<InterviewSetupPage />, { initialEntries: ['/setup'], routePath: '/setup' });

    await user.click(screen.getByRole('button', { name: /Architecture\s*System Design/i }));
    await user.click(screen.getByRole('button', { name: /Hard/i }));
    await user.click(screen.getByRole('button', { name: /8 Qs/i }));
    await user.click(screen.getByRole('button', { name: /Start Interview/i }));

    await waitFor(() => {
      expect(sessionsApi.createSession).toHaveBeenCalledWith({
        targetRole: 'Backend Software Engineer',
        topics: ['Java', 'Spring Boot', 'System Design'],
        difficulty: 'HARD',
        questionCount: 8,
      });
    });

    await waitFor(() => {
      expect(sessionsApi.startSession).toHaveBeenCalledWith('sess-new');
      expect(screen.getByTestId('navigated-route')).toBeInTheDocument();
    });
  });
});
