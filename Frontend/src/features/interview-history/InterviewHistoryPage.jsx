import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  PlayCircle,
  Trophy,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { SessionStatusBadge } from '../../components/common/SessionStatusBadge';
import { SESSION_STATUS } from '../../constants/interview';
import { useCompletedReportsAggregate, useSessionsList } from '../../hooks/useInterviewQueries';
import { formatDateTime, getScoreTone } from '../../utils/formatters';

export default function InterviewHistoryPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');

  const sessionsQuery = useSessionsList({
    page,
    size: 10,
    sort: 'createdAt,desc',
    status: statusFilter || undefined,
  });

  const sessions = sessionsQuery.data?.content || [];
  const totalPages = sessionsQuery.data?.totalPages || 0;
  const totalElements = sessionsQuery.data?.totalElements || 0;
  const isLast = sessionsQuery.data?.last ?? true;

  const aggregate = useCompletedReportsAggregate(sessions);
  const completedInPage = sessions.filter((s) => s.status === SESSION_STATUS.COMPLETED).length;

  if (sessionsQuery.isLoading) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 h-11 w-11 rounded-2xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0 border border-[var(--color-primary)]/15">
            <History className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
              Interview History
            </h1>
            <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
              Review past mock interviews, scores, and resume incomplete sessions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          <div className="w-full sm:w-48">
            <Select
              id="status-filter"
              aria-label="Filter sessions by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Statuses</option>
              <option value={SESSION_STATUS.COMPLETED}>Completed</option>
              <option value={SESSION_STATUS.IN_PROGRESS}>In Progress</option>
              <option value={SESSION_STATUS.EVALUATION_PENDING}>Evaluating</option>
              <option value={SESSION_STATUS.CREATED}>Ready to Start</option>
              <option value={SESSION_STATUS.CANCELLED}>Cancelled</option>
              <option value={SESSION_STATUS.FAILED}>Failed</option>
            </Select>
          </div>

          <Button
            onClick={() => navigate('/setup')}
            className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA] shrink-0"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            New Interview
          </Button>
        </div>
      </header>

      {totalElements > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="py-4 flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-full bg-[#E6F4FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Matching Sessions
                </p>
                <p className="text-[20px] font-bold text-[var(--color-text-primary)] leading-tight">
                  {totalElements}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-4 flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-full bg-[var(--color-success-light)] text-[var(--color-success)] flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Completed (This Page)
                </p>
                <p className="text-[20px] font-bold text-[var(--color-text-primary)] leading-tight">
                  {completedInPage}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-4 flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-full bg-[#FFF5DC] text-[#D97706] flex items-center justify-center shrink-0">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Page Average Score
                </p>
                <p className="text-[20px] font-bold text-[var(--color-text-primary)] leading-tight">
                  {aggregate.averageScore !== null ? `${aggregate.averageScore}/100` : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {sessionsQuery.isError ? (
        <ErrorState
          title="Could not load interview history"
          message={sessionsQuery.error?.message}
          onRetry={() => sessionsQuery.refetch()}
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={History}
          title={statusFilter ? 'No sessions match this status' : 'No interviews yet'}
          description={
            statusFilter
              ? 'Try clearing the status filter or start a new mock interview.'
              : 'Your completed and in-progress mock interviews will appear here.'
          }
          action={
            <Button onClick={() => navigate('/setup')}>
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Start New Interview
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const report = aggregate.reportsBySessionId[session.id];
            const scoreTone = getScoreTone(report?.overallScore);
            const canResume =
              session.status === SESSION_STATUS.IN_PROGRESS ||
              session.status === SESSION_STATUS.CREATED;
            const canViewReport =
              session.status === SESSION_STATUS.COMPLETED ||
              session.status === SESSION_STATUS.EVALUATION_PENDING ||
              session.status === SESSION_STATUS.FAILED;

            return (
              <Card
                key={session.id}
                className="transition-all duration-150 hover:border-[var(--color-border-strong)]"
              >
                <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">
                        {session.targetRole}
                      </h2>
                      <SessionStatusBadge status={session.status} />
                      <Badge tone="neutral">{session.difficulty}</Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {session.selectedTopics.map((topic) => (
                        <span
                          key={topic}
                          className="px-2.5 py-0.5 rounded-full bg-[var(--color-surface-secondary)] text-[12px] font-medium text-[var(--color-text-secondary)]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>

                    <p className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-text-secondary)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                      <span>
                        {formatDateTime(session.createdAt)} · {session.currentQuestionIndex}/
                        {session.totalQuestions} questions answered
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {report && (
                      <div className={`px-3.5 py-2 rounded-xl ${scoreTone.bg} text-center min-w-[88px]`}>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] block">
                          Score
                        </span>
                        <span className={`text-[18px] font-bold ${scoreTone.text}`}>
                          {report.overallScore}/100
                        </span>
                      </div>
                    )}

                    {canResume && (
                      <Button
                        className="rounded-full"
                        onClick={() => navigate(`/interview/${session.id}`)}
                      >
                        Resume Interview
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                    {canViewReport && (
                      <Button
                        variant="secondary"
                        className="rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/15 hover:bg-[#E2E5FE]"
                        onClick={() => navigate(`/reports/${session.id}`)}
                      >
                        {session.status === SESSION_STATUS.COMPLETED
                          ? 'View Report'
                          : 'Evaluation Status'}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Pagination Footer */}
          <Card>
            <CardContent className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                Showing page {page + 1} of {Math.max(1, totalPages)} ({totalElements} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-full"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-full"
                  disabled={isLast}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
