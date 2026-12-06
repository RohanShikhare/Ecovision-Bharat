import { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { BrandMark } from './ui/BrandMark';
import { cn } from '../lib/utils';

export function AppShell({ children, contentClassName }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the drawer when opened
    drawerRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col lg:flex-row">
      {/* Desktop Sticky Sidebar (256px expanded, 80px collapsed; flex reflows main content cleanly) */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen border-r border-forest/20 transition-[width] duration-200 ease-out z-30',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </aside>

      {/* Mobile Sticky Top Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 h-16 bg-forest text-paper border-b border-white/10 px-4 flex items-center justify-between">
        <BrandMark onDark size="sm" />
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-paper hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
        >
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>
      </header>

      {/* Mobile Accessible Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="lg:hidden fixed inset-0 z-50 flex"
        >
          <div
            aria-hidden="true"
            onClick={closeMobile}
            className="fixed inset-0 bg-ink/50 backdrop-blur-[2px]"
          />
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl focus:outline-none"
          >
            <Sidebar
              isMobileDrawer
              onCloseMobile={closeMobile}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 min-w-0">
        <div className={cn('max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8', contentClassName)}>
          {children}
        </div>
      </main>
    </div>
  );
}
