import { cn } from '../../lib/utils';
import { Card } from './Card';

export function ScoreRing({
  value = 0,
  label,
  description,
  size = 108,
  strokeWidth = 9,
  className,
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label={`${label}: ${clamped.toFixed(1)} out of 100`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#E3E0D5"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#0E3B2C"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-250 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-serif text-[28px] leading-none tracking-[-0.01em] tabular-nums text-ink">
              {clamped.toFixed(1)}
            </span>
            <span className="text-[11px] font-medium tabular-nums text-muted mt-0.5">/100</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-ink">{label}</p>
          {description && (
            <p className="text-xs text-muted mt-1 leading-relaxed">{description}</p>
          )}
        </div>
      </div>
    </Card>
  );
}
