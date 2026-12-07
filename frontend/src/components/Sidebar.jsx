import { useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  Home,
  LogOut,
  Map,
  ShieldCheck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { authService } from '../services/authService';
import { cn } from '../lib/utils';
import { BrandMark } from './ui/BrandMark';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

const ROLE_LABELS = {
  citizen: 'Citizen',
  sanitation_worker: 'Sanitation Worker',
  officer: 'Officer',
  commissioner: 'Commissioner',
  admin: 'Admin',
};

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  isMobileDrawer = false,
  onCloseMobile,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = authService.getStoredUser();

  const handleLogout = async () => {
    await authService.logout();
    if (onNavigate) onNavigate();
    navigate('/login');
  };

  const handleNavClick = (path) => {
    navigate(path);
    if (onNavigate) onNavigate();
  };

  const isItemActive = (itemPath) => {
    const current = `${location.pathname}${location.search || ''}`;
    if (itemPath.includes('?')) {
      return current === itemPath;
    }
    return current === itemPath || (location.pathname === itemPath && !location.search);
  };

  const getMenuItems = () => {
    if (user?.role === 'sanitation_worker') {
      return [{ label: 'My Assignments', path: '/dashboard/sanitation-worker', icon: Wrench }];
    }

    if (user?.role === 'officer') {
      return [
        { label: 'Officer Console', path: '/dashboard/officer', icon: ShieldCheck },
        { label: 'Gov Dashboard', path: '/dashboard/government', icon: Map },
      ];
    }

    if (['commissioner', 'admin'].includes(user?.role)) {
      const govPath = user.role === 'commissioner' ? '/dashboard/commissioner' : '/dashboard/admin';
      return [
        { label: 'Gov Dashboard', path: govPath, icon: Map },
        { label: 'Officer Console', path: '/dashboard/officer', icon: ShieldCheck },
      ];
    }

    return [
      { label: 'Dashboard', path: '/dashboard/citizen', icon: Home },
      { label: 'Submit Report', path: '/submit-report', icon: FilePlus2 },
      { label: 'My Reports', path: '/reports-list', icon: ClipboardList },
      { label: 'Score & Badge', path: '/dashboard/citizen?tab=score', icon: Award },
      { label: 'Profile', path: '/dashboard/citizen?tab=profile', icon: User },
    ];
  };

  const menuItems = getMenuItems();
  const displayName = user?.full_name || user?.name || 'User';

  return (
    <div className="flex flex-col h-full bg-forest text-paper select-none">
      {/* Header */}
      <div
        className={cn(
          'flex items-center justify-between gap-2 px-4 py-4 border-b border-white/10',
          collapsed && !isMobileDrawer && 'justify-center px-2'
        )}
      >
        <BrandMark
          onDark
          size="sm"
          showWordmark={!collapsed || isMobileDrawer}
          subtitle={
            !collapsed || isMobileDrawer
              ? IS_OFFLINE_MODE
                ? 'Offline Demo Mode'
                : 'Civic Intelligence'
              : undefined
          }
        />

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-paper/80 hover:text-paper hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-paper/75 hover:text-paper hover:bg-white/10 transition-colors shrink-0"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuItems.map((item) => {
          const active = isItemActive(item.path);
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNavClick(item.path)}
              aria-current={active ? 'page' : undefined}
              title={collapsed && !isMobileDrawer ? item.label : undefined}
              className={cn(
                'relative w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                collapsed && !isMobileDrawer && 'justify-center px-2',
                active
                  ? 'bg-white/12 text-paper'
                  : 'text-paper/75 hover:text-paper hover:bg-white/8'
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-lime"
                />
              )}
              <Icon
                className={cn('w-5 h-5 shrink-0', active ? 'text-lime' : 'text-paper/70')}
                aria-hidden="true"
              />
              {(!collapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-white/10 space-y-3">
        {(!collapsed || isMobileDrawer) && (
          <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] uppercase tracking-wider text-paper/60 font-medium">
                Signed in
              </p>
              {IS_OFFLINE_MODE && (
                <span className="px-1.5 py-0.5 rounded bg-lime text-forest text-[10px] font-bold uppercase">
                  Offline
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-paper truncate mt-0.5">{displayName}</p>
            <p className="text-xs text-paper/70 truncate">
              {ROLE_LABELS[user?.role] || 'Member'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobileDrawer ? 'Logout' : undefined}
          className={cn(
            'w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-[#B42318] text-paper transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
            collapsed && !isMobileDrawer && 'justify-center px-2'
          )}
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(!collapsed || isMobileDrawer) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
