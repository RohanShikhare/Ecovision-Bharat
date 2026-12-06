import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const VARIANT_CLASSES = {
  primary: 'bg-forest text-paper hover:bg-forest-hover border border-transparent shadow-sm',
  secondary: 'bg-white text-ink hover:bg-subtle border border-edge shadow-sm',
  ghost: 'bg-transparent text-ink hover:bg-subtle border border-transparent',
  danger: 'bg-[#B42318] text-white hover:bg-[#911C13] border border-transparent shadow-sm',
};

const SIZE_CLASSES = {
  sm: 'min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs rounded-lg',
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-5 py-3 text-sm rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
