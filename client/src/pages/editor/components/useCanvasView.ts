import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';

export type CanvasWidth = 'desktop' | 'tablet' | 'mobile';
export const frameWidths = { desktop: '100%', tablet: 768, mobile: 390 };
export const zoomLevels = [10, 25, 50, 75, 100, 125, 150, 200, 300, 400];

type Position = { x: number; y: number };
type Drag = Position & { id: number; left: number; top: number };

export function useCanvasView(widthMode: CanvasWidth, disabled: boolean) {
  const viewport = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [zoom, setZoom] = useState(100);
  const [hand, setHand] = useState(false);
  const [space, setSpace] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Each gutter is half a viewport so even a short page can be panned.
  // Align the top of long pages below the first block's label.
  const center = useCallback(() => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page) return;
    const rect = page.getBoundingClientRect();
    view.scrollLeft = rect.width / 2;
    view.scrollTop = Math.min(rect.height / 2, view.clientHeight / 2 - 36);
  }, []);

  // Native zoom keeps the scroll extent and hit testing in sync. Restore
  // the pixel under the pointer (or center) after the page changes size.
  const scaleTo = useCallback((value: number, anchor?: Position) => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page) return;
    const before = page.getBoundingClientRect();
    if (!before.width) return;
    const bounds = view.getBoundingClientRect();
    const x = (anchor?.x ?? bounds.left + view.clientWidth / 2) - before.left;
    const y = (anchor?.y ?? bounds.top + view.clientHeight / 2) - before.top;
    const next = Math.max(10, Math.min(400, Math.round(value)));
    page.style.zoom = String(next / 100);
    const after = page.getBoundingClientRect();
    const ratio = after.width / before.width;
    view.scrollBy(
      after.left - before.left + x * (ratio - 1),
      after.top - before.top + y * (ratio - 1),
    );
    setZoom(next);
  }, []);

  function fit() {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page) return;
    const width = (view.clientWidth - 48) / page.offsetWidth;
    const height = (view.clientHeight - 72) / page.offsetHeight;
    scaleTo(Math.floor(100 * Math.min(width, height)));
    center();
  }

  const step = useCallback(
    (direction: number) => {
      const current = Math.round(Number(sheet.current?.style.zoom) * 100);
      const levels = direction > 0 ? zoomLevels : [...zoomLevels].reverse();
      const next = levels.find((value) => (value - current) * direction > 0);
      if (next !== undefined) scaleTo(next);
    },
    [scaleTo],
  );

  useLayoutEffect(() => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page) return;
    let previousHeight = view.clientHeight;
    const resize = () => {
      // Keep the current horizontal pan and reading position when a sidebar changes width.
      const previousWidth = page.getBoundingClientRect().width;
      const width =
        widthMode === 'desktop'
          ? Math.max(320, view.clientWidth - 48)
          : frameWidths[widthMode];
      page.style.width = width + 'px';
      page.style.minHeight = Math.max(160, view.clientHeight - 72) + 'px';
      view.style.setProperty('--canvas-gutter-x', view.clientWidth / 2 + 'px');
      view.style.setProperty('--canvas-gutter-y', view.clientHeight / 2 + 'px');
      view.scrollBy(
        (page.getBoundingClientRect().width - previousWidth) / 2,
        (view.clientHeight - previousHeight) / 2,
      );
      previousHeight = view.clientHeight;
    };
    resize();
    scaleTo(
      Math.min(
        100,
        Math.floor((100 * (view.clientWidth - 48)) / page.offsetWidth),
      ),
    );
    center();
    const observer = new ResizeObserver(resize);
    observer.observe(view);
    return () => observer.disconnect();
  }, [widthMode, center, scaleTo]);

  useEffect(() => {
    const view = viewport.current;
    if (!view || disabled) return;
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = e.deltaMode === 0 ? e.deltaY : e.deltaY * 16;
      const current = Number(sheet.current?.style.zoom) * 100;
      scaleTo(current * Math.exp(-delta * 0.0025), {
        x: e.clientX,
        y: e.clientY,
      });
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.isComposing) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            'input,textarea,select,[role="textbox"],[role="dialog"],dialog',
          ))
      )
        return;
      if (e.ctrlKey || e.metaKey) {
        if (!['+', '=', '-', '0'].includes(e.key)) return;
        e.preventDefault();
        if (e.key === '0') {
          scaleTo(100);
          center();
        } else step(e.key === '-' ? -1 : 1);
      } else if (
        e.code === 'Space' &&
        !(
          target instanceof Element &&
          target.closest('button,a,[role="button"]')
        )
      ) {
        e.preventDefault();
        setSpace(true);
      } else if (e.key === 'Escape') setHand(false);
    };
    const keyup = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpace(false);
    };
    const reset = () => {
      setSpace(false);
      drag.current = null;
      setDragging(false);
    };
    view.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', reset);
    return () => {
      view.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', reset);
      reset();
    };
  }, [disabled, step, scaleTo, center]);

  function startPan(e: PointerEvent<HTMLDivElement>) {
    const view = viewport.current;
    if (e.button !== 0 || !view || drag.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: view.scrollLeft,
      top: view.scrollTop,
    };
    setDragging(true);
  }

  function pan(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    viewport.current?.scrollTo(
      start.left + start.x - e.clientX,
      start.top + start.y - e.clientY,
    );
  }

  function endPan(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  return {
    viewport,
    sheet,
    zoom,
    scaleTo,
    fit,
    step,
    center,
    setHand,
    hand,
    dragging,
    panning: hand || space || dragging,
    startPan,
    pan,
    endPan,
  };
}
