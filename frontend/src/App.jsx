import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { AuthCallback } from './pages/AuthCallback';
import { RoleSelection } from './pages/RoleSelection';
import { Dashboard } from './pages/Dashboard';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { OfficerDashboard } from './pages/OfficerDashboard';
import { SanitationWorkerDashboard } from './pages/SanitationWorkerDashboard';
import { GovernmentDashboard } from './pages/GovernmentDashboard';
import { ReportSubmission } from './pages/ReportSubmission';
import { ReportsList } from './pages/ReportsList';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleBasedRoute } from './components/RoleBasedRoute';
import './App.css';

function App() {
  return (
    <Router>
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

        {/* Default Dashboard (deprecated, redirect to role-based) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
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

        {/* Future role dashboards (placeholder) */}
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
    </Router>
  );
}

export default App;
