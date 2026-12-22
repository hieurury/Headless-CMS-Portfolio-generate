import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';

export type { Breakpoint as CanvasWidth } from '../../../core/types/layout.types';
export const frameWidths = { desktop: 1280, tablet: 768, mobile: 390 };
export const frameLimits = { min: 240, max: 3840 };
export function clampFrame(px: number) {
  return Math.max(frameLimits.min, Math.min(frameLimits.max, Math.round(px)));
}
export const zoomLevels = [10, 25, 50, 75, 100, 125, 150, 200, 300, 400];

type Position = { x: number; y: number };
type Drag = Position & { id: number; left: number; top: number };

function selectedBounds(page: HTMLElement) {
  const boxes = Array.from(page.querySelectorAll('[data-block-id][data-selected]'), (block) =>
    block.getBoundingClientRect(),
  ).filter((box) => box.width > 0 && box.height > 0);
  if (!boxes.length) return;
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const width = Math.max(...boxes.map((box) => box.right)) - left;
  const height = Math.max(...boxes.map((box) => box.bottom)) - top;
  return { x: left + width / 2, y: top + height / 2, width, height };
}

export function useCanvasView(frameWidth: number, disabled: boolean) {
  const viewport = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const resizing = useRef(false);
  const manualZoom = useRef(false);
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
  const scaleTo = useCallback((value: number, anchor?: Position, automatic = false) => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page || resizing.current) return;
    manualZoom.current = !automatic;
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

  const fit = useCallback(() => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page || resizing.current) return;
    const width = (view.clientWidth - 48) / page.offsetWidth;
    const height = (view.clientHeight - 72) / page.offsetHeight;
    scaleTo(Math.floor(100 * Math.min(width, height)));
    center();
  }, [center, scaleTo]);

  const canFitSelection = useCallback(() => {
    return !!sheet.current && !!selectedBounds(sheet.current);
  }, []);

  const fitSelection = useCallback(() => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page || resizing.current) return;
    const bounds = selectedBounds(page);
    if (!bounds) return;
    // Selection bounds are in viewport pixels and already include the current zoom.
    const ratio = Math.min(
      (view.clientWidth - 48) / bounds.width,
      (view.clientHeight - 72) / bounds.height,
    );
    scaleTo(Math.floor(Number(page.style.zoom) * 100 * ratio), bounds);
    const after = selectedBounds(page);
    if (!after) return;
    const rect = view.getBoundingClientRect();
    view.scrollBy(
      after.x - rect.left - view.clientWidth / 2,
      after.y - rect.top - view.clientHeight / 2,
    );
  }, [scaleTo]);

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
      page.style.minHeight = Math.max(160, view.clientHeight - 72) + 'px';
      view.style.setProperty('--canvas-gutter-x', view.clientWidth / 2 + 'px');
      view.style.setProperty('--canvas-gutter-y', view.clientHeight / 2 + 'px');
      view.scrollBy(0, (view.clientHeight - previousHeight) / 2);
      previousHeight = view.clientHeight;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(view);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const view = viewport.current;
    const page = sheet.current;
    if (!view || !page) return;
    const first = !page.style.width;
    page.style.width = frameWidth + 'px';
    // The left edge and zoom must stay still while the user drags the right edge.
    if (resizing.current) return;
    const previousTop = view.scrollTop;
    if (!manualZoom.current) {
      const fitWidth = Math.floor((100 * (view.clientWidth - 48)) / frameWidth);
      scaleTo(Math.min(100, fitWidth), undefined, true);
    }
    center();
    if (!first) view.scrollTop = previousTop;
  }, [frameWidth, center, scaleTo]);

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
      if (e.defaultPrevented || e.altKey || e.isComposing || resizing.current) return;
      if (
        document.querySelector('dialog[open], [aria-modal="true"], .ui-floating[data-state="open"]')
      )
        return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            'input,textarea,select,[role="textbox"],[role="dialog"],dialog,[role="menu"],[role="listbox"],[role="combobox"],[role="slider"],[role="radiogroup"],[data-radix-popper-content-wrapper]',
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
      } else if (e.shiftKey && (e.code === 'Digit1' || e.code === 'Digit2')) {
        e.preventDefault();
        if (e.code === 'Digit1') fit();
        else fitSelection();
      } else if (
        e.code === 'Space' &&
        !(target instanceof Element && target.closest('button,a,[role="button"]'))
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
  }, [disabled, step, scaleTo, center, fit, fitSelection]);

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
    viewport.current?.scrollTo(start.left + start.x - e.clientX, start.top + start.y - e.clientY);
  }

  function endPan(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  return {
    viewport,
    sheet,
    resizing,
    zoom,
    scaleTo,
    fit,
    fitSelection,
    canFitSelection,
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
