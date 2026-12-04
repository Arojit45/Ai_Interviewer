import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Mic, PlayCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { SESSION_STATUS } from '../../constants/interview';
import { useCompletedReportsAggregate, useSessionsList } from '../../hooks/useInterviewQueries';
import { useCandidate } from '../../store/useCandidate';
import { DashboardStatsRow } from './DashboardStatsRow';
import { RecentInterviewCard } from './RecentInterviewCard';
import { PerformanceOverviewCard } from './PerformanceOverviewCard';
import { TopicPerformanceCard } from './TopicPerformanceCard';
import { AreasToImproveCard } from './AreasToImproveCard';
import { MotivationCard } from './MotivationCard';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useCandidate();
  const [showNotice, setShowNotice] = useState(false);

  const sessionsQuery = useSessionsList({ page: 0, size: 20, sort: 'createdAt,desc' });
  const sessions = useMemo(() => sessionsQuery.data?.content || [], [sessionsQuery.data?.content]);
  const totalSessions = sessionsQuery.data?.totalElements || 0;

  const completedCount = sessions.filter((s) => s.status === SESSION_STATUS.COMPLETED).length;
  const activeSession = sessions.find(
    (s) => s.status === SESSION_STATUS.IN_PROGRESS || s.status === SESSION_STATUS.CREATED
  );
  const pendingEvalCount = sessions.filter(
    (s) => s.status === SESSION_STATUS.EVALUATION_PENDING
  ).length;

  const aggregate = useCompletedReportsAggregate(sessions);

  const { bestScore, scoreDelta } = useMemo(() => {
    const scoredSessionsAsc = [...sessions]
      .filter((s) => aggregate.reportsBySessionId[s.id])
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((s) => aggregate.reportsBySessionId[s.id].overallScore);

    if (scoredSessionsAsc.length === 0) {
      return { bestScore: null, scoreDelta: null };
    }
    const max = Math.max(...scoredSessionsAsc);
    const delta =
      scoredSessionsAsc.length >= 2
        ? scoredSessionsAsc[scoredSessionsAsc.length - 1] -
          scoredSessionsAsc[scoredSessionsAsc.length - 2]
        : null;
    return { bestScore: max, scoreDelta: delta };
  }, [sessions, aggregate.reportsBySessionId]);

  if (sessionsQuery.isLoading) {
    return <PageSkeleton />;
  }

  if (sessionsQuery.isError) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            Signed in as{' '}
            <span className="font-medium text-[var(--color-text-primary)]">
              {user?.email || user?.username}
            </span>
          </p>
        </header>
        <ErrorState
          title="Unable to load your interview dashboard"
          message={sessionsQuery.error?.message}
          onRetry={() => sessionsQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="mt-0.5 h-10 w-10 rounded-full bg-[#FFF5DC] border border-amber-200/70 flex items-center justify-center text-[20px] shrink-0"
            aria-hidden="true"
          >
            👋
          </div>
          <div>
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
              Welcome back, {user?.username || 'Candidate'}!
            </h1>
            <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
              Ready to ace your next interview?
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto relative">
          <button
            type="button"
            onClick={() => setShowNotice((prev) => !prev)}
            aria-label="Interview activity summary"
            aria-expanded={showNotice}
            className="relative h-10 w-10 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-colors cursor-pointer shadow-2xs"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {(activeSession || pendingEvalCount > 0) && (
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[var(--color-primary)]" />
            )}
          </button>

          {showNotice && (
            <div className="absolute right-0 top-12 z-20 w-72 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-4 shadow-lg">
              <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                Session Status
              </p>
              <p className="mt-1 text-[12px] text-[var(--color-text-secondary)] leading-relaxed">
                {activeSession
                  ? `You have an unfinished "${activeSession.targetRole}" interview ready to resume.`
                  : pendingEvalCount > 0
                    ? `${pendingEvalCount} interview evaluation(s) are currently being processed.`
                    : totalSessions > 0
                      ? `All ${completedCount} completed interview reports are up to date.`
                      : 'Start your first AI voice mock interview to track readiness.'}
              </p>
            </div>
          )}

          <Button
            size="lg"
            onClick={() => navigate('/setup')}
            className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA] shadow-[0_8px_20px_-6px_rgba(79,70,229,0.55)]"
          >
            Start New Interview
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {/* Active session banner */}
      {activeSession && (
        <Card className="border-[var(--color-primary)]/25 bg-[var(--color-primary-light)]/60">
          <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--color-primary)] text-white shrink-0">
                <Mic className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  Unfinished interview: {activeSession.targetRole}
                </p>
                <p className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">
                  Question {Math.min(activeSession.currentQuestionIndex + 1, activeSession.totalQuestions)} of{' '}
                  {activeSession.totalQuestions} · {activeSession.difficulty} ·{' '}
                  {activeSession.selectedTopics.join(', ')}
                </p>
              </div>
            </div>
            <Button onClick={() => navigate(`/interview/${activeSession.id}`)}>
              Resume Interview
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* New user empty state */}
      {totalSessions === 0 ? (
        <EmptyState
          icon={Mic}
          title="Ready for your first AI voice mock interview?"
          description="Choose your target role and technical topics, hear questions read aloud, respond naturally with your microphone, edit your transcript if needed, and receive structured AI feedback."
          action={
            <Button size="lg" onClick={() => navigate('/setup')}>
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Start Your First Mock Interview
            </Button>
          }
        />
      ) : (
        <>
          {/* Row 1: 4 Summary Stat Cards */}
          <DashboardStatsRow
            completedCount={completedCount}
            averageScore={aggregate.averageScore}
            totalSessions={totalSessions}
            bestScore={bestScore}
            scoreDelta={scoreDelta}
          />

          {/* Row 2: Recent Interview & Performance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <RecentInterviewCard
                sessions={sessions}
                reportsBySessionId={aggregate.reportsBySessionId}
              />
            </div>
            <div className="lg:col-span-5">
              <PerformanceOverviewCard
                sessions={sessions}
                reportsBySessionId={aggregate.reportsBySessionId}
              />
            </div>
          </div>

          {/* Row 3: Topic Performance, Areas to Improve & Motivation */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <TopicPerformanceCard topicPerformance={aggregate.topicPerformance} />
            <AreasToImproveCard topImprovements={aggregate.topImprovements} />
            <div className="md:col-span-2 lg:col-span-1">
              <MotivationCard
                averageScore={aggregate.averageScore}
                completedCount={completedCount}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
