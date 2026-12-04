import { Mic, MicOff, Square } from 'lucide-react';
import { cn, formatDuration } from '../../utils/formatters';

export function MicrophoneButton({
  isListening,
  sttSupported,
  disabled,
  listeningSeconds,
  onStart,
  onStop,
}) {
  if (!sttSupported) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-secondary)]">
        <MicOff className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        <span>Voice transcription is unavailable in this browser. Type your answer above.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
      {isListening ? (
        <button
          type="button"
          onClick={onStop}
          disabled={disabled}
          aria-label="Stop listening"
          className={cn(
            'w-full sm:w-auto h-12 px-6 rounded-full font-medium text-[15px] inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-150',
            'bg-[var(--color-danger)] text-white hover:bg-[#c93b3b] ring-4 ring-[var(--color-danger-light)] shadow-xs'
          )}
        >
          <Square className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Stop Listening</span>
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[12px] font-semibold tabular-nums">
            {formatDuration(listeningSeconds)}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStart}
          disabled={disabled}
          aria-label="Start listening"
          className={cn(
            'w-full sm:w-auto h-12 px-6 rounded-full font-medium text-[15px] inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-150',
            'bg-gradient-to-r from-[#5B4FE9] to-[#6B5DF2] text-white hover:from-[#4A3ED6] hover:to-[#5B4FE9] ring-4 ring-[var(--color-primary-light)] shadow-[0_8px_20px_-6px_rgba(91,79,233,0.45)]',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
          <span>Start Listening</span>
        </button>
      )}
    </div>
  );
}
