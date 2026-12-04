import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Textarea } from '../../components/ui/Input';
import { formatDuration } from '../../utils/formatters';

export function TranscriptEditor({
  transcript,
  interimTranscript,
  isListening,
  isProcessing,
  sttSupported,
  voiceError,
  answerDurationSeconds,
  onChange,
  onDismissVoiceError,
}) {
  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-3">
      {voiceError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[var(--color-warning-light)] border border-[var(--color-warning)]/30 text-[13px] text-[var(--color-text-primary)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[var(--color-warning)] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{voiceError}</span>
          </div>
          {onDismissVoiceError && (
            <button
              type="button"
              onClick={onDismissVoiceError}
              className="text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {!sttSupported && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-info-light)] border border-[var(--color-info)]/20 text-[13px] text-[var(--color-text-primary)]">
          <CheckCircle2 className="h-4 w-4 text-[var(--color-info)] shrink-0" aria-hidden="true" />
          <span>
            Manual answer mode: browser speech recognition is not available, so you can type your
            response directly below.
          </span>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="answer-transcript-editor"
            className="text-[14px] font-medium text-[var(--color-text-primary)]"
          >
            Your Answer Transcript
          </label>
          <div className="flex items-center gap-3 text-[12px] text-[var(--color-text-secondary)] tabular-nums">
            <span>{wordCount} words</span>
            <span>Duration: {formatDuration(answerDurationSeconds)}</span>
          </div>
        </div>

        <Textarea
          id="answer-transcript-editor"
          rows={6}
          value={transcript}
          disabled={isProcessing}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isListening
              ? 'Listening... Your spoken words will appear here.'
              : sttSupported
                ? 'Click "Start Listening" to speak your answer, or type/edit your transcript directly here...'
                : 'Type your structured interview answer here...'
          }
          hint="You can pause, review, and edit your transcript before submitting. Submitting sends the transcript to the AI evaluator."
        />

        {isListening && interimTranscript && (
          <div
            aria-live="polite"
            className="p-3 rounded-lg bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-secondary)]"
          >
            <span className="font-medium text-[var(--color-success)] mr-2">Live capture:</span>
            <span>{interimTranscript}</span>
          </div>
        )}
      </div>
    </div>
  );
}
