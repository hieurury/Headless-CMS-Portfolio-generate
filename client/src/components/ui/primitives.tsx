import { Dialog as PortalDialog, DropdownMenu, Tooltip as Hint, Separator as Line } from 'radix-ui';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import clsx from 'clsx';
import './ui.css';

export const TooltipProvider = Hint.Provider;

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Hint.Root>
      <Hint.Trigger asChild>{children}</Hint.Trigger>
      <Hint.Portal>
        <Hint.Content data-editor-chrome className="ui-tip" sideOffset={6} collisionPadding={8}>
          {label}
        </Hint.Content>
      </Hint.Portal>
    </Hint.Root>
  );
}

export function Button({ className, type = 'button', title, ...props }: ComponentProps<'button'>) {
  const button = (
    <button
      {...props}
      type={type}
      aria-label={props['aria-label'] ?? title}
      className={clsx(
        'cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current',
        className,
      )}
    />
  );
  return title ? <Tooltip label={title}>{button}</Tooltip> : button;
}

export function IconButton({ className, ...props }: ComponentProps<'button'> & { title: string }) {
  return (
    <Button
      {...props}
      className={clsx(
        'inline-flex items-center justify-center rounded-sm size-7 hover:bg-[var(--color-surface-3)]',
        className,
      )}
    />
  );
}

export function Separator() {
  return <Line.Root decorative className="my-1 h-px bg-[var(--color-border)]" />;
}

export function Dialog({
  title,
  children,
  onClose,
  busy,
  className,
  style,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <PortalDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <PortalDialog.Portal>
        <PortalDialog.Overlay className="fixed inset-0 z-[1000] bg-black/55" />
        <PortalDialog.Content
          className={clsx('ui-dialog', className)}
          style={style}
          data-editor-chrome
          aria-modal="true"
          aria-busy={busy}
          aria-describedby={undefined}
        >
          <PortalDialog.Title className="sr-only">{title}</PortalDialog.Title>
          {children}
        </PortalDialog.Content>
      </PortalDialog.Portal>
    </PortalDialog.Root>
  );
}

// Tree, keyboard and canvas commands already supply viewport coordinates.
// Anchor the menu there, with Radix managing collisions, roving focus and dismissal.
export function ContextMenu({
  x,
  y,
  label,
  onClose,
  children,
}: {
  x: number;
  y: number;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <DropdownMenu.Root
      open
      modal={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DropdownMenu.Trigger asChild>
        <span
          data-editor-chrome
          aria-hidden="true"
          className="fixed pointer-events-none"
          style={{ left: x, top: y }}
        />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          data-editor-chrome
          aria-label={label}
          className="ui-floating min-w-48 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-auto"
          align="start"
          collisionPadding={6}
          onContextMenu={(event) => event.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
