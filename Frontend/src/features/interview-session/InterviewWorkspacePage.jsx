import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PlayCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { SESSION_STATUS } from '../../constants/interview';
import { useCurrentQuestion, useSessionDetail } from '../../hooks/useInterviewQueries';
import { sessionsApi } from '../../services/api/sessionsApi';
import { queryKeys } from '../../services/api/queryKeys';
import { stopSpeech } from '../../services/speech/ttsService';
import { stopActiveRecognition } from '../../services/speech/sttService';
import { useCandidate } from '../../store/useCandidate';
import { clearActiveSessionIdIfMatches, setActiveSessionId } from '../../store/sessionRecovery';
import { ActiveQuestionStage } from './ActiveQuestionStage';
import { InterviewTopBar } from './InterviewTopBar';

export default function InterviewWorkspacePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { settings } = useCandidate();

  const sessionQuery = useSessionDetail(sessionId);
  const session = sessionQuery.data;

  const isInProgress = session?.status === SESSION_STATUS.IN_PROGRESS;
  const currentQuestionQuery = useCurrentQuestion(sessionId, isInProgress);
  const currentQuestion = currentQuestionQuery.data;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [endDialogOpen, setEndDialogOpen] = useState(false);

  // Session recovery & redirects for terminal/pending states
  useEffect(() => {
    if (!session) return;
    if (
      session.status === SESSION_STATUS.EVALUATION_PENDING ||
      session.status === SESSION_STATUS.COMPLETED ||
      session.status === SESSION_STATUS.FAILED
    ) {
      stopSpeech();
      stopActiveRecognition();
      clearActiveSessionIdIfMatches(session.id);
      navigate(`/reports/${session.id}`, { replace: true });
    } else if (
      session.status === SESSION_STATUS.IN_PROGRESS ||
      session.status === SESSION_STATUS.CREATED
    ) {
      setActiveSessionId(session.id);
    } else if (session.status === SESSION_STATUS.CANCELLED) {
      stopSpeech();
      stopActiveRecognition();
      clearActiveSessionIdIfMatches(session.id);
    }
  }, [session, navigate]);

  // Elapsed interview timer
  useEffect(() => {
    if (!isInProgress || timerPaused) return undefined;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isInProgress, timerPaused]);

  const startSessionMutation = useMutation({
    mutationFn: () => sessionsApi.startSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(sessionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.questions.current(sessionId) });
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => sessionsApi.completeSession(sessionId),
    onSuccess: () => {
      stopSpeech();
      stopActiveRecognition();
      clearActiveSessionIdIfMatches(sessionId);
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
      navigate(`/reports/${sessionId}`, { replace: true });
    },
    onError: (err) => {
      setEndDialogOpen(false);
      setActionError(err?.message || 'Could not complete interview session.');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => sessionsApi.cancelSession(sessionId),
    onSuccess: () => {
      stopSpeech();
      stopActiveRecognition();
      clearActiveSessionIdIfMatches(sessionId);
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
      navigate('/dashboard', { replace: true });
    },
    onError: (err) => {
      setEndDialogOpen(false);
      setActionError(err?.message || 'Could not cancel interview session.');
    },
  });

  if (sessionQuery.isLoading) {
    return (
      <div className="min-h-screen ambient-lavender-bg p-6">
        <div className="max-w-4xl mx-auto">
          <PageSkeleton />
        </div>
      </div>
    );
  }

  if (sessionQuery.isError || !session) {
    return (
      <div className="min-h-screen ambient-lavender-bg p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <ErrorState
            title="Could not load interview session"
            message={sessionQuery.error?.message}
            onRetry={() => sessionQuery.refetch()}
            action={
              <Button variant="secondary" onClick={() => navigate('/dashboard')}>
                Back to Dashboard
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  if (session.status === SESSION_STATUS.CREATED) {
    return (
      <div className="min-h-screen ambient-lavender-bg flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardContent className="p-8 text-center space-y-5">
            <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
              Ready for your {session.targetRole} interview
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              {session.totalQuestions} questions · {session.difficulty} difficulty · Topics:{' '}
              {session.selectedTopics.join(', ')}
            </p>
            <div className="flex items-center justify-center gap-3">
              <Button variant="secondary" className="rounded-full" onClick={() => navigate('/dashboard')}>
                Back
              </Button>
              <Button
                size="lg"
                className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA]"
                loading={startSessionMutation.isPending}
                onClick={() => startSessionMutation.mutate()}
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Begin Interview
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session.status === SESSION_STATUS.CANCELLED) {
    return (
      <div className="min-h-screen ambient-lavender-bg flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardContent className="p-8 text-center space-y-4">
            <h1 className="text-[22px] font-bold text-[var(--color-text-primary)]">
              Interview Cancelled
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              This interview session was cancelled and cannot be resumed.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="secondary" onClick={() => navigate('/dashboard')}>
                Dashboard
              </Button>
              <Button onClick={() => navigate('/setup')}>Start New Interview</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const displayQuestionNum = Math.min(session.currentQuestionIndex + 1, session.totalQuestions);

  return (
    <div className="min-h-screen ambient-lavender-bg flex flex-col">
      <InterviewTopBar
        targetRole={session.targetRole}
        currentNumber={displayQuestionNum}
        totalQuestions={session.totalQuestions}
        topic={currentQuestion?.topic}
        difficulty={currentQuestion?.difficulty || session.difficulty}
        elapsedSeconds={elapsedSeconds}
        timerPaused={timerPaused}
        onToggleTimer={() => setTimerPaused((p) => !p)}
        onRequestEndInterview={() => setEndDialogOpen(true)}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {actionError && <ErrorState title="Session action failed" message={actionError} />}

        {currentQuestionQuery.isLoading ? (
          <PageSkeleton />
        ) : currentQuestionQuery.isError ? (
          <ErrorState
            title="Could not load current question"
            message={currentQuestionQuery.error?.message}
            onRetry={() => {
              sessionQuery.refetch();
              currentQuestionQuery.refetch();
            }}
          />
        ) : currentQuestion ? (
          <ActiveQuestionStage
            key={currentQuestion.id}
            sessionId={sessionId}
            session={session}
            currentQuestion={currentQuestion}
            settings={settings}
            submissionNotice={submissionNotice}
            onSubmissionNotice={setSubmissionNotice}
            onCompletedSession={() => navigate(`/reports/${sessionId}`, { replace: true })}
          />
        ) : null}
      </main>

      <Dialog
        open={endDialogOpen}
        title="End this interview session?"
        description={
          session.currentQuestionIndex > 0
            ? `You have answered or skipped ${session.currentQuestionIndex} of ${session.totalQuestions} questions. You can finish now to generate a report from your submitted answers, or cancel the session.`
            : 'You have not submitted any answers yet. Cancelling will close this session permanently.'
        }
        cancelLabel="Keep Interviewing"
        confirmLabel={session.currentQuestionIndex > 0 ? 'Finish & Evaluate' : 'Cancel Interview'}
        confirmVariant={session.currentQuestionIndex > 0 ? 'primary' : 'danger'}
        loading={completeMutation.isPending || cancelMutation.isPending}
        onClose={() => setEndDialogOpen(false)}
        onConfirm={() => {
          if (session.currentQuestionIndex > 0) {
            completeMutation.mutate();
          } else {
            cancelMutation.mutate();
          }
        }}
      >
        {session.currentQuestionIndex > 0 && (
          <div className="pt-2">
            <Button
              variant="dangerOutline"
              size="sm"
              loading={cancelMutation.isPending}
              disabled={completeMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              Discard & Cancel Session Instead
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
