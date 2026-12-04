import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import InterviewWorkspacePage from '../features/interview-session/InterviewWorkspacePage';
import { sessionsApi } from '../services/api/sessionsApi';
import { questionsApi } from '../services/api/questionsApi';
import { answersApi } from '../services/api/answersApi';
import { saveAnswerDraft } from '../store/sessionRecovery';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/sessionsApi', () => ({
  sessionsApi: {
    getSession: vi.fn(),
    startSession: vi.fn(),
    completeSession: vi.fn(),
    cancelSession: vi.fn(),
  },
}));

vi.mock('../services/api/questionsApi', () => ({
  questionsApi: {
    getCurrentQuestion: vi.fn(),
    skipQuestion: vi.fn(),
  },
}));

vi.mock('../services/api/answersApi', () => ({
  answersApi: {
    submitAnswer: vi.fn(),
  },
}));

describe('InterviewWorkspacePage', () => {
  const baseSession = {
    id: 'sess-123',
    targetRole: 'Senior Java Engineer',
    selectedTopics: ['Java', 'Spring Boot'],
    difficulty: 'MEDIUM',
    totalQuestions: 2,
    currentQuestionIndex: 0,
    status: 'IN_PROGRESS',
  };

  const q1 = {
    id: 'q-1',
    sessionId: 'sess-123',
    questionText: 'How does ConcurrentHashMap achieve thread safety?',
    topic: 'Java',
    difficulty: 'MEDIUM',
    questionOrder: 1,
  };

  it('shows honest manual fallback when SpeechRecognition is unsupported and submits edited transcript', async () => {
    sessionsApi.getSession.mockResolvedValue(baseSession);
    questionsApi.getCurrentQuestion.mockResolvedValue(q1);
    answersApi.submitAnswer.mockResolvedValue({
      id: 'ans-1',
      status: 'SUBMITTED',
      evaluationJobStatus: 'PENDING',
    });

    const user = userEvent.setup();
    renderWithProviders(<InterviewWorkspacePage />, {
      initialEntries: ['/interview/sess-123'],
      routePath: '/interview/:sessionId',
    });

    expect(
      await screen.findByText('How does ConcurrentHashMap achieve thread safety?')
    ).toBeInTheDocument();
    expect(screen.getByText(/Manual answer mode/i)).toBeInTheDocument();

    const editor = screen.getByLabelText(/Your Answer Transcript/i);
    fireEvent.change(editor, {
      target: { value: 'It uses CAS and synchronized bucket nodes in Java 8.' },
    });

    const submitBtn = screen.getByRole('button', { name: /Submit Answer/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(answersApi.submitAnswer).toHaveBeenCalledTimes(1);
    });
    expect(answersApi.submitAnswer).toHaveBeenCalledWith(
      'sess-123',
      expect.objectContaining({
        questionId: 'q-1',
        transcript: 'It uses CAS and synchronized bucket nodes in Java 8.',
        idempotencyKey: expect.any(String),
      })
    );
  });

  it('handles microphone permission denial gracefully and prevents submission while listening', async () => {
    let recognitionInstance = null;
    class MockSpeechRecognition {
      constructor() {
        recognitionInstance = this;
      }
      start() {
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    window.SpeechRecognition = MockSpeechRecognition;

    sessionsApi.getSession.mockResolvedValue(baseSession);
    questionsApi.getCurrentQuestion.mockResolvedValue(q1);

    const user = userEvent.setup();
    renderWithProviders(<InterviewWorkspacePage />, {
      initialEntries: ['/interview/sess-123'],
      routePath: '/interview/:sessionId',
    });

    await screen.findByText('How does ConcurrentHashMap achieve thread safety?');

    // Type something first, then start listening
    const editor = screen.getByLabelText(/Your Answer Transcript/i);
    fireEvent.change(editor, { target: { value: 'Partial answer' } });

    await user.click(screen.getByRole('button', { name: /Start listening/i }));

    // While listening, Submit Answer must be disabled
    expect(screen.getByRole('button', { name: /Submit Answer/i })).toBeDisabled();

    // Simulate browser mic permission denial
    act(() => {
      recognitionInstance.onerror?.({ error: 'not-allowed' });
    });

    expect(await screen.findByText(/Microphone permission was denied/i)).toBeInTheDocument();
    // Transcript must be preserved
    expect(screen.getByLabelText(/Your Answer Transcript/i)).toHaveValue('Partial answer');
  });

  it('recovers unsubmitted transcript draft after refresh and prevents duplicate submissions', async () => {
    saveAnswerDraft('sess-123', 'q-1', {
      transcript: 'Recovered transcript after page reload',
      durationSeconds: 18,
      idempotencyKey: 'fixed-idem-key-1',
    });

    sessionsApi.getSession.mockResolvedValue(baseSession);
    questionsApi.getCurrentQuestion.mockResolvedValue(q1);

    let resolveSubmit;
    answersApi.submitAnswer.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );

    const user = userEvent.setup();
    renderWithProviders(<InterviewWorkspacePage />, {
      initialEntries: ['/interview/sess-123'],
      routePath: '/interview/:sessionId',
    });

    const editor = await screen.findByLabelText(/Your Answer Transcript/i);
    expect(editor).toHaveValue('Recovered transcript after page reload');

    const submitBtn = screen.getByRole('button', { name: /Submit Answer/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(answersApi.submitAnswer).toHaveBeenCalledTimes(1);
    expect(answersApi.submitAnswer).toHaveBeenCalledWith(
      'sess-123',
      expect.objectContaining({
        idempotencyKey: 'fixed-idem-key-1',
      })
    );

    act(() => {
      resolveSubmit({ id: 'ans-1', status: 'SUBMITTED' });
    });
  });

  it('allows skipping current question and navigates when interview finishes', async () => {
    sessionsApi.getSession.mockResolvedValue({ ...baseSession, totalQuestions: 1 });
    questionsApi.getCurrentQuestion.mockResolvedValue(q1);
    questionsApi.skipQuestion.mockResolvedValue({
      answerId: 'ans-skip',
      sessionId: 'sess-123',
      questionId: 'q-1',
      sessionStatus: 'COMPLETED',
      currentQuestionIndex: 1,
      remainingQuestions: 0,
    });

    const user = userEvent.setup();
    renderWithProviders(<InterviewWorkspacePage />, {
      initialEntries: ['/interview/sess-123'],
      routePath: '/interview/:sessionId',
    });

    await screen.findByText('How does ConcurrentHashMap achieve thread safety?');
    await user.click(screen.getByRole('button', { name: /Skip Question/i }));

    await waitFor(() => {
      expect(questionsApi.skipQuestion).toHaveBeenCalledWith('sess-123', 'q-1');
      expect(screen.getByTestId('navigated-route')).toBeInTheDocument();
    });
  });
});
