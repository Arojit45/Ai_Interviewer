import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart2,
  Briefcase,
  Calendar,
  Clock,
  Layers,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SessionStatusBadge } from '../../components/common/SessionStatusBadge';
import { SESSION_STATUS } from '../../constants/interview';
import { formatDateTime } from '../../utils/formatters';

function formatDifficulty(level) {
  if (!level) return '—';
  return level.charAt(0).toUpperCase() + level.slice(1).toLowerCase();
}

function VoiceStudioIllustration() {
  return (
    <svg
      viewBox="0 0 180 110"
      className="w-36 h-24 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F7FF" />
          <stop offset="100%" stopColor="#E6EAFF" />
        </linearGradient>
        <linearGradient id="laptopShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C70F6" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      {/* Soft backdrop blob */}
      <ellipse cx="95" cy="94" rx="72" ry="10" fill="#E6E9FD" />
      <circle cx="52" cy="54" r="32" fill="#EEF0FF" opacity="0.85" />
      {/* Mini audio wave beside screen */}
      <rect x="26" y="47" width="3.5" height="14" rx="1.75" fill="#7C70F6" opacity="0.5" />
      <rect x="33" y="40" width="3.5" height="28" rx="1.75" fill="#5B4FE9" opacity="0.7" />
      <rect x="40" y="44" width="3.5" height="20" rx="1.75" fill="#6AA8F8" opacity="0.8" />
      <rect x="47" y="49" width="3.5" height="10" rx="1.75" fill="#7C70F6" opacity="0.5" />
      {/* Laptop Lid */}
      <rect x="64" y="20" width="90" height="62" rx="7" fill="url(#laptopShell)" />
      <rect x="69" y="25" width="80" height="52" rx="4" fill="url(#screenGrad)" />
      {/* Mic circle on screen */}
      <circle cx="109" cy="51" r="16" fill="#FFFFFF" stroke="#D8DEFA" strokeWidth="1.5" />
      <rect x="105" y="41" width="8" height="13" rx="4" fill="#475569" />
      <path d="M101.5 51a7.5 7.5 0 0 0 15 0" fill="none" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="109" y1="58.5" x2="109" y2="62.5" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="105" y1="62.5" x2="113" y2="62.5" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
      {/* Laptop Base */}
      <path d="M52 84h114l-8 8H60l-8-8Z" fill="#CBD5E1" />
      <rect x="96" y="84" width="26" height="2.5" rx="1.25" fill="#94A3B8" />
    </svg>
  );
}

function RecentScoreCircle({ score }) {
  const size = 128;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const hasScore = score !== null && score !== undefined;
  const safeScore = hasScore ? Math.max(0, Math.min(100, score)) : 0;
  const offset = circumference - (safeScore / 100) * circumference;

  const strokeColor = !hasScore
    ? '#CBD5E1'
    : safeScore >= 80
      ? '#10B981'
      : safeScore >= 60
        ? '#5B4FE9'
        : safeScore >= 35
          ? '#10B981'
          : '#F59E0B';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EEF1F8"
          strokeWidth={strokeWidth}
        />
        {hasScore && (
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
            className="transition-all duration-500"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[24px] font-bold text-[var(--color-text-primary)] leading-none">
          {hasScore ? `${safeScore}/100` : '—'}
        </span>
        <span className="text-[12px] font-medium text-[var(--color-text-secondary)] mt-1">
          {hasScore ? 'Score' : 'Pending'}
        </span>
      </div>
    </div>
  );
}

export function RecentInterviewCard({ sessions, reportsBySessionId }) {
  const navigate = useNavigate();

  // Prefer the most recent completed session so users see a scored summary card immediately;
  // otherwise display the newest session.
  const latestSession =
    sessions.find((s) => s.status === SESSION_STATUS.COMPLETED) || sessions[0];
  const latestReport = latestSession ? reportsBySessionId[latestSession.id] : null;

  const targetPath = latestSession
    ? latestSession.status === SESSION_STATUS.COMPLETED ||
      latestSession.status === SESSION_STATUS.EVALUATION_PENDING
      ? `/reports/${latestSession.id}`
      : latestSession.status === SESSION_STATUS.IN_PROGRESS ||
          latestSession.status === SESSION_STATUS.CREATED
        ? `/interview/${latestSession.id}`
        : '/history'
    : '/history';

  const actionLabel = !latestSession
    ? 'View History'
    : latestSession.status === SESSION_STATUS.COMPLETED
      ? 'View Report'
      : latestSession.status === SESSION_STATUS.EVALUATION_PENDING
        ? 'Check Status'
        : latestSession.status === SESSION_STATUS.IN_PROGRESS ||
            latestSession.status === SESSION_STATUS.CREATED
          ? 'Continue'
          : 'View Details';

  const secondarySessions = sessions
    .filter((s) => s.id !== latestSession?.id)
    .slice(0, 2);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle className="text-[17px]">Your Recent Interview</CardTitle>
        </div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
        >
          View All
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between pt-3">
        {latestSession && (
          <div className="flex flex-col sm:flex-row items-center sm:items-stretch justify-between gap-6">
            {/* Score ring & status pill */}
            <div className="flex flex-col items-center justify-center gap-3 sm:pr-2">
              <RecentScoreCircle score={latestReport?.overallScore ?? null} />
              <SessionStatusBadge status={latestSession.status} />
            </div>

            {/* Session details */}
            <div className="flex-1 min-w-0 space-y-3 py-1">
              <div className="flex items-start gap-2.5">
                <Briefcase className="h-4 w-4 mt-0.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[12px] text-[var(--color-text-secondary)]">Target Role</p>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)] truncate">
                    {latestSession.targetRole}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Layers className="h-4 w-4 mt-0.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[12px] text-[var(--color-text-secondary)]">Topics</p>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)] truncate">
                    {latestSession.selectedTopics.join(', ')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <BarChart2 className="h-4 w-4 mt-0.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[12px] text-[var(--color-text-secondary)]">Difficulty</p>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    {formatDifficulty(latestSession.difficulty)} · {latestSession.totalQuestions} Qs
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 mt-0.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[12px] text-[var(--color-text-secondary)]">
                    {latestSession.status === SESSION_STATUS.COMPLETED ? 'Completed On' : 'Created On'}
                  </p>
                  <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    {formatDateTime(latestSession.completedAt || latestSession.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Right CTA & Studio Illustration */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-4 shrink-0">
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate(targetPath)}
                className="bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/15 hover:bg-[#E2E5FE]"
              >
                {actionLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <div className="hidden sm:block">
                <VoiceStudioIllustration />
              </div>
            </div>
          </div>
        )}

        {secondarySessions.length > 0 && (
          <div className="mt-5 pt-3.5 border-t border-[var(--color-border)]/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--color-text-muted)]">
              Previous sessions:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {secondarySessions.map((s) => {
                const r = reportsBySessionId[s.id];
                const path =
                  s.status === SESSION_STATUS.COMPLETED || s.status === SESSION_STATUS.EVALUATION_PENDING
                    ? `/reports/${s.id}`
                    : s.status === SESSION_STATUS.IN_PROGRESS || s.status === SESSION_STATUS.CREATED
                      ? `/interview/${s.id}`
                      : '/history';
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(path)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-secondary)] hover:bg-[var(--color-primary-light)] px-3 py-1 text-[12px] font-medium text-[var(--color-text-primary)] transition-colors cursor-pointer"
                  >
                    <span className="truncate max-w-[140px]">{s.targetRole}</span>
                    {r && (
                      <span className="text-[var(--color-primary)] font-semibold">
                        {r.overallScore}/100
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
