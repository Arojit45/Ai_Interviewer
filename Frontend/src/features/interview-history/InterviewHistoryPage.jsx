import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, History, PlayCircle } from 'lucide-react';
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

  if (sessionsQuery.isLoading) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
            Interview History
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            Review past mock interviews, scores, and resume incomplete sessions.
          </p>
        </div>
        <div className="w-full sm:w-56">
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
      </header>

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
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-[var(--color-border)]">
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
                  <div
                    key={session.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--color-background)]/60 transition-colors duration-150"
                  >
                    <div className="space-y-2 min-w-0">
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
                            className="px-2 py-0.5 rounded bg-[var(--color-surface-secondary)] text-[12px] text-[var(--color-text-secondary)]"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>

                      <p className="text-[12px] text-[var(--color-text-secondary)]">
                        {formatDateTime(session.createdAt)} · {session.currentQuestionIndex}/
                        {session.totalQuestions} questions answered
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      {report && (
                        <div className="text-right">
                          <span className="text-[11px] uppercase tracking-wider text-[var(--color-text-muted)] block">
                            Score
                          </span>
                          <span className={`text-[18px] font-bold ${scoreTone.text}`}>
                            {report.overallScore}/100
                          </span>
                        </div>
                      )}

                      {canResume && (
                        <Button onClick={() => navigate(`/interview/${session.id}`)}>
                          Resume Interview
                        </Button>
                      )}
                      {canViewReport && (
                        <Button
                          variant="secondary"
                          onClick={() => navigate(`/reports/${session.id}`)}
                        >
                          {session.status === SESSION_STATUS.COMPLETED
                            ? 'View Report'
                            : 'Evaluation Status'}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3.5 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--color-background)]/50">
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                Showing page {page + 1} of {Math.max(1, totalPages)} ({totalElements} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLast}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
