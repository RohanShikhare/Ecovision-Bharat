import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-10 h-10',
};

export function Spinner({ size = 'md', label = 'Loading', className }) {
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-label={label}>
      <Loader2
        className={cn('animate-spin text-forest', SIZE_MAP[size] || SIZE_MAP.md, className)}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-subtle', className)}
    />
  );
}
