import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReportPage from '../features/interview-report/ReportPage';
import { sessionsApi } from '../services/api/sessionsApi';
import { evaluationApi } from '../services/api/evaluationApi';
import { reportsApi } from '../services/api/reportsApi';
import { questionsApi } from '../services/api/questionsApi';
import { answersApi } from '../services/api/answersApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/sessionsApi', () => ({
  sessionsApi: { getSession: vi.fn() },
}));
vi.mock('../services/api/evaluationApi', () => ({
  evaluationApi: { getEvaluationStatus: vi.fn(), triggerEvaluation: vi.fn() },
}));
vi.mock('../services/api/reportsApi', () => ({
  reportsApi: { getReport: vi.fn() },
}));
vi.mock('../services/api/questionsApi', () => ({
  questionsApi: { listQuestions: vi.fn() },
}));
vi.mock('../services/api/answersApi', () => ({
  answersApi: { listAnswers: vi.fn(), getAnswerDetail: vi.fn() },
}));

describe('ReportPage', () => {
  it('renders pending evaluation progress when session is EVALUATION_PENDING', async () => {
    sessionsApi.getSession.mockResolvedValue({
      id: 'sess-pend',
      targetRole: 'Backend Engineer',
      selectedTopics: ['Java'],
      difficulty: 'MEDIUM',
      status: 'EVALUATION_PENDING',
      createdAt: '2026-12-04T10:00:00Z',
    });
    evaluationApi.getEvaluationStatus.mockResolvedValue({
      sessionId: 'sess-pend',
      sessionStatus: 'EVALUATION_PENDING',
      submittedAnswers: 3,
      completedJobs: 1,
      pendingJobs: 1,
      processingJobs: 1,
      failedJobs: 0,
      reportReady: false,
    });
    questionsApi.listQuestions.mockResolvedValue({ content: [] });
    answersApi.listAnswers.mockResolvedValue({ content: [] });

    renderWithProviders(<ReportPage />, {
      initialEntries: ['/reports/sess-pend'],
      routePath: '/reports/:sessionId',
    });

    expect(await screen.findByText(/Evaluating your interview responses/i)).toBeInTheDocument();
    expect(await screen.findByText(/Completed 1 of 3 submitted/i)).toBeInTheDocument();
  });

  it('renders complete evaluation report with dimension scores and per-question feedback', async () => {
    sessionsApi.getSession.mockResolvedValue({
      id: 'sess-done',
      targetRole: 'Senior Java Developer',
      selectedTopics: ['Java'],
      difficulty: 'MEDIUM',
      status: 'COMPLETED',
      createdAt: '2026-12-04T10:00:00Z',
    });
    evaluationApi.getEvaluationStatus.mockResolvedValue({
      sessionId: 'sess-done',
      sessionStatus: 'COMPLETED',
      submittedAnswers: 1,
      completedJobs: 1,
      pendingJobs: 0,
      processingJobs: 0,
      failedJobs: 0,
      reportReady: true,
    });
    reportsApi.getReport.mockResolvedValue({
      reportId: 'rep-1',
      sessionId: 'sess-done',
      targetRole: 'Senior Java Developer',
      difficulty: 'MEDIUM',
      totalQuestions: 1,
      answeredCount: 1,
      skippedCount: 0,
      overallScore: 84,
      overallSummary: 'Strong performance for Senior Java Developer.',
      strengths: ['Accurate HashMap contract explanation'],
      improvementAreas: ['Include bucket collision example'],
      recommendations: ['Practice tracing Java 8 treeify thresholds'],
      topicBreakdown: [
        { topic: 'Java', questionCount: 1, answeredCount: 1, skippedCount: 0, averageScore: 84 },
      ],
      generatedAt: '2026-12-04T10:15:00Z',
    });
    questionsApi.listQuestions.mockResolvedValue({
      content: [
        {
          id: 'q-1',
          questionText: 'Explain equals and hashCode.',
          topic: 'Java',
          difficulty: 'MEDIUM',
          questionOrder: 1,
        },
      ],
    });
    answersApi.listAnswers.mockResolvedValue({
      content: [{ id: 'a-1', questionId: 'q-1', status: 'SUBMITTED' }],
    });
    answersApi.getAnswerDetail.mockResolvedValue({
      id: 'a-1',
      questionId: 'q-1',
      status: 'SUBMITTED',
      transcript: 'Equal objects must have equal hash codes.',
      answerDurationSeconds: 30,
      evaluation: {
        technicalAccuracy: 85,
        depth: 80,
        relevance: 90,
        clarity: 84,
        communication: 82,
        overallScore: 84,
        strengths: ['Clear statement of contract'],
        weaknesses: ['Brief on HashMap collisions'],
        feedback: 'Accurate and concise explanation.',
        status: 'COMPLETED',
      },
    });

    renderWithProviders(<ReportPage />, {
      initialEntries: ['/reports/sess-done'],
      routePath: '/reports/:sessionId',
    });

    expect(await screen.findByText('Strong performance for Senior Java Developer.')).toBeInTheDocument();
    expect(screen.getByText('Explain equals and hashCode.')).toBeInTheDocument();
    expect(await screen.findByText('Accurate and concise explanation.')).toBeInTheDocument();
    expect(screen.getByText('Equal objects must have equal hash codes.')).toBeInTheDocument();
  });
});
