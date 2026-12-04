import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lightbulb,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PageSkeleton } from '../../components/feedback/Skeleton';
import { ScoreRing } from '../../components/common/ScoreRing';
import { SessionStatusBadge } from '../../components/common/SessionStatusBadge';
import { SESSION_STATUS } from '../../constants/interview';
import {
  useEvaluationStatus,
  useSessionAnswers,
  useSessionDetail,
  useSessionQuestions,
  useSessionReport,
} from '../../hooks/useInterviewQueries';
import { answersApi } from '../../services/api/answersApi';
import { evaluationApi } from '../../services/api/evaluationApi';
import { queryKeys } from '../../services/api/queryKeys';
import { formatDateTime, formatDuration, getScoreTone } from '../../utils/formatters';

export default function ReportPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const sessionQuery = useSessionDetail(sessionId);
  const session = sessionQuery.data;

  const isPendingEval = session?.status === SESSION_STATUS.EVALUATION_PENDING;
  const isCompleted = session?.status === SESSION_STATUS.COMPLETED;
  const isFailed = session?.status === SESSION_STATUS.FAILED;

  const evalStatusQuery = useEvaluationStatus(sessionId, {
    enabled: Boolean(session),
    refetchInterval: (query) => {
      const status = query.state.data?.sessionStatus;
      if (status === SESSION_STATUS.EVALUATION_PENDING) {
        return 2000;
      }
      if (status === SESSION_STATUS.COMPLETED && !isCompleted) {
        queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(sessionId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.reports.detail(sessionId) });
      }
      return false;
    },
  });

  const effectiveStatus = evalStatusQuery.data?.sessionStatus || session?.status;
  const reportReady =
    effectiveStatus === SESSION_STATUS.COMPLETED || evalStatusQuery.data?.reportReady;

  const reportQuery = useSessionReport(sessionId, Boolean(reportReady));
  const questionsQuery = useSessionQuestions(sessionId);
  const answersQuery = useSessionAnswers(sessionId);

  const answers = answersQuery.data?.content || [];
  const questions = questionsQuery.data?.content || [];

  const answerDetailQueries = useQueries({
    queries: answers.map((answer) => ({
      queryKey: queryKeys.answers.detail(sessionId, answer.id),
      queryFn: ({ signal }) => answersApi.getAnswerDetail(sessionId, answer.id, signal),
      enabled: Boolean(sessionId) && Boolean(reportReady),
      staleTime: 60_000,
    })),
  });

  const retryEvaluationMutation = useMutation({
    mutationFn: () => evaluationApi.triggerEvaluation(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(sessionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.evaluation.status(sessionId) });
    },
  });

  const dimensionAverages = useMemo(() => {
    const evals = answerDetailQueries
      .map((q) => q.data?.evaluation)
      .filter((e) => e && e.status === 'COMPLETED');
    if (evals.length === 0) return null;

    const avg = (key) =>
      Math.round(evals.reduce((sum, item) => sum + (item[key] || 0), 0) / evals.length);

    return [
      { key: 'technicalAccuracy', label: 'Technical Accuracy (30%)', score: avg('technicalAccuracy') },
      { key: 'depth', label: 'Depth of Understanding (20%)', score: avg('depth') },
      { key: 'relevance', label: 'Relevance (20%)', score: avg('relevance') },
      { key: 'clarity', label: 'Clarity (15%)', score: avg('clarity') },
      { key: 'communication', label: 'Communication (15%)', score: avg('communication') },
    ];
  }, [answerDetailQueries]);

  const answerDetailByQuestionId = useMemo(() => {
    const map = {};
    answerDetailQueries.forEach((q) => {
      if (q.data) {
        map[q.data.questionId] = q.data;
      }
    });
    return map;
  }, [answerDetailQueries]);

  if (sessionQuery.isLoading) {
    return <PageSkeleton />;
  }

  if (sessionQuery.isError || !session) {
    return (
      <ErrorState
        title="Could not load interview report"
        message={sessionQuery.error?.message}
        onRetry={() => sessionQuery.refetch()}
        action={
          <Button variant="secondary" onClick={() => navigate('/history')}>
            Back to History
          </Button>
        }
      />
    );
  }

  const evalStatus = evalStatusQuery.data;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Interview History
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
              {session.targetRole} Report
            </h1>
            <SessionStatusBadge status={effectiveStatus} />
          </div>
          <p className="text-[13px] text-[var(--color-text-secondary)]">
            {session.difficulty} · {session.selectedTopics.join(' · ')} ·{' '}
            {formatDateTime(session.createdAt)}
          </p>
        </div>

        <Button
          onClick={() => navigate('/setup')}
          className="rounded-full bg-gradient-to-r from-[#6C5BF4] to-[#4F46E5] hover:from-[#5B4FE9] hover:to-[#4338CA]"
        >
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
          New Interview
        </Button>
      </header>

      {/* Evaluation Pending State */}
      {(isPendingEval || effectiveStatus === SESSION_STATUS.EVALUATION_PENDING) && (
        <Card className="border-[var(--color-warning)]/30">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-[var(--color-warning-light)] text-[var(--color-warning)] shrink-0">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Evaluating your interview responses
                </h2>
                <p className="text-[14px] text-[var(--color-text-secondary)] mt-1">
                  Answers are being evaluated asynchronously. This page checks progress automatically.
                </p>
              </div>
            </div>

            {evalStatus && (
              <div className="space-y-2">
                <div className="flex justify-between text-[13px] text-[var(--color-text-secondary)]">
                  <span>
                    Completed {evalStatus.completedJobs} of {evalStatus.submittedAnswers} submitted
                    answer(s)
                  </span>
                  <span>
                    Pending: {evalStatus.pendingJobs} · Processing: {evalStatus.processingJobs}
                  </span>
                </div>
                <ProgressBar
                  value={evalStatus.completedJobs}
                  max={Math.max(1, evalStatus.submittedAnswers)}
                  tone="warning"
                  label="Evaluation job progress"
                />
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                evalStatusQuery.refetch();
                sessionQuery.refetch();
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh Status
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Evaluation Failed State */}
      {(isFailed || effectiveStatus === SESSION_STATUS.FAILED) && (
        <ErrorState
          title="Answer evaluation failed"
          message="The evaluation worker could not complete scoring for your submitted answers. You can retry evaluation below."
          action={
            <Button
              loading={retryEvaluationMutation.isPending}
              onClick={() => retryEvaluationMutation.mutate()}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Evaluation
            </Button>
          }
        />
      )}

      {/* Completed Report */}
      {reportReady && reportQuery.isLoading && <PageSkeleton />}

      {reportReady && reportQuery.isError && (
        <ErrorState
          title="Could not load report details"
          message={reportQuery.error?.message}
          onRetry={() => reportQuery.refetch()}
        />
      )}

      {reportReady && reportQuery.data && (
        <>
          {/* Top Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-gradient-to-br from-[#F7F6FF] via-[#FFFFFF] to-[#FFFFFF] border-[var(--color-primary)]/15">
              <CardContent className="p-6 flex flex-col items-center text-center justify-center h-full gap-4">
                <ScoreRing
                  score={reportQuery.data.overallScore}
                  size={128}
                  strokeWidth={10}
                  label="Overall Score"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-medium text-[var(--color-text-secondary)]">
                  <span className="px-2.5 py-1 rounded-full bg-[var(--color-surface-secondary)]">
                    {reportQuery.data.answeredCount} answered
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--color-surface-secondary)]">
                    {reportQuery.data.skippedCount} skipped
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--color-surface-secondary)]">
                    {reportQuery.data.totalQuestions} total
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Executive Summary</CardTitle>
                <CardDescription>
                  Generated {formatDateTime(reportQuery.data.generatedAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-[15px] text-[var(--color-text-primary)] leading-relaxed">
                  {reportQuery.data.overallSummary}
                </p>

                {dimensionAverages && (
                  <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
                    <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                      Weighted Rubric Breakdown
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      {dimensionAverages.map((dim) => (
                        <div key={dim.key} className="space-y-1">
                          <div className="flex justify-between text-[13px]">
                            <span className="text-[var(--color-text-secondary)]">{dim.label}</span>
                            <span className="font-semibold text-[var(--color-text-primary)]">
                              {dim.score}/100
                            </span>
                          </div>
                          <ProgressBar
                            value={dim.score}
                            tone={dim.score >= 75 ? 'success' : dim.score >= 55 ? 'primary' : 'warning'}
                            label={dim.label}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Topic Breakdown */}
          {reportQuery.data.topicBreakdown?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Topic Breakdown</CardTitle>
                <CardDescription>Performance grouped by interview topic</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {reportQuery.data.topicBreakdown.map((topic) => {
                  const tone = getScoreTone(topic.averageScore);
                  return (
                    <div
                      key={topic.topic}
                      className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/45 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {topic.topic}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[13px] font-bold ${tone.bg} ${tone.text}`}>
                          {topic.averageScore !== null && topic.averageScore !== undefined
                            ? `${topic.averageScore}/100`
                            : 'Skipped'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--color-text-secondary)]">
                        {topic.answeredCount} answered · {topic.skippedCount} skipped ·{' '}
                        {topic.questionCount} total
                      </p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Strengths, Weaknesses / Improvement Areas, Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl bg-[var(--color-success-light)] text-[var(--color-success)] flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <CardTitle>Key Strengths</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-[14px] text-[var(--color-text-secondary)]">
                  {reportQuery.data.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--color-success)] shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl bg-[var(--color-warning-light)] text-[var(--color-warning)] flex items-center justify-center">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <CardTitle>Improvement Areas</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-[14px] text-[var(--color-text-secondary)]">
                  {reportQuery.data.improvementAreas.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--color-warning)] shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <CardTitle>Recommendations</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-[14px] text-[var(--color-text-secondary)]">
                  {reportQuery.data.recommendations.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Question-by-Question Evaluation */}
          <section aria-label="Question-by-question evaluation" className="space-y-4">
            <h2 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
              Question-by-Question Breakdown
            </h2>

            {questions.map((question) => {
              const detail = answerDetailByQuestionId[question.id];
              const evaluation = detail?.evaluation;
              const isSkipped = detail?.status === 'SKIPPED';
              const scoreTone = getScoreTone(evaluation?.overallScore);

              return (
                <Card key={question.id}>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                            Question {question.questionOrder}
                          </span>
                          <Badge tone="neutral">{question.topic}</Badge>
                          <Badge tone="neutral">{question.difficulty}</Badge>
                          {isSkipped && <Badge tone="warning">Skipped</Badge>}
                        </div>
                        <h3 className="text-[16px] font-semibold text-[var(--color-text-primary)]">
                          {question.questionText}
                        </h3>
                      </div>

                      {evaluation && (
                        <div className={`px-3 py-1.5 rounded-lg ${scoreTone.bg} shrink-0 text-center`}>
                          <span className={`text-[18px] font-bold ${scoreTone.text}`}>
                            {evaluation.overallScore}/100
                          </span>
                        </div>
                      )}
                    </div>

                    {detail && !isSkipped && (
                      <div className="p-4 rounded-xl bg-[var(--color-surface-secondary)]/55 border border-[var(--color-border)] space-y-1.5">
                        <div className="flex items-center justify-between text-[12px] text-[var(--color-text-secondary)]">
                          <span className="font-semibold">Your Answer Transcript</span>
                          <span>Duration: {formatDuration(detail.answerDurationSeconds)}</span>
                        </div>
                        <p className="text-[14px] text-[var(--color-text-primary)] leading-relaxed">
                          {detail.transcript}
                        </p>
                      </div>
                    )}

                    {evaluation && (
                      <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {[
                            ['Technical', evaluation.technicalAccuracy],
                            ['Depth', evaluation.depth],
                            ['Relevance', evaluation.relevance],
                            ['Clarity', evaluation.clarity],
                            ['Communication', evaluation.communication],
                          ].map(([label, score]) => (
                            <div
                              key={label}
                              className="p-2.5 rounded-lg border border-[var(--color-border)] text-center"
                            >
                              <span className="text-[11px] text-[var(--color-text-secondary)] block">
                                {label}
                              </span>
                              <span className="text-[15px] font-bold text-[var(--color-text-primary)]">
                                {score}
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="text-[14px] text-[var(--color-text-primary)] leading-relaxed">
                          <span className="font-semibold">Feedback: </span>
                          {evaluation.feedback}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
                          {evaluation.strengths?.length > 0 && (
                            <div>
                              <span className="font-semibold text-[var(--color-success)] block mb-1">
                                Strengths
                              </span>
                              <ul className="space-y-1 text-[var(--color-text-secondary)]">
                                {evaluation.strengths.map((s) => (
                                  <li key={s}>• {s}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {evaluation.weaknesses?.length > 0 && (
                            <div>
                              <span className="font-semibold text-[var(--color-warning)] block mb-1">
                                Weaknesses
                              </span>
                              <ul className="space-y-1 text-[var(--color-text-secondary)]">
                                {evaluation.weaknesses.map((w) => (
                                  <li key={w}>• {w}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
