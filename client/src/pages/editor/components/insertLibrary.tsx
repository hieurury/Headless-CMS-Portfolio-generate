import { useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { childRuleFor } from '@cms/layout-core/rules';
import { findParent, findSectionById } from '../../../core/utils/layoutUtils';
import type { PageLayout } from '../../../core/types/layout.types';

export interface Destination {
  parentId: string | null;
  index?: number;
}

export function useLibraryIds(key: 'recent' | 'favorites') {
  const storageKey = 'cms.insert.' + key;
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(data)) return data.filter((item) => typeof item === 'string');
    } catch {
      /* Storage can be disabled in a private browser. */
    }
    return [];
  });
  const save = (id: string) => {
    const others = ids.filter((value) => value !== id);
    const next =
      key === 'recent' ? [id, ...others].slice(0, 10) : ids.includes(id) ? others : [id, ...others];
    setIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* The panel can still be used without persistent preferences. */
    }
  };
  return [ids, save] as const;
}

function destinationAt(layout: PageLayout, x: number, y: number) {
  const hit = document.elementsFromPoint(x, y).find((el) => el.closest('.canvas-page'));
  if (!hit || hit.closest('[data-locked]')) return;
  const target = hit.closest<HTMLElement>('[data-block-id],[data-insert-slot]');
  const id = target?.dataset.insertSlot ?? target?.dataset.blockId;
  if (!target || !id) return { parentId: null, box: hit.closest('.canvas-page')!.getBoundingClientRect() };
  const block = findSectionById(layout.sections, id);
  if (!block) return;
  const box = target.getBoundingClientRect();
  if (block.type === '_empty' || childRuleFor(block.type) === 'any') return { parentId: id, box };
  const info = findParent(layout.sections, id);
  if (!info || (info.parent && childRuleFor(info.parent.type) !== 'any')) return;
  const after = y > box.top + box.height / 2;
  return {
    parentId: info.parent?.id ?? null,
    index: info.index + Number(after),
    box: { left: box.left, top: after ? box.bottom : box.top, width: box.width, height: 2 },
  };
}

// A captured pointer can cross the dialog boundary without making the canvas interactive.
export function useLibraryDrag<T extends { name: string }>(
  layout: PageLayout,
  insert: (item: T, target: Destination) => void,
  vi: boolean,
) {
  const start = useRef<{ x: number; y: number; item: T; pointerId: number } | null>(null);
  const [drag, setDrag] = useState<{
    x: number;
    y: number;
    item: T;
    target: ReturnType<typeof destinationAt>;
  } | null>(null);
  const cancel = () => {
    start.current = null;
    setDrag(null);
  };
  const handlers = (item: T) => ({
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { x: event.clientX, y: event.clientY, item, pointerId: event.pointerId };
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const pending = start.current;
      if (!pending || pending.pointerId !== event.pointerId) return;
      const { clientX: x, clientY: y } = event;
      if (!drag && Math.hypot(x - pending.x, y - pending.y) < 6) return;
      setDrag({ x, y, item: pending.item, target: destinationAt(layout, x, y) });
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      const pending = start.current;
      if (!pending || pending.pointerId !== event.pointerId) return;
      cancel();
      if (!drag) return;
      const target = destinationAt(layout, event.clientX, event.clientY);
      if (target) insert(pending.item, target);
    },
    onLostPointerCapture: cancel,
    onPointerCancel: cancel,
  });
  const box = drag?.target?.box;
  const overlay =
    drag &&
    createPortal(
      <div data-editor-chrome className="pointer-events-none fixed inset-0 z-[1200]">
        {box && (
          <div
            className="absolute bg-indigo-500/10 ring-2 ring-inset ring-indigo-500"
            style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
          />
        )}
        <span
          className="absolute rounded-md bg-[var(--color-text)] px-3 py-2 text-xs text-[var(--color-bg)] shadow-lg"
          style={{ left: drag.x + 10, top: drag.y + 10 }}
        >
          {box ? drag.item.name : vi ? 'Kéo vào trang hoặc ô trống' : 'Drag onto the page or an empty cell'}
        </span>
      </div>,
      document.body,
    );
  return { handlers, overlay, dragging: !!drag };
}
