import { cn } from '../../lib/utils';

export function PageHeader({ eyebrow, title, subtitle, actions, className }) {
  return (
    <header
      className={cn(
        'flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-edge',
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-forest">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-[32px] md:text-[40px] leading-[1.1] tracking-[-0.01em] text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted max-w-2xl leading-relaxed">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>
      )}
    </header>
  );
}
