import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { sessionsApi } from '../services/api/sessionsApi';
import { questionsApi } from '../services/api/questionsApi';
import { answersApi } from '../services/api/answersApi';
import { evaluationApi } from '../services/api/evaluationApi';
import { reportsApi } from '../services/api/reportsApi';
import { queryKeys } from '../services/api/queryKeys';
import { SESSION_STATUS } from '../constants/interview';

export function useSessionsList(params = { page: 0, size: 10 }) {
  return useQuery({
    queryKey: queryKeys.sessions.list(params),
    queryFn: ({ signal }) => sessionsApi.listSessions(params, signal),
    staleTime: 15_000,
  });
}

export function useSessionDetail(sessionId) {
  return useQuery({
    queryKey: queryKeys.sessions.detail(sessionId),
    queryFn: ({ signal }) => sessionsApi.getSession(sessionId, signal),
    enabled: Boolean(sessionId),
  });
}

export function useSessionQuestions(sessionId) {
  return useQuery({
    queryKey: queryKeys.questions.list(sessionId),
    queryFn: ({ signal }) => questionsApi.listQuestions(sessionId, { page: 0, size: 50 }, signal),
    enabled: Boolean(sessionId),
    staleTime: 60_000,
  });
}

export function useCurrentQuestion(sessionId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.questions.current(sessionId),
    queryFn: ({ signal }) => questionsApi.getCurrentQuestion(sessionId, signal),
    enabled: Boolean(sessionId) && enabled,
    retry: false,
  });
}

export function useSessionAnswers(sessionId) {
  return useQuery({
    queryKey: queryKeys.answers.list(sessionId),
    queryFn: ({ signal }) => answersApi.listAnswers(sessionId, { page: 0, size: 50 }, signal),
    enabled: Boolean(sessionId),
  });
}

export function useEvaluationStatus(sessionId, { enabled = true, refetchInterval = false } = {}) {
  return useQuery({
    queryKey: queryKeys.evaluation.status(sessionId),
    queryFn: ({ signal }) => evaluationApi.getEvaluationStatus(sessionId, signal),
    enabled: Boolean(sessionId) && enabled,
    refetchInterval,
  });
}

export function useSessionReport(sessionId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reports.detail(sessionId),
    queryFn: ({ signal }) => reportsApi.getReport(sessionId, signal),
    enabled: Boolean(sessionId) && enabled,
    retry: (failureCount, error) => error?.status >= 500 && failureCount < 2,
  });
}

export function useCompletedReportsAggregate(sessions) {
  const completedSessions = useMemo(
    () => (sessions || []).filter((s) => s.status === SESSION_STATUS.COMPLETED).slice(0, 15),
    [sessions]
  );

  const reportQueries = useQueries({
    queries: completedSessions.map((session) => ({
      queryKey: queryKeys.reports.detail(session.id),
      queryFn: ({ signal }) => reportsApi.getReport(session.id, signal),
      staleTime: 60_000,
      retry: false,
    })),
  });

  return useMemo(() => {
    const reportsBySessionId = {};
    const reports = [];
    let isLoading = false;

    reportQueries.forEach((q, idx) => {
      if (q.isLoading) isLoading = true;
      if (q.data) {
        reportsBySessionId[completedSessions[idx].id] = q.data;
        reports.push(q.data);
      }
    });

    const averageScore =
      reports.length > 0
        ? Math.round(reports.reduce((sum, r) => sum + r.overallScore, 0) / reports.length)
        : null;

    const topicTotals = new Map();
    const improvementCounts = new Map();

    reports.forEach((report) => {
      (report.topicBreakdown || []).forEach((item) => {
        if (item.averageScore !== null && item.averageScore !== undefined) {
          const entry = topicTotals.get(item.topic) || { sum: 0, count: 0 };
          entry.sum += item.averageScore;
          entry.count += 1;
          topicTotals.set(item.topic, entry);
        }
      });
      (report.improvementAreas || []).forEach((area) => {
        improvementCounts.set(area, (improvementCounts.get(area) || 0) + 1);
      });
    });

    const topicPerformance = Array.from(topicTotals.entries())
      .map(([topic, { sum, count }]) => ({
        topic,
        averageScore: Math.round(sum / count),
        sessionsCount: count,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);

    const topImprovements = Array.from(improvementCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([text]) => text);

    return {
      isLoading,
      reports,
      reportsBySessionId,
      averageScore,
      topicPerformance,
      topImprovements,
    };
  }, [reportQueries, completedSessions]);
}
