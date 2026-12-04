import { Clock, LogOut, Pause, Play } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { formatDuration } from '../../utils/formatters';

export function InterviewTopBar({
  targetRole,
  currentNumber,
  totalQuestions,
  topic,
  difficulty,
  elapsedSeconds,
  timerPaused,
  onToggleTimer,
  onRequestEndInterview,
}) {
  return (
    <header className="sticky top-0 z-20 bg-[var(--color-surface)]/95 backdrop-blur-xs border-b border-[var(--color-border)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo showSubtitle={false} size="sm" />
          <div className="h-6 w-px bg-[var(--color-border)] hidden sm:block" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[var(--color-text-primary)] truncate">
              {targetRole}
            </p>
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-secondary)] flex-wrap">
              <span className="font-medium text-[var(--color-primary)]">
                Question {String(currentNumber).padStart(2, '0')} / {String(totalQuestions).padStart(2, '0')}
              </span>
              {topic && <span>· {topic}</span>}
              {difficulty && <Badge tone="neutral">{difficulty}</Badge>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-secondary)] border border-[var(--color-border)]/70 text-[13px] font-medium text-[var(--color-text-primary)] tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{formatDuration(elapsedSeconds)}</span>
            <button
              type="button"
              onClick={onToggleTimer}
              aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
              className="ml-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              {timerPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>

          <Button variant="dangerOutline" size="sm" className="rounded-full" onClick={onRequestEndInterview}>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">End Interview</span>
            <span className="sm:hidden">End</span>
          </Button>
        </div>
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-2">
        <ProgressBar
          value={currentNumber - 1}
          max={totalQuestions}
          label="Interview question progress"
        />
      </div>
    </header>
  );
}
