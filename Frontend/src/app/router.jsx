import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { PublicOnlyRoute } from '../components/auth/PublicOnlyRoute';
import { PageSkeleton } from '../components/feedback/Skeleton';

const LandingPage = lazy(() => import('../features/landing/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const SignUpPage = lazy(() => import('../features/auth/SignUpPage'));
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
const InterviewSetupPage = lazy(() => import('../features/interview-setup/InterviewSetupPage'));
const InterviewWorkspacePage = lazy(
  () => import('../features/interview-session/InterviewWorkspacePage')
);
const ReportPage = lazy(() => import('../features/interview-report/ReportPage'));
const InterviewHistoryPage = lazy(
  () => import('../features/interview-history/InterviewHistoryPage')
);
const PerformancePage = lazy(() => import('../features/performance/PerformancePage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));

function RouteLoader() {
  return (
    <div className="max-w-5xl mx-auto p-6">
      <PageSkeleton />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Public Auth Routes (redirect to /dashboard if already logged in) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
          </Route>

          {/* All other routes strictly require authentication */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/setup" element={<InterviewSetupPage />} />
              <Route path="/history" element={<InterviewHistoryPage />} />
              <Route path="/performance" element={<PerformancePage />} />
              <Route path="/reports/:sessionId" element={<ReportPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Distraction-free interview room */}
            <Route path="/interview/:sessionId" element={<InterviewWorkspacePage />} />

            {/* Any unknown route requires login first (redirects to /login if unauthenticated) */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
