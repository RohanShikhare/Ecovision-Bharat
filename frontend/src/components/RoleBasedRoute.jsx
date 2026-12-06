import { Navigate } from 'react-router-dom';
import { authService } from '../services/authService';

// Component to protect routes by role
export function RoleBasedRoute({ children, allowedRoles = [] }) {
  const user = authService.getStoredUser();
  const isAuthenticated = authService.isAuthenticated();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Get role from user object first, then fallback to localStorage userRole, then default to citizen
  const userRole = user?.role || localStorage.getItem('userRole') || 'citizen';

  // If no roles specified, allow all authenticated users
  if (allowedRoles.length === 0) {
    return children;
  }

  // If user role is in allowed roles, show the page
  if (allowedRoles.includes(userRole)) {
    return children;
  }

  // Map roles to their dashboard routes
  const roleRoutes = {
    citizen: '/dashboard/citizen',
    officer: '/dashboard/government',
    sanitation_worker: '/dashboard/sanitation-worker',
    commissioner: '/dashboard/government',
    admin: '/dashboard/government',
  };

  // Redirect to user's own dashboard if accessing unauthorized route
  const userDashboard = roleRoutes[userRole] || '/dashboard/citizen';
  return <Navigate to={userDashboard} replace />;
}
