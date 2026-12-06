import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

const MAX_WIDTH_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  size = 'md',
  className,
  children,
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px]" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <Dialog.Content
            className={cn(
              'relative w-full bg-white rounded-2xl border border-edge shadow-soft p-6 focus:outline-none animate-fade-up max-h-[90vh] overflow-y-auto',
              MAX_WIDTH_CLASSES[size] || MAX_WIDTH_CLASSES.md,
              className
            )}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-edge">
              <div className="min-w-0">
                {title && (
                  <Dialog.Title className="text-lg font-semibold text-ink tracking-tight">
                    {title}
                  </Dialog.Title>
                )}
                {description && (
                  <Dialog.Description className="text-sm text-muted mt-1">
                    {description}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <div className="pt-4">{children}</div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
