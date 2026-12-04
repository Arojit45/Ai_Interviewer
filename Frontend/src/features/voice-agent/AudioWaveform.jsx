import { VOICE_STATES } from '../../constants/interview';
import { cn } from '../../utils/formatters';

const BAR_HEIGHTS_IDLE = [10, 14, 18, 14, 10];
const BAR_HEIGHTS_ACTIVE = [14, 24, 30, 22, 16];

export function AudioWaveform({ voiceState }) {
  const isSpeaking = voiceState === VOICE_STATES.SPEAKING;
  const isListening = voiceState === VOICE_STATES.LISTENING;
  const isActive = isSpeaking || isListening;

  const barColor = isListening
    ? 'bg-[var(--color-success)]'
    : isSpeaking
      ? 'bg-[var(--color-primary)]'
      : 'bg-[var(--color-border-strong)]';

  return (
    <div
      className="flex items-center justify-center gap-1.5 h-8"
      aria-hidden="true"
    >
      {BAR_HEIGHTS_IDLE.map((idleHeight, idx) => (
        <span
          key={idx}
          className={cn(
            'w-1 rounded-full transition-all duration-200',
            barColor,
            isActive && 'animate-pulse'
          )}
          style={{
            height: `${isActive ? BAR_HEIGHTS_ACTIVE[idx] : idleHeight}px`,
            animationDelay: isActive ? `${idx * 120}ms` : undefined,
          }}
        />
      ))}
    </div>
  );
}
