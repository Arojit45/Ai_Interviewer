import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Lightbulb,
  Mic,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { SessionStatusBadge } from '../../components/common/SessionStatusBadge';
import { SESSION_STATUS } from '../../constants/interview';
import { useCompletedReportsAggregate, useSessionsList } from '../../hooks/useInterviewQueries';
import { useCandidate } from '../../store/useCandidate';
import { formatShortDate, getScoreTone } from '../../utils/formatters';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useCandidate();

  const sessionsQuery = useSessionsList({ page: 0, size: 20, sort: 'createdAt,desc' });
  const sessions = sessionsQuery.data?.content || [];
  const totalSessions = sessionsQuery.data?.totalElements || 0;

  const completedCount = sessions.filter((s) => s.status === SESSION_STATUS.COMPLETED).length;
  const activeSession = sessions.find(
    (s) => s.status === SESSION_STATUS.IN_PROGRESS || s.status === SESSION_STATUS.CREATED
  );

  const aggregate = useCompletedReportsAggregate(sessions);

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
            Signed in as <span className="font-medium text-[var(--color-text-primary)]">{user?.email || user?.username}</span>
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
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
            Welcome back, {user?.username || 'Candidate'}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            Practice realistic voice interviews, review transcripts, and track your technical readiness.
          </p>
        </div>
        <Button size="lg" onClick={() => navigate('/setup')}>
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
          Start New Interview
        </Button>
      </header>

      {/* Active session banner */}
      {activeSession && (
        <Card className="border-[var(--color-primary)]/30 bg-[var(--color-primary-light)]/50">
          <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-[var(--color-primary)] text-white shrink-0">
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
          {/* Summary Stats */}
          <section aria-label="Interview statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-5 pb-5 flex items-center gap-4">
                <div className="p-2.5 rounded-lg bg-[var(--color-success-light)] text-[var(--color-success)]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">Interviews Completed</p>
                  <p className="text-[24px] font-bold text-[var(--color-text-primary)] leading-tight mt-0.5">
                    {completedCount}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5 pb-5 flex items-center gap-4">
                <div className="p-2.5 rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">Average Score</p>
                  <p className="text-[24px] font-bold text-[var(--color-text-primary)] leading-tight mt-0.5">
                    {aggregate.averageScore !== null ? `${aggregate.averageScore}/100` : '—'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5 pb-5 flex items-center gap-4">
                <div className="p-2.5 rounded-lg bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">Total Sessions</p>
                  <p className="text-[24px] font-bold text-[var(--color-text-primary)] leading-tight mt-0.5">
                    {totalSessions}
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Interview History */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>Recent Interviews</CardTitle>
                  <CardDescription>Your latest practice sessions and evaluation status</CardDescription>
                </div>
                <Link
                  to="/history"
                  className="text-[13px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-[var(--color-border)]">
                  {sessions.slice(0, 5).map((session) => {
                    const report = aggregate.reportsBySessionId[session.id];
                    const scoreTone = getScoreTone(report?.overallScore);
                    const targetPath =
                      session.status === SESSION_STATUS.COMPLETED ||
                      session.status === SESSION_STATUS.EVALUATION_PENDING
                        ? `/reports/${session.id}`
                        : session.status === SESSION_STATUS.IN_PROGRESS ||
                            session.status === SESSION_STATUS.CREATED
                          ? `/interview/${session.id}`
                          : `/history`;

                    return (
                      <div
                        key={session.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <p className="text-[14px] font-semibold text-[var(--color-text-primary)] truncate">
                              {session.targetRole}
                            </p>
                            <SessionStatusBadge status={session.status} />
                          </div>
                          <p className="text-[13px] text-[var(--color-text-secondary)] mt-1 truncate">
                            {session.selectedTopics.join(' · ')} · {session.difficulty} · {session.totalQuestions}{' '}
                            questions · {formatShortDate(session.createdAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {report && (
                            <span className={`text-[14px] font-semibold ${scoreTone.text}`}>
                              {report.overallScore}/100
                            </span>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => navigate(targetPath)}
                          >
                            {session.status === SESSION_STATUS.COMPLETED
                              ? 'View Report'
                              : session.status === SESSION_STATUS.EVALUATION_PENDING
                                ? 'Check Status'
                                : session.status === SESSION_STATUS.IN_PROGRESS ||
                                    session.status === SESSION_STATUS.CREATED
                                  ? 'Continue'
                                  : 'Details'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Topic Performance & Recommendations */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <CardTitle>Topic Performance</CardTitle>
                  </div>
                  <CardDescription>Average scores across evaluated topics</CardDescription>
                </CardHeader>
                <CardContent>
                  {aggregate.topicPerformance.length === 0 ? (
                    <p className="text-[13px] text-[var(--color-text-secondary)]">
                      Complete and evaluate an interview to see topic-wise scores.
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {aggregate.topicPerformance.slice(0, 5).map((item) => (
                        <div key={item.topic} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-medium text-[var(--color-text-primary)] truncate pr-2">
                              {item.topic}
                            </span>
                            <span className="font-semibold text-[var(--color-text-primary)]">
                              {item.averageScore}%
                            </span>
                          </div>
                          <ProgressBar
                            value={item.averageScore}
                            tone={item.averageScore >= 75 ? 'success' : item.averageScore >= 50 ? 'primary' : 'warning'}
                            label={`${item.topic} average score`}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-[var(--color-warning)]" aria-hidden="true" />
                    <CardTitle>Areas to Improve</CardTitle>
                  </div>
                  <CardDescription>Recurring feedback from your reports</CardDescription>
                </CardHeader>
                <CardContent>
                  {aggregate.topImprovements.length === 0 ? (
                    <p className="text-[13px] text-[var(--color-text-secondary)]">
                      Improvement areas will appear here after your first evaluated report.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-[13px] text-[var(--color-text-secondary)]">
                      {aggregate.topImprovements.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--color-warning)] shrink-0" />
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
