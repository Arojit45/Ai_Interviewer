import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DashboardPage from '../features/dashboard/DashboardPage';
import { sessionsApi } from '../services/api/sessionsApi';
import { reportsApi } from '../services/api/reportsApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/sessionsApi', () => ({
  sessionsApi: {
    listSessions: vi.fn(),
  },
}));

vi.mock('../services/api/reportsApi', () => ({
  reportsApi: {
    getReport: vi.fn(),
  },
}));

describe('DashboardPage', () => {
  it('renders encouraging empty state when candidate has no sessions', async () => {
    sessionsApi.listSessions.mockResolvedValue({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      last: true,
    });

    renderWithProviders(<DashboardPage />, { initialEntries: ['/dashboard'], routePath: '/dashboard' });

    expect(
      await screen.findByText(/Ready for your first AI voice mock interview/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Your First Mock Interview/i })).toBeInTheDocument();
  });

  it('displays real stats, topic performance, and recent interviews from backend data', async () => {
    sessionsApi.listSessions.mockResolvedValue({
      content: [
        {
          id: 'sess-1',
          selectedTopics: ['Java', 'Spring Boot'],
          targetRole: 'Senior Java Engineer',
          difficulty: 'MEDIUM',
          totalQuestions: 4,
          currentQuestionIndex: 4,
          status: 'COMPLETED',
          createdAt: '2026-12-04T10:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      last: true,
    });

    reportsApi.getReport.mockResolvedValue({
      reportId: 'rep-1',
      sessionId: 'sess-1',
      overallScore: 86,
      improvementAreas: ['Expand on thread pinning edge cases'],
      topicBreakdown: [
        { topic: 'Java', questionCount: 2, answeredCount: 2, skippedCount: 0, averageScore: 88 },
      ],
    });

    renderWithProviders(<DashboardPage />, { initialEntries: ['/dashboard'], routePath: '/dashboard' });

    expect(await screen.findByText('Senior Java Engineer')).toBeInTheDocument();
    expect(await screen.findAllByText('86/100')).not.toHaveLength(0);
    expect(await screen.findByText('Expand on thread pinning edge cases')).toBeInTheDocument();
    expect(screen.getByText('Best Score')).toBeInTheDocument();
    expect(screen.getByText('Performance Overview')).toBeInTheDocument();
    expect(screen.getByText('Topic-wise Performance')).toBeInTheDocument();
  });

  it('shows error state and retries on API failure', async () => {
    sessionsApi.listSessions
      .mockRejectedValueOnce(new Error('Backend unavailable'))
      .mockResolvedValueOnce({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, { initialEntries: ['/dashboard'], routePath: '/dashboard' });

    expect(await screen.findByText(/Unable to load your interview dashboard/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText(/Ready for your first AI voice mock interview/i)).toBeInTheDocument();
    });
  });
});
