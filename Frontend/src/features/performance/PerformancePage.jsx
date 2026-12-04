import { useNavigate } from 'react-router-dom';
import { BarChart3, PlayCircle, TrendingUp } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { ScoreRing } from '../../components/common/ScoreRing';
import { useCompletedReportsAggregate, useSessionsList } from '../../hooks/useInterviewQueries';
import { formatShortDate } from '../../utils/formatters';

export default function PerformancePage() {
  const navigate = useNavigate();
  const sessionsQuery = useSessionsList({ page: 0, size: 30, sort: 'createdAt,desc' });
  const sessions = sessionsQuery.data?.content || [];
  const aggregate = useCompletedReportsAggregate(sessions);

  if (sessionsQuery.isLoading || aggregate.isLoading) {
    return <PageSkeleton />;
  }

  if (sessionsQuery.isError) {
    return (
      <ErrorState
        title="Could not load performance insights"
        message={sessionsQuery.error?.message}
        onRetry={() => sessionsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
            Performance Analytics
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            Aggregated insights calculated directly from your evaluated interview reports.
          </p>
        </div>
        <Button onClick={() => navigate('/setup')}>
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
          New Practice Session
        </Button>
      </header>

      {aggregate.reports.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No evaluated interviews yet"
          description="Complete at least one mock interview to unlock topic-by-topic scores and personalized improvement areas."
          action={
            <Button onClick={() => navigate('/setup')}>
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Start Mock Interview
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Overall Readiness</CardTitle>
              <CardDescription>
                Mean score across {aggregate.reports.length} completed report(s)
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center py-4">
              <ScoreRing score={aggregate.averageScore} size={116} strokeWidth={10} label="Average" />
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <CardTitle>Topic Mastery</CardTitle>
              </div>
              <CardDescription>Average score grouped by interview topic</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {aggregate.topicPerformance.map((item) => (
                <div key={item.topic} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-medium text-[var(--color-text-primary)]">
                      {item.topic}
                      <span className="ml-2 text-[12px] text-[var(--color-text-muted)]">
                        ({item.sessionsCount} session{item.sessionsCount === 1 ? '' : 's'})
                      </span>
                    </span>
                    <span className="font-semibold text-[var(--color-text-primary)]">
                      {item.averageScore}/100
                    </span>
                  </div>
                  <ProgressBar
                    value={item.averageScore}
                    tone={item.averageScore >= 75 ? 'success' : item.averageScore >= 50 ? 'primary' : 'warning'}
                    label={item.topic}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Recent Evaluated Reports</CardTitle>
              <CardDescription>Click any session to inspect question-by-question feedback</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--color-border)]">
              {aggregate.reports.map((report) => (
                <div
                  key={report.reportId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {report.targetRole} · {report.difficulty}
                    </p>
                    <p className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">
                      {formatShortDate(report.generatedAt)} · {report.answeredCount} answered ·{' '}
                      {report.skippedCount} skipped
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[15px] font-bold text-[var(--color-primary)]">
                      {report.overallScore}/100
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/reports/${report.sessionId}`)}
                    >
                      Open Report
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
