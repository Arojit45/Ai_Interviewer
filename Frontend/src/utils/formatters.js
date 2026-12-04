export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getScoreTone(score) {
  if (score === null || score === undefined) {
    return { text: 'text-[var(--color-text-secondary)]', bg: 'bg-[var(--color-surface-secondary)]', label: 'Pending' };
  }
  if (score >= 80) {
    return { text: 'text-[var(--color-success)]', bg: 'bg-[var(--color-success-light)]', label: 'Strong' };
  }
  if (score >= 60) {
    return { text: 'text-[var(--color-primary)]', bg: 'bg-[var(--color-primary-light)]', label: 'Solid' };
  }
  if (score >= 40) {
    return { text: 'text-[var(--color-warning)]', bg: 'bg-[var(--color-warning-light)]', label: 'Developing' };
  }
  return { text: 'text-[var(--color-danger)]', bg: 'bg-[var(--color-danger-light)]', label: 'Needs Focus' };
}

export function getSessionStatusMeta(status) {
  switch (status) {
    case 'CREATED':
      return { label: 'Ready to Start', tone: 'info' };
    case 'IN_PROGRESS':
      return { label: 'In Progress', tone: 'primary' };
    case 'EVALUATION_PENDING':
      return { label: 'Evaluating', tone: 'warning' };
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'neutral' };
    case 'FAILED':
      return { label: 'Evaluation Failed', tone: 'danger' };
    default:
      return { label: status || 'Unknown', tone: 'neutral' };
  }
}
