import { Navigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { getRoleHome } from '../lib/roles';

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

  // Redirect to user's own home route if accessing unauthorized route
  return <Navigate to={getRoleHome(userRole)} replace />;
}
