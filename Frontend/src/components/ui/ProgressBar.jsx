import { cn } from '../../utils/formatters';

export function ProgressBar({ value = 0, max = 100, tone = 'primary', label, className = '' }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  const barColors = {
    primary: 'bg-[var(--color-primary)]',
    success: 'bg-[var(--color-success)]',
    warning: 'bg-[var(--color-warning)]',
    danger: 'bg-[var(--color-danger)]',
  };

  return (
    <div
      className={cn('w-full h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden', className)}
      role="progressbar"
      aria-label={label || 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-200', barColors[tone] || barColors.primary)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
