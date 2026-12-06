import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services/authService';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(true);
  const user = authService.getStoredUser();

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const isItemActive = (itemPath) => {
    const current = `${location.pathname}${location.search || ''}`;
    return current === itemPath || location.pathname === itemPath;
  };

  // Menu items based on user role
  const getMenuItems = () => {
    if (user?.role === 'sanitation_worker') {
      return [
        { label: 'My Assignments', path: '/dashboard/sanitation-worker', icon: '🧹' },
      ];
    }

    if (['officer', 'commissioner', 'admin'].includes(user?.role)) {
      // Officer/Commissioner/Admin menu
      return [
        { label: 'Gov Dashboard', path: '/dashboard/government', icon: '🏛️' },
        { label: 'Officer Console', path: '/dashboard/officer', icon: '👮' },
      ];
    }

    // Citizen menu (default)
    return [
      { label: 'Dashboard', path: '/dashboard/citizen', icon: '🏠' },
      { label: 'Submit Report', path: '/submit-report', icon: '📋' },
      { label: 'My Reports', path: '/reports-list', icon: '📊' },
      { label: 'Score & Badge', path: '/dashboard/citizen?tab=score', icon: '⭐' },
      { label: 'Profile', path: '/dashboard/citizen?tab=profile', icon: '👤' },
    ];
  };

  const menuItems = getMenuItems();

  const roleLabel = {
    citizen: 'Citizen',
    sanitation_worker: 'Sanitation Worker',
    officer: 'Officer',
    commissioner: 'Commissioner',
    admin: 'Admin',
  };

  return (
    <div className={`fixed left-0 top-0 h-screen text-white transition-all duration-300 ${isOpen ? 'w-72' : 'w-20'} z-40`}>
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-teal-950 to-emerald-950" />
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.5),transparent_45%),radial-gradient(circle_at_80%_10%,rgba(13,148,136,0.4),transparent_35%)]" />

      {/* Header */}
      <div className="relative p-4 flex items-center justify-between border-b border-white border-opacity-10">
        {isOpen && (
          <div>
            <h2 className="text-xl font-bold tracking-tight text-emerald-200">EcoVision Bharat</h2>
            <p className="text-xs text-emerald-100 opacity-80">Civic Intelligence Workspace</p>
            {IS_OFFLINE_MODE && (
              <span className="inline-block mt-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-amber-400 text-slate-950">
                Offline Mode • Dummy Data
              </span>
            )}
          </div>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1.5 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
        >
          <svg className={`w-5 h-5 transition-transform ${isOpen ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Menu Items */}
      <nav className="relative p-4 space-y-2.5">
        {menuItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              isItemActive(item.path)
                ? 'bg-white bg-opacity-15 text-white shadow-lg ring-1 ring-emerald-200 ring-opacity-40'
                : 'hover:bg-white hover:bg-opacity-10 text-slate-200'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            {isOpen && <span className="font-medium">{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* User Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white border-opacity-10">
        {isOpen && (
          <div className="mb-4 pb-4 border-b border-white border-opacity-10">
            <p className="text-xs uppercase tracking-widest text-emerald-100 opacity-70">Logged In As</p>
            <p className="font-semibold text-white truncate mt-1">{user?.name || user?.full_name || 'User'}</p>
            <p className="text-xs text-emerald-100 opacity-80 mt-1">{roleLabel[user?.role] || 'Member'}</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 transition-colors text-white font-medium"
        >
          <span className="text-lg">🚪</span>
          {isOpen && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
