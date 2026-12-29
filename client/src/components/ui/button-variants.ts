import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-[13px] font-medium transition-colors disabled:opacity-50 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-[var(--color-accent)] text-[var(--color-bg)] hover:bg-[var(--color-accent-2)]',
        outline: 'border border-[var(--color-border-hover)] hover:bg-[var(--color-surface-2)]',
        destructive:
          'border border-[var(--color-error-border)] bg-[var(--color-error-bg)] text-[var(--color-error)] hover:border-[var(--color-error)]',
        ghost: 'hover:bg-[var(--color-surface-2)]',
        link: 'underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-10 px-3.5 py-2',
        sm: 'min-h-8 gap-1.5 px-3 text-xs',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
