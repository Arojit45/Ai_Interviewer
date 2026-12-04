import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render } from '@testing-library/react';
import { CandidateProvider } from '../store/CandidateProvider';

export function renderWithProviders(ui, { initialEntries = ['/'], routePath = '*' } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CandidateProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path={routePath} element={ui} />
            <Route path="*" element={<div data-testid="navigated-route">Navigated</div>} />
          </Routes>
        </MemoryRouter>
      </CandidateProvider>
    </QueryClientProvider>
  );
}
