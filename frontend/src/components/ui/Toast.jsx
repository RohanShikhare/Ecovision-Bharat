import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

const ToastContext = createContext(null);

const TOAST_VARIANTS = {
  info: {
    container: 'bg-white border-edge text-ink',
    icon: Info,
    iconColor: 'text-forest',
  },
  success: {
    container: 'bg-white border-[#BBE0C9] text-ink',
    icon: CheckCircle2,
    iconColor: 'text-[#1F633B]',
  },
  error: {
    container: 'bg-white border-[#F7BEBA] text-ink',
    icon: AlertCircle,
    iconColor: 'text-[#B42318]',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, variant = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const meta = TOAST_VARIANTS[item.variant] || TOAST_VARIANTS.info;
          const Icon = meta.icon;
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-soft animate-fade-up',
                meta.container
              )}
            >
              <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', meta.iconColor)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {item.title && <p className="text-sm font-semibold text-ink">{item.title}</p>}
                {item.description && <p className="text-xs text-muted mt-0.5">{item.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-muted hover:text-ink hover:bg-subtle"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
      dismiss: () => {},
    };
  }
  return ctx;
}
