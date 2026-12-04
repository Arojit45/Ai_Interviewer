import { Square, Volume2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AiCoachAvatar } from '../../components/common/AiCoachAvatar';
import { VOICE_STATES } from '../../constants/interview';
import { AudioWaveform } from './AudioWaveform';

const STATE_LABELS = {
  [VOICE_STATES.IDLE]: { label: 'Ready to ask', tone: 'neutral' },
  [VOICE_STATES.SPEAKING]: { label: 'Speaking question', tone: 'primary' },
  [VOICE_STATES.LISTENING]: { label: 'Listening to you', tone: 'success' },
  [VOICE_STATES.REVIEWING]: { label: 'Waiting for review', tone: 'info' },
  [VOICE_STATES.PROCESSING]: { label: 'Saving & queuing evaluation', tone: 'warning' },
  [VOICE_STATES.ERROR]: { label: 'Audio notice', tone: 'danger' },
  [VOICE_STATES.COMPLETED]: { label: 'Interview completed', tone: 'success' },
};

export function AiInterviewerCard({
  voiceState,
  ttsSupported,
  onRepeatQuestion,
  onStopSpeaking,
}) {
  const meta = STATE_LABELS[voiceState] || STATE_LABELS[VOICE_STATES.IDLE];
  const isSpeaking = voiceState === VOICE_STATES.SPEAKING;
  const isProcessing = voiceState === VOICE_STATES.PROCESSING;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[0_4px_20px_-8px_rgba(91,79,233,0.08)]">
      <div className="flex items-center gap-4">
        <AiCoachAvatar size="md" isSpeaking={isSpeaking} />
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              AI Interviewer
            </span>
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <AudioWaveform voiceState={voiceState} />
          </div>
          <p className="text-[13px] text-[var(--color-text-secondary)]">
            {isSpeaking
              ? 'Reading the current question aloud.'
              : voiceState === VOICE_STATES.LISTENING
                ? 'Speak clearly at your normal pace. Click Stop when done.'
                : voiceState === VOICE_STATES.REVIEWING
                  ? 'Review or edit your transcript before submitting.'
                  : 'Listen to the question or begin speaking when ready.'}
          </p>
        </div>
      </div>

      {ttsSupported && (
        <div className="flex items-center gap-2 shrink-0">
          {isSpeaking ? (
            <Button variant="secondary" size="sm" pill onClick={onStopSpeaking}>
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              Stop Audio
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              pill
              onClick={onRepeatQuestion}
              disabled={isProcessing}
            >
              <Volume2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              Repeat Question
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
