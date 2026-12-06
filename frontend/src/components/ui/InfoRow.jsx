import { cn } from '../../lib/utils';

export function InfoRow({ icon: Icon, label, value, title, className }) {
  return (
    <div className={cn('flex items-start gap-2.5 min-w-0 text-sm', className)}>
      {Icon && (
        <Icon className="w-4 h-4 text-muted shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        {label && (
          <span className="text-xs font-medium text-muted mr-1.5">{label}:</span>
        )}
        <span
          title={title || (typeof value === 'string' ? value : undefined)}
          className="text-ink break-words"
        >
          {value}
        </span>
      </div>
    </div>
  );
}
