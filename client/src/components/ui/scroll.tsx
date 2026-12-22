import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type Ref } from 'react';
import { ScrollArea as RadixScrollArea } from 'radix-ui';
import clsx from 'clsx';

type ScrollAreaProps = Omit<ComponentPropsWithoutRef<typeof RadixScrollArea.Root>, 'orientation'> & {
  orientation?: 'vertical' | 'horizontal' | 'both';
  viewportRef?: Ref<HTMLDivElement>;
  viewportClassName?: string;
};

function Track({ orientation, scrolling }: { orientation: 'vertical' | 'horizontal'; scrolling: boolean }) {
  return (
    <RadixScrollArea.Scrollbar
      data-editor-chrome
      forceMount={scrolling || undefined}
      orientation={orientation}
      className={clsx(
        'z-10 flex touch-none select-none p-[3px]',
        orientation === 'vertical' ? 'w-3' : 'h-3 flex-col',
      )}
    >
      <RadixScrollArea.Thumb className="relative flex-1 rounded-full bg-[var(--color-text-muted)] opacity-45 transition-opacity hover:opacity-80 active:opacity-100" />
    </RadixScrollArea.Scrollbar>
  );
}

/** Keep scroll events, focus and imperative scrollTo on the actual viewport. */
export function ScrollArea({
  children,
  className,
  viewportClassName,
  viewportRef,
  orientation = 'vertical',
  'aria-label': label,
  id,
  role,
  type = 'hover',
  scrollHideDelay = 800,
  tabIndex,
  ...props
}: ScrollAreaProps) {
  const [scrolling, setScrolling] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <RadixScrollArea.Root
      type={type}
      scrollHideDelay={scrollHideDelay}
      className={clsx('relative min-h-0 min-w-0 overflow-hidden', className)}
      {...props}
    >
      <RadixScrollArea.Viewport
        disableImplicitContentElement
        ref={viewportRef}
        id={id}
        role={role ?? (label ? 'region' : undefined)}
        aria-label={label}
        tabIndex={tabIndex ?? (label ? 0 : undefined)}
        onScroll={(event) => {
          // Keep the same hint for keyboard and touch scrolling without pointer hover.
          if (type !== 'hover' || event.currentTarget.matches(':hover')) return;
          window.clearTimeout(timer.current);
          setScrolling(true);
          timer.current = window.setTimeout(() => setScrolling(false), scrollHideDelay);
        }}
        className={clsx(
          'size-full overscroll-contain focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-current',
          viewportClassName,
        )}
      >
        {/* A vertical panel should shrink long fields instead of using table intrinsic width. */}
        <RadixScrollArea.Content style={orientation === 'vertical' ? { display: 'block' } : undefined}>
          {children}
        </RadixScrollArea.Content>
      </RadixScrollArea.Viewport>
      {orientation !== 'horizontal' && <Track orientation="vertical" scrolling={scrolling} />}
      {orientation !== 'vertical' && <Track orientation="horizontal" scrolling={scrolling} />}
      {orientation === 'both' && <RadixScrollArea.Corner />}
    </RadixScrollArea.Root>
  );
}
