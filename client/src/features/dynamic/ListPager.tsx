import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface ListPagerProps {
  page: number;
  pageSize: number;
  total: number;
  mode: 'pages' | 'more';
  vi: boolean;
  busy: boolean;
  onPage: (next: number) => void;
  moreLabel?: string;
}

type PageSlot = number | 'ellipsis-start' | 'ellipsis-end';

function buildPageSlots(currentPage: number, totalPages: number): PageSlot[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let start = Math.max(2, currentPage - 1);
  let end = Math.min(totalPages - 1, currentPage + 1);

  if (currentPage <= 3) {
    start = 2;
    end = 4;
  } else if (currentPage >= totalPages - 2) {
    start = totalPages - 3;
    end = totalPages - 1;
  }

  const slots: PageSlot[] = [1];

  if (start > 3) {
    slots.push('ellipsis-start');
  } else if (start === 3) {
    slots.push(2);
  }

  for (let p = start; p <= end; p += 1) {
    slots.push(p);
  }

  if (end < totalPages - 2) {
    slots.push('ellipsis-end');
  } else if (end === totalPages - 2) {
    slots.push(totalPages - 1);
  }

  slots.push(totalPages);
  return slots;
}

const focusRingClass =
  'outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cms-primary,currentColor)]';

const neutralButtonClass =
  'border border-[color-mix(in_srgb,currentColor_16%,transparent)] bg-transparent text-current hover:border-[color-mix(in_srgb,currentColor_34%,transparent)] hover:bg-[color-mix(in_srgb,currentColor_6%,transparent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color-mix(in_srgb,currentColor_16%,transparent)] disabled:hover:bg-transparent';

const activePageClass =
  'border border-[var(--cms-primary,currentColor)] bg-[color-mix(in_srgb,var(--cms-primary,currentColor)_12%,transparent)] font-semibold text-current disabled:cursor-not-allowed disabled:opacity-60';

const loadMoreButtonClass =
  'border border-[color-mix(in_srgb,var(--cms-primary,currentColor)_32%,transparent)] bg-[color-mix(in_srgb,var(--cms-primary,currentColor)_8%,transparent)] text-current hover:border-[var(--cms-primary,currentColor)] hover:bg-[color-mix(in_srgb,var(--cms-primary,currentColor)_14%,transparent)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[color-mix(in_srgb,var(--cms-primary,currentColor)_32%,transparent)] disabled:hover:bg-[color-mix(in_srgb,var(--cms-primary,currentColor)_8%,transparent)]';

export function ListPager({ page, pageSize, total, mode, vi, busy, onPage, moreLabel }: ListPagerProps) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;
  const currentPage = Math.min(page, totalPages);
  const remaining = Math.max(0, total - currentPage * pageSize);
  const navLabel = vi ? 'Phân trang' : 'Pagination';

  const goTo = (next: number) => {
    if (busy) {
      return;
    }
    const clamped = Math.min(Math.max(1, Math.floor(next)), totalPages);
    if (clamped === currentPage) {
      return;
    }
    onPage(clamped);
  };

  if (mode === 'more') {
    if (currentPage >= totalPages || remaining <= 0) {
      return null;
    }

    const locale = vi ? 'vi-VN' : 'en-US';
    const remainingFormatted = remaining.toLocaleString(locale);
    const trimmedLabel = moreLabel?.trim();
    const idleLabel = trimmedLabel || (vi ? 'Xem thêm' : 'Load more');
    const loadingLabel = vi ? 'Đang tải…' : 'Loading…';
    const remainingText = vi ? `còn ${remainingFormatted}` : `${remainingFormatted} left`;

    return (
      <nav
        aria-label={navLabel}
        aria-busy={busy || undefined}
        className="flex items-center justify-center text-current"
      >
        <button
          type="button"
          disabled={busy}
          onClick={() => goTo(currentPage + 1)}
          className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 flex-wrap justify-center [overflow-wrap:anywhere] text-sm font-medium transition-colors duration-150 ${loadMoreButtonClass} ${focusRingClass}`}
        >
          {busy ? (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : null}
          <span>{busy ? loadingLabel : idleLabel}</span>
          <span className="text-xs font-normal tabular-nums opacity-75">({remainingText})</span>
        </button>
      </nav>
    );
  }

  const slots = buildPageSlots(currentPage, totalPages);
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;
  const prevLabel = vi ? 'Trước' : 'Prev';
  const nextLabel = vi ? 'Sau' : 'Next';
  const prevAriaLabel = vi ? 'Trang trước' : 'Previous page';
  const nextAriaLabel = vi ? 'Trang sau' : 'Next page';
  const statusAriaLabel = vi
    ? `Trang ${currentPage} trên ${totalPages}`
    : `Page ${currentPage} of ${totalPages}`;

  return (
    <nav
      aria-label={navLabel}
      aria-busy={busy || undefined}
      className="flex items-center justify-between gap-2 text-current @min-[36rem]:justify-center @min-[36rem]:gap-1.5"
    >
      <button
        type="button"
        disabled={busy || !canPrev}
        aria-label={prevAriaLabel}
        onClick={() => goTo(currentPage - 1)}
        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${neutralButtonClass} ${focusRingClass}`}
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span className="hidden @min-[20rem]:inline">{prevLabel}</span>
      </button>

      <span
        aria-live="polite"
        aria-label={statusAriaLabel}
        className="inline-flex min-h-[44px] items-center justify-center px-2 text-sm font-medium tabular-nums opacity-80 @min-[36rem]:hidden"
      >
        {currentPage} / {totalPages}
      </span>

      <ol className="m-0 hidden list-none items-center gap-1 p-0 @min-[36rem]:flex">
        {slots.map((slot) => {
          if (typeof slot !== 'number') {
            return (
              <li key={slot} className="m-0 p-0">
                <span
                  aria-hidden="true"
                  className="inline-flex min-h-[44px] min-w-[32px] select-none items-center justify-center text-sm opacity-55"
                >
                  …
                </span>
              </li>
            );
          }

          const isCurrent = slot === currentPage;
          const pageAriaLabel = vi ? `Trang ${slot}` : `Page ${slot}`;

          return (
            <li key={slot} className="m-0 p-0">
              <button
                type="button"
                disabled={busy}
                aria-label={pageAriaLabel}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => goTo(slot)}
                className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg px-2.5 text-sm tabular-nums transition-colors duration-150 ${
                  isCurrent ? activePageClass : `font-medium ${neutralButtonClass}`
                } ${focusRingClass}`}
              >
                {slot}
              </button>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        disabled={busy || !canNext}
        aria-label={nextAriaLabel}
        onClick={() => goTo(currentPage + 1)}
        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${neutralButtonClass} ${focusRingClass}`}
      >
        <span className="hidden @min-[20rem]:inline">{nextLabel}</span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />
      </button>
    </nav>
  );
}
