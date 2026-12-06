import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleBasedRoute } from './components/RoleBasedRoute';
import { Skeleton, ToastProvider } from './components/ui';
import { authService } from './services/authService';
import './App.css';

const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Signup = lazy(() => import('./pages/Signup').then((m) => ({ default: m.Signup })));
const AuthCallback = lazy(() => import('./pages/AuthCallback').then((m) => ({ default: m.AuthCallback })));
const RoleSelection = lazy(() => import('./pages/RoleSelection').then((m) => ({ default: m.RoleSelection })));
const CitizenDashboard = lazy(() => import('./pages/CitizenDashboard').then((m) => ({ default: m.CitizenDashboard })));
const OfficerDashboard = lazy(() => import('./pages/OfficerDashboard').then((m) => ({ default: m.OfficerDashboard })));
const SanitationWorkerDashboard = lazy(() =>
  import('./pages/SanitationWorkerDashboard').then((m) => ({ default: m.SanitationWorkerDashboard }))
);
const GovernmentDashboard = lazy(() =>
  import('./pages/GovernmentDashboard').then((m) => ({ default: m.GovernmentDashboard }))
);
const ReportSubmission = lazy(() => import('./pages/ReportSubmission').then((m) => ({ default: m.ReportSubmission })));
const ReportsList = lazy(() => import('./pages/ReportsList').then((m) => ({ default: m.ReportsList })));

const ROLE_DASHBOARD_ROUTES = {
  citizen: '/dashboard/citizen',
  officer: '/dashboard/government',
  sanitation_worker: '/dashboard/sanitation-worker',
  commissioner: '/dashboard/government',
  admin: '/dashboard/government',
};

function RoleDashboardRedirect() {
  const user = authService.getStoredUser();
  const userRole = user?.role || localStorage.getItem('userRole') || 'citizen';
  const target = ROLE_DASHBOARD_ROUTES[userRole] || '/dashboard/citizen';
  return <Navigate to={target} replace />;
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-paper p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <Router>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Role Selection */}
            <Route
              path="/role-selection"
              element={
                <ProtectedRoute>
                  <RoleSelection />
                </ProtectedRoute>
              }
            />

            {/* Legacy /dashboard redirects directly to role-based dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <RoleDashboardRedirect />
                </ProtectedRoute>
              }
            />

            {/* Role-Based Dashboards */}
            <Route
              path="/dashboard/citizen"
              element={
                <RoleBasedRoute allowedRoles={['citizen']}>
                  <CitizenDashboard />
                </RoleBasedRoute>
              }
            />

            {/* Report Routes */}
            <Route
              path="/submit-report"
              element={
                <ProtectedRoute>
                  <ReportSubmission />
                </ProtectedRoute>
              }
            />

            <Route
              path="/reports-list"
              element={
                <ProtectedRoute>
                  <ReportsList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard/officer"
              element={
                <RoleBasedRoute allowedRoles={['officer', 'commissioner', 'admin']}>
                  <OfficerDashboard />
                </RoleBasedRoute>
              }
            />

            <Route
              path="/dashboard/government"
              element={
                <RoleBasedRoute allowedRoles={['officer', 'commissioner', 'admin']}>
                  <GovernmentDashboard />
                </RoleBasedRoute>
              }
            />

            <Route
              path="/dashboard/sanitation-worker"
              element={
                <RoleBasedRoute allowedRoles={['sanitation_worker', 'admin']}>
                  <SanitationWorkerDashboard />
                </RoleBasedRoute>
              }
            />

            <Route
              path="/dashboard/commissioner"
              element={
                <RoleBasedRoute allowedRoles={['commissioner']}>
                  <GovernmentDashboard />
                </RoleBasedRoute>
              }
            />

            <Route
              path="/dashboard/admin"
              element={
                <RoleBasedRoute allowedRoles={['admin']}>
                  <GovernmentDashboard />
                </RoleBasedRoute>
              }
            />

            {/* Redirect root to dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Catch-all - redirect to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </ToastProvider>
  );
}

export default App;
