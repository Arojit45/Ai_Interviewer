import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Send, SkipForward } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { ErrorState } from '../../components/feedback/ErrorState';
import { SESSION_STATUS, VOICE_STATES } from '../../constants/interview';
import { answersApi } from '../../services/api/answersApi';
import { questionsApi } from '../../services/api/questionsApi';
import { queryKeys } from '../../services/api/queryKeys';
import {
  clearActiveSessionIdIfMatches,
  clearAnswerDraft,
  getAnswerDraft,
  saveAnswerDraft,
} from '../../store/sessionRecovery';
import { generateIdempotencyKey } from '../../utils/formatters';
import { useVoiceAgent } from '../voice-agent/useVoiceAgent';
import { AiInterviewerCard } from '../voice-agent/AiInterviewerCard';
import { MicrophoneButton } from '../voice-agent/MicrophoneButton';
import { TranscriptEditor } from '../answer-capture/TranscriptEditor';

export function ActiveQuestionStage({
  sessionId,
  session,
  currentQuestion,
  settings,
  onCompletedSession,
  onSubmissionNotice,
  submissionNotice,
}) {
  const queryClient = useQueryClient();

  const [initialDraft] = useState(() => getAnswerDraft(sessionId, currentQuestion.id));
  const [transcript, setTranscript] = useState(() => initialDraft?.transcript || '');
  const [idempotencyKey] = useState(
    () => initialDraft?.idempotencyKey || generateIdempotencyKey()
  );
  const [actionError, setActionError] = useState('');
  const totalAnswerSecondsRef = useRef(initialDraft?.durationSeconds || 0);

  const handleAppendTranscript = useCallback((chunk) => {
    setTranscript((prev) => {
      const base = prev.trimEnd();
      return base ? `${base} ${chunk}` : chunk;
    });
  }, []);

  const voice = useVoiceAgent({
    transcript,
    onAppendTranscript: handleAppendTranscript,
    autoRead: settings.autoReadQuestions,
    speechRate: settings.speechRate,
    preferredVoiceUri: settings.preferredVoiceUri,
  });

  const {
    resetForQuestion,
    stopAllAudio,
    setListeningSeconds,
    listeningSeconds,
    markManualEdit,
    beginProcessing,
    markCompleted,
    voiceState,
    voiceError,
    ttsSupported,
    sttSupported,
    interimTranscript,
    speakQuestion,
    stopSpeaking,
    startListening,
    stopListening,
    clearError,
  } = voice;

  useEffect(() => {
    const hasDraft = Boolean((initialDraft?.transcript || '').trim());
    if (initialDraft?.durationSeconds) {
      setListeningSeconds(initialDraft.durationSeconds);
    }
    resetForQuestion(currentQuestion.questionText, { hasExistingDraft: hasDraft });
    return () => {
      stopAllAudio();
    };
  }, [currentQuestion.id, currentQuestion.questionText, initialDraft, resetForQuestion, setListeningSeconds, stopAllAudio]);

  // Persist unacknowledged transcript locally so refresh never loses work
  useEffect(() => {
    if (!transcript && listeningSeconds === 0) return;
    saveAnswerDraft(sessionId, currentQuestion.id, {
      transcript,
      durationSeconds: Math.max(totalAnswerSecondsRef.current, listeningSeconds),
      idempotencyKey,
    });
  }, [sessionId, currentQuestion.id, transcript, listeningSeconds, idempotencyKey]);

  const submitAnswerMutation = useMutation({
    mutationFn: async () => {
      const duration = Math.max(1, listeningSeconds || totalAnswerSecondsRef.current || 1);
      return answersApi.submitAnswer(sessionId, {
        questionId: currentQuestion.id,
        transcript: transcript.trim(),
        answerDurationSeconds: duration,
        idempotencyKey,
      });
    },
    onSuccess: async () => {
      clearAnswerDraft(sessionId, currentQuestion.id);
      onSubmissionNotice('Answer saved and queued for evaluation.');
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(sessionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.questions.current(sessionId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.answers.list(sessionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
    },
    onError: (err) => {
      setActionError(err?.message || 'Failed to submit answer. Your transcript is safely preserved.');
      markManualEdit(transcript);
    },
  });

  const skipQuestionMutation = useMutation({
    mutationFn: async () => questionsApi.skipQuestion(sessionId, currentQuestion.id),
    onSuccess: async (skipResult) => {
      clearAnswerDraft(sessionId, currentQuestion.id);
      onSubmissionNotice('Question skipped.');
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(sessionId) });
      if (
        skipResult?.sessionStatus === SESSION_STATUS.COMPLETED ||
        skipResult?.sessionStatus === SESSION_STATUS.EVALUATION_PENDING
      ) {
        markCompleted();
        clearActiveSessionIdIfMatches(sessionId);
        onCompletedSession();
      } else {
        await queryClient.invalidateQueries({ queryKey: queryKeys.questions.current(sessionId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
    },
    onError: (err) => {
      setActionError(err?.message || 'Failed to skip question.');
    },
  });

  const handleSubmitAnswer = () => {
    if (
      voiceState === VOICE_STATES.LISTENING ||
      submitAnswerMutation.isPending ||
      skipQuestionMutation.isPending
    ) {
      return;
    }
    if (!transcript.trim()) {
      setActionError('Please record or type an answer before submitting, or skip this question.');
      return;
    }
    stopAllAudio();
    onSubmissionNotice('');
    setActionError('');
    beginProcessing();
    submitAnswerMutation.mutate();
  };

  const handleSkipQuestion = () => {
    if (submitAnswerMutation.isPending || skipQuestionMutation.isPending) return;
    stopAllAudio();
    onSubmissionNotice('');
    setActionError('');
    beginProcessing();
    skipQuestionMutation.mutate();
  };

  const handleTranscriptEdit = (value) => {
    setTranscript(value);
    setActionError('');
    if (voiceState !== VOICE_STATES.LISTENING) {
      markManualEdit(value);
    }
  };

  const isBusy =
    voiceState === VOICE_STATES.PROCESSING ||
    submitAnswerMutation.isPending ||
    skipQuestionMutation.isPending;
  const isListening = voiceState === VOICE_STATES.LISTENING;

  return (
    <>
      <AiInterviewerCard
        voiceState={voiceState}
        ttsSupported={ttsSupported}
        onRepeatQuestion={() => speakQuestion(currentQuestion.questionText)}
        onStopSpeaking={stopSpeaking}
      />

      {/* Question Card */}
      <Card className="border-[var(--color-primary)]/15">
        <CardContent className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center rounded-full bg-[var(--color-primary-light)] px-3 py-1 text-[12px] font-semibold tracking-wider uppercase text-[var(--color-primary)]">
              QUESTION {String(currentQuestion.questionOrder).padStart(2, '0')} /{' '}
              {String(session.totalQuestions).padStart(2, '0')}
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-[12px] font-medium tracking-wide uppercase text-[var(--color-text-secondary)]">
              {currentQuestion.topic} · {currentQuestion.difficulty}
            </span>
          </div>

          <h1 className="text-[21px] sm:text-[24px] font-semibold text-[var(--color-text-primary)] leading-[1.45]">
            {currentQuestion.questionText}
          </h1>

          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Take your time to structure your answer.
          </p>
        </CardContent>
      </Card>

      {submissionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[var(--color-success-light)] border border-[var(--color-success)]/25 text-[14px] text-[var(--color-success)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submissionNotice}</span>
        </div>
      )}

      {actionError && (
        <ErrorState title="Action could not be completed" message={actionError} />
      )}

      <Card>
        <CardContent className="p-6 space-y-5">
          <TranscriptEditor
            transcript={transcript}
            interimTranscript={interimTranscript}
            isListening={isListening}
            isProcessing={isBusy}
            sttSupported={sttSupported}
            voiceError={voiceError}
            answerDurationSeconds={listeningSeconds}
            onChange={handleTranscriptEdit}
            onDismissVoiceError={clearError}
          />

          <div className="pt-4 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <MicrophoneButton
              isListening={isListening}
              sttSupported={sttSupported}
              disabled={isBusy}
              listeningSeconds={listeningSeconds}
              onStart={startListening}
              onStop={stopListening}
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <Button
                variant="secondary"
                className="rounded-full"
                onClick={handleSkipQuestion}
                disabled={isBusy || isListening}
                loading={skipQuestionMutation.isPending}
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                Skip Question
              </Button>

              <Button
                size="lg"
                className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA]"
                onClick={handleSubmitAnswer}
                disabled={isBusy || isListening || !transcript.trim()}
                loading={submitAnswerMutation.isPending}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit Answer
              </Button>
            </div>
          </div>

          {isListening && (
            <p className="text-[12px] text-[var(--color-text-secondary)] text-right">
              Stop listening first to review and submit your answer.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
