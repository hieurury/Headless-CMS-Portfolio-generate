import type { ReactNode, Ref } from 'react';

export function PageHeader({
  title,
  description,
  children,
  headingRef,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <h1
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="min-w-0 text-[26px] leading-tight font-semibold tracking-tight wrap-anywhere"
      >
        {title}
      </h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
      {description && (
        <div className="w-full wrap-anywhere text-[var(--color-text-muted)]">{description}</div>
      )}
    </header>
  );
}
