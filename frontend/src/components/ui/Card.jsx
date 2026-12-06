import { cn } from '../../lib/utils';

const SURFACE_CLASSES = {
  default: 'bg-white border-edge',
  subtle: 'bg-subtle border-edge',
  tint: 'bg-forest-tint border-forest/20',
};

export function Card({ surface = 'default', className, children, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl border shadow-soft',
        SURFACE_CLASSES[surface] || SURFACE_CLASSES.default,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div className={cn('px-6 pt-6 pb-4 border-b border-edge', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }) {
  return (
    <h2 className={cn('text-lg font-semibold text-ink tracking-tight', className)} {...props}>
      {children}
    </h2>
  );
}

export function CardDescription({ className, children, ...props }) {
  return (
    <p className={cn('text-sm text-muted mt-1', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div className={cn('p-6', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }) {
  return (
    <div className={cn('px-6 py-4 bg-subtle/60 border-t border-edge rounded-b-2xl', className)} {...props}>
      {children}
    </div>
  );
}
