import { getScoreTone } from '../../utils/formatters';

export function ScoreRing({ score, size = 88, strokeWidth = 8, label = 'Overall Score' }) {
  const safeScore = score === null || score === undefined ? 0 : Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  const strokeColor =
    score === null || score === undefined
      ? 'var(--color-border-strong)'
      : safeScore >= 80
        ? 'var(--color-success)'
        : safeScore >= 60
          ? 'var(--color-primary)'
          : safeScore >= 40
            ? 'var(--color-warning)'
            : 'var(--color-danger)';

  const tone = getScoreTone(score);

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-surface-secondary)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[20px] font-bold text-[var(--color-text-primary)] leading-none">
            {score === null || score === undefined ? '—' : safeScore}
          </span>
          {score !== null && score !== undefined && (
            <span className="text-[11px] text-[var(--color-text-muted)] mt-0.5">/ 100</span>
          )}
        </div>
      </div>
      {label && (
        <span className={`text-[12px] font-medium ${tone.text}`}>
          {label}: {tone.label}
        </span>
      )}
    </div>
  );
}
