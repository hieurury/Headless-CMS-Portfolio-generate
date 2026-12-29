import { useRef, type ReactNode } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../ui';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';

interface LoadingStateProps {
  label: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex w-full min-w-0 items-center justify-center gap-2.5 px-4 py-12 text-sm leading-relaxed text-[var(--color-text-muted)]"
    >
      <Loader2
        className="size-4 shrink-0 animate-spin text-[var(--color-text-muted)] motion-reduce:animate-none"
        aria-hidden="true"
      />
      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--color-border-hover)] px-6 py-12 text-center">
      {icon ? (
        <div
          aria-hidden="true"
          className="mb-3 flex size-10 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] text-[var(--color-text-muted)] [&_svg]:size-5"
        >
          {icon}
        </div>
      ) : null}

      <h3 className="max-w-md min-w-0 text-sm font-medium leading-snug text-[var(--color-text)] break-words [overflow-wrap:anywhere]">
        {title}
      </h3>

      {description != null ? (
        <div className="mt-1.5 max-w-md min-w-0 text-sm leading-relaxed text-[var(--color-text-muted)] break-words [overflow-wrap:anywhere]">
          {description}
        </div>
      ) : null}

      {action != null ? (
        <div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-2">{action}</div>
      ) : null}
    </div>
  );
}

interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  destructive?: boolean;
  error?: string;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy = false,
  destructive = false,
  error,
}: ConfirmDialogProps) {
  const previousFocus = useRef<HTMLElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !busy) {
      onCancel();
    }
  };

  const handleConfirm = () => {
    if (!busy) {
      onConfirm();
    }
  };

  return (
    <AlertDialog open onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className="max-w-[calc(100vw-2rem)] min-w-0 text-[var(--color-text)] sm:max-w-md"
        onCloseAutoFocus={(event) => {
          // This controlled dialog may have no Radix Trigger (e.g. a blocked route).
          const previous = previousFocus.current;
          if (
            previous?.isConnected &&
            (document.activeElement === document.body ||
              document.activeElement?.closest('[role=alertdialog]'))
          ) {
            event.preventDefault();
            previous.focus();
          }
        }}
        onOpenAutoFocus={(event) => {
          if (
            document.activeElement instanceof HTMLElement &&
            !document.activeElement.closest('[role=alertdialog]')
          )
            previousFocus.current = document.activeElement;
          if (cancelRef.current && !cancelRef.current.disabled) {
            event.preventDefault();
            cancelRef.current.focus();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (busy) {
            event.preventDefault();
          }
        }}
      >
        <AlertDialogHeader className="min-w-0 text-left">
          <AlertDialogTitle className="min-w-0 text-base font-semibold leading-snug text-[var(--color-text)] break-words [overflow-wrap:anywhere]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription
            asChild
            className="min-w-0 text-sm leading-relaxed text-[var(--color-text-muted)] break-words [overflow-wrap:anywhere]"
          >
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && <ErrorState message={error} />}

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel
            ref={cancelRef}
            disabled={busy}
            className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-center"
          >
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{cancelLabel}</span>
          </AlertDialogCancel>

          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            size="default"
            disabled={busy}
            aria-busy={busy || undefined}
            onClick={handleConfirm}
            className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-center"
          >
            {busy ? (
              <Loader2
                className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{confirmLabel}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ErrorState({ message }: { message: ReactNode }) {
  return (
    <div role="alert" className="flex min-w-0 items-start gap-2 text-sm text-[var(--color-error)]">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0 wrap-anywhere">{message}</span>
    </div>
  );
}
