import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, PlayCircle, TrendingUp, Trophy } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { ScoreRing } from '../../components/common/ScoreRing';
import { useCompletedReportsAggregate, useSessionsList } from '../../hooks/useInterviewQueries';
import { formatShortDate, getScoreTone } from '../../utils/formatters';
import { PerformanceOverviewCard } from '../dashboard/PerformanceOverviewCard';
import { AreasToImproveCard } from '../dashboard/AreasToImproveCard';

export default function PerformancePage() {
  const navigate = useNavigate();
  const sessionsQuery = useSessionsList({ page: 0, size: 30, sort: 'createdAt,desc' });
  const sessions = useMemo(() => sessionsQuery.data?.content || [], [sessionsQuery.data?.content]);
  const aggregate = useCompletedReportsAggregate(sessions);

  const bestScore = useMemo(() => {
    if (aggregate.reports.length === 0) return null;
    return Math.max(...aggregate.reports.map((r) => r.overallScore));
  }, [aggregate.reports]);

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
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 h-11 w-11 rounded-2xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0 border border-[var(--color-primary)]/15">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
              Performance Analytics
            </h1>
            <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
              Aggregated insights calculated directly from your evaluated interview reports.
            </p>
          </div>
        </div>
        <Button
          onClick={() => navigate('/setup')}
          className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA]"
        >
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
        <div className="space-y-6">
          {/* Top Row: Overall Readiness + Score Progression Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-4 flex flex-col justify-between">
              <CardHeader>
                <CardTitle>Overall Readiness</CardTitle>
                <CardDescription>
                  Mean score across {aggregate.reports.length} completed report(s)
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-4 gap-4">
                <ScoreRing score={aggregate.averageScore} size={124} strokeWidth={10} label="Average" />
                {bestScore !== null && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF5DC] px-3.5 py-1 text-[12px] font-semibold text-[#B45309]">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    Personal Best: {bestScore}/100
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="lg:col-span-8">
              <PerformanceOverviewCard
                sessions={sessions}
                reportsBySessionId={aggregate.reportsBySessionId}
              />
            </div>
          </div>

          {/* Middle Row: Topic Mastery & Recurring Improvements */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle>Topic Mastery</CardTitle>
                    <CardDescription>Average score grouped by interview topic</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {aggregate.topicPerformance.map((item) => (
                  <div key={item.topic} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[14px]">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {item.topic}
                        <span className="ml-2 text-[12px] font-normal text-[var(--color-text-muted)]">
                          ({item.sessionsCount} session{item.sessionsCount === 1 ? '' : 's'})
                        </span>
                      </span>
                      <span className="font-bold text-[var(--color-text-primary)]">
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

            <div className="lg:col-span-5">
              <AreasToImproveCard topImprovements={aggregate.topImprovements} />
            </div>
          </div>

          {/* Bottom Row: Recent Evaluated Reports */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Evaluated Reports</CardTitle>
              <CardDescription>Click any session to inspect question-by-question feedback</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--color-border)]">
              {aggregate.reports.map((report) => {
                const tone = getScoreTone(report.overallScore);
                return (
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
                      <span className={`px-3 py-1 rounded-full text-[13px] font-bold ${tone.bg} ${tone.text}`}>
                        {report.overallScore}/100
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/15 hover:bg-[#E2E5FE]"
                        onClick={() => navigate(`/reports/${report.sessionId}`)}
                      >
                        Open Report
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
