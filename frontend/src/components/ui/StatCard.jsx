import { cn } from '../../lib/utils';
import { Card } from './Card';

export function StatCard({ label, value, suffix, icon: Icon, hint, className }) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted leading-snug">
            {label}
          </p>
          <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
            <span className="font-serif text-[36px] leading-[1.05] tracking-[-0.01em] tabular-nums text-ink">
              {value}
            </span>
            {suffix && (
              <span className="text-sm font-medium tabular-nums text-muted">{suffix}</span>
            )}
          </div>
          {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
        </div>
        {Icon && (
          <span className="w-10 h-10 rounded-xl bg-forest-tint text-forest flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
        )}
      </div>
    </Card>
  );
}
