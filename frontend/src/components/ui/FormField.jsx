import { cloneElement, isValidElement, useId } from 'react';
import { cn } from '../../lib/utils';

const BASE_CONTROL_CLASSES =
  'w-full min-h-[44px] px-3.5 py-2.5 bg-white text-ink text-sm border rounded-xl placeholder:text-muted/70 focus:outline-none focus:ring-2 transition-colors duration-150 disabled:bg-subtle disabled:text-muted disabled:cursor-not-allowed';

const CONTROL_STATE_CLASSES = {
  default: 'border-edge focus:border-forest focus:ring-forest/15',
  error: 'border-[#B42318] focus:border-[#B42318] focus:ring-[#B42318]/15',
};

export function FormField({ id: providedId, label, hint, error, required, className, children }) {
  const generatedId = useId();
  const fieldId = providedId || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  const enhancedChild =
    !providedId && isValidElement(children)
      ? cloneElement(children, {
          id: children.props.id || fieldId,
          'aria-invalid': error ? true : children.props['aria-invalid'],
          'aria-describedby': describedBy || children.props['aria-describedby'],
          hasError: Boolean(error),
        })
      : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
          {label}
          {required && <span className="text-[#B42318] ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      {enhancedChild}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-[#B42318]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, hasError = false, ...props }) {
  return (
    <input
      className={cn(
        BASE_CONTROL_CLASSES,
        hasError ? CONTROL_STATE_CLASSES.error : CONTROL_STATE_CLASSES.default,
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, hasError = false, rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cn(
        BASE_CONTROL_CLASSES,
        'min-h-[96px] resize-y',
        hasError ? CONTROL_STATE_CLASSES.error : CONTROL_STATE_CLASSES.default,
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, hasError = false, children, ...props }) {
  return (
    <select
      className={cn(
        BASE_CONTROL_CLASSES,
        hasError ? CONTROL_STATE_CLASSES.error : CONTROL_STATE_CLASSES.default,
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}
