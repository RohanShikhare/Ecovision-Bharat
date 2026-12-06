import { cn } from '../../lib/utils';

export function BrandMark({ onDark = false, showWordmark = true, subtitle, size = 'md', className }) {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-11 h-11',
  };

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn('shrink-0', iconSizes[size] || iconSizes.md)}
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={onDark ? '#144D39' : '#0E3B2C'}
          stroke={onDark ? 'rgba(247,245,239,0.18)' : 'none'}
        />
        <path d="M7 11V8.5A1.5 1.5 0 0 1 8.5 7H11" stroke="#C6F36B" strokeWidth="2" strokeLinecap="round" />
        <path d="M21 7H23.5A1.5 1.5 0 0 1 25 8.5V11" stroke="#C6F36B" strokeWidth="2" strokeLinecap="round" />
        <path d="M25 21V23.5A1.5 1.5 0 0 1 23.5 25H21" stroke="#C6F36B" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 25H8.5A1.5 1.5 0 0 1 7 23.5V21" stroke="#C6F36B" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M11.5 20.5C11.5 14.8 15.6 11.2 21 11C21.2 16.4 17.6 20.5 11.5 20.5Z"
          fill="#2F9E62"
          stroke="#F7F5EF"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M11.5 20.5L17.5 14.5" stroke="#F7F5EF" strokeWidth="1.4" strokeLinecap="round" />
      </svg>

      {showWordmark && (
        <div className="min-w-0">
          <span
            className={cn(
              'block font-semibold tracking-tight leading-tight',
              size === 'sm' ? 'text-base' : 'text-lg',
              onDark ? 'text-paper' : 'text-ink'
            )}
          >
            EcoVision Bharat
          </span>
          {subtitle && (
            <span
              className={cn(
                'block text-xs leading-tight mt-0.5 truncate',
                onDark ? 'text-paper/75' : 'text-muted'
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
