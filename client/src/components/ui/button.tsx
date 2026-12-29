import type { ComponentProps, ReactElement } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { Slot, Tooltip as Hint } from 'radix-ui';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button-variants';
import './ui.css';
export function TooltipProvider(props: ComponentProps<typeof Hint.Provider>) {
  return <Hint.Provider {...props} />;
}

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

// Existing editor controls and public blocks provide their own layout unless a variant is requested.
export function Button({
  className,
  type,
  title,
  asChild = false,
  variant,
  size,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  const base =
    'cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current';
  const button = (
    <Comp
      {...props}
      {...(!asChild && { type: type ?? 'button' })}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-label={props['aria-label'] ?? title}
      className={
        variant || size
          ? cn(base, buttonVariants({ variant, size }), className)
          : [base, className].filter(Boolean).join(' ')
      }
    />
  );
  return title ? <Tooltip label={title}>{button}</Tooltip> : button;
}
