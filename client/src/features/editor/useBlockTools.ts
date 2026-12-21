import { useCallback, useMemo, useState } from 'react';
import type { LayoutSection, PageLayout } from '../../core/types/layout.types';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import { nodesOf } from '../dynamic/model';
import type { LayoutUpdate } from './history';
import {
  moveRelative,
  pasteBlocks,
  preservesLocks,
  selectionRoots,
  type BlockAction,
  type Position,
} from './treeActions';

const clipboardKey = 'cms-editor-clipboard';
function readClipboard(): LayoutSection[] {
  const item = localStorage.getItem(clipboardKey);
  if (!item) return [];
  const value: unknown = JSON.parse(item);
  const blocks = Array.isArray(value) ? value : [value];
  function valid(block: LayoutSection): boolean {
    return (
      !!block &&
      typeof block.id === 'string' &&
      typeof block.type === 'string' &&
      !!block.props &&
      typeof block.props === 'object' &&
      (!block.children ||
        (Array.isArray(block.children) && block.children.every((child) => !child || valid(child))))
    );
  }
  return blocks.every(valid) ? blocks : [];
}

function toggle(ids: ReadonlySet<string>, id: string) {
  const next = new Set(ids);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function useBlockTools(layout: PageLayout, edit: (apply: LayoutUpdate, group?: string) => void) {
  const [lockedIds, setLocked] = useState<ReadonlySet<string>>(new Set());
  const [hiddenIds, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const vi = useUIStore((state) => state.language === 'vi');
  const alert = useAlertStore((state) => state.showAlert);
  const { isLocked, isHidden, containsLock } = useMemo(() => {
    const locked = new Set<string>();
    const hidden = new Set<string>();
    const protectedBranches = new Set<string>();
    function visit(sections: LayoutSection[], lock = false, hide = false) {
      for (const node of sections) {
        if (!node) continue;
        if (lock || lockedIds.has(node.id)) locked.add(node.id);
        if (hide || hiddenIds.has(node.id)) hidden.add(node.id);
        if (node.children) visit(node.children, locked.has(node.id), hidden.has(node.id));
        if (locked.has(node.id) || node.children?.some((c) => c && protectedBranches.has(c.id)))
          protectedBranches.add(node.id);
      }
    }
    visit(layout.sections);
    return {
      isLocked: (id: string) => locked.has(id),
      isHidden: (id: string) => hidden.has(id),
      containsLock: (id: string) => protectedBranches.has(id),
    };
  }, [layout, lockedIds, hiddenIds]);

  const warnLocked = useCallback(
    () =>
      alert(
        vi ? 'Hãy mở khóa lớp trong bảng Lớp trước khi sửa.' : 'Unlock the layer in Layers before editing.',
        'info',
      ),
    [vi, alert],
  );
  const updateLayout = useCallback(
    (apply: LayoutUpdate, group?: string) => {
      if (!lockedIds.size) return edit(apply, group);
      const next = apply(layout);
      if (!preservesLocks(layout, next, lockedIds)) return warnLocked();
      edit((current) => (current === layout ? next : current), group);
    },
    [layout, edit, lockedIds, warnLocked],
  );

  return {
    lockedIds,
    hiddenIds,
    isLocked,
    isHidden,
    containsLock,
    hoveredId,
    setHoveredId,
    updateLayout,
    warnLocked,
    toggleLock: (id: string) => setLocked((ids) => toggle(ids, id)),
    toggleHidden: (id: string) => setHidden((ids) => toggle(ids, id)),
    resetTools() {
      setLocked(new Set());
      setHidden(new Set());
      setHoveredId(null);
    },
    moveRelative(id: string, target: string, position: Position) {
      if (containsLock(id) || isLocked(target)) return warnLocked();
      const next = moveRelative(layout, id, target, position);
      if (next !== layout) edit(() => next);
    },
  };
}

export function useBlockActions(
  layout: PageLayout,
  selectedIds: string[],
  select: (ids: string[]) => void,
  tools: ReturnType<typeof useBlockTools>,
  remove: (ids: string[]) => void,
  pending: ReadonlySet<string>,
) {
  const vi = useUIStore((state) => state.language === 'vi');
  const alert = useAlertStore((state) => state.showAlert);
  const [hasClipboard, setHasClipboard] = useState(() => {
    try {
      return !!readClipboard().length;
    } catch {
      return false;
    }
  });
  function runBlockAction(action: BlockAction, target?: string) {
    const ids = target && !selectedIds.includes(target) ? [target] : selectedIds;
    const roots = selectionRoots(layout.sections, new Set(ids));
    const anchor = target ?? roots.at(-1)?.id ?? null;
    if (!roots.length && action !== 'paste') return;
    if (action !== 'copy' && roots.some((n) => tools.containsLock(n.id))) return tools.warnLocked();
    if (action === 'delete') return remove(roots.map((n) => n.id));
    if (action !== 'paste' && nodesOf(roots).some(({ node }) => pending.has(node.id))) {
      alert(vi ? 'Hãy lưu ảnh đang chờ tải lên trước.' : 'Save pending uploads first.', 'info');
      return;
    }
    try {
      if (action === 'copy' || action === 'cut') {
        localStorage.setItem(clipboardKey, JSON.stringify(roots));
        setHasClipboard(true);
        if (action === 'cut') remove(roots.map((n) => n.id));
        return;
      }
      const blocks = action === 'duplicate' ? roots : readClipboard();
      if (!blocks.length) return;
      const result = pasteBlocks(layout, blocks, anchor, action === 'duplicate');
      if (!result) {
        alert(
          vi
            ? 'Không thể chèn vào vị trí này. Kiểm tra ô trống và phạm vi dữ liệu của mẫu.'
            : 'Cannot insert here. Check grid capacity and template bindings.',
          'error',
        );
        return;
      }
      tools.updateLayout(() => result.layout);
      select(result.ids);
    } catch {
      alert(
        vi ? 'Không thể đọc hoặc ghi bộ nhớ tạm của editor.' : 'Editor clipboard unavailable or invalid.',
        'error',
      );
    }
  }
  return { runBlockAction, hasClipboard };
}
