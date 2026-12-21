import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Copy,
  Scissors,
  ClipboardPaste,
  Trash2,
  CopyPlus,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  CornerLeftUp,
} from 'lucide-react';
import { useEditorContext } from '../../../core/context/EditorContext';
import { findParent } from '../../../core/utils/layoutUtils';
import { useUIStore } from '../../../store/uiStore';

export interface ContextMenuState {
  sectionId: string;
  x: number;
  y: number;
}

export function BlockContextMenu({
  state,
  onClose,
}: {
  state: ContextMenuState | null;
  onClose: () => void;
}) {
  const {
    sections,
    onSectionSelect,
    runBlockAction,
    hasClipboard,
    lockedIds,
    hiddenIds,
    isLocked,
    isHidden,
    toggleLock,
    toggleHidden,
    selectedSectionIds,
    containsLock,
  } = useEditorContext();
  const vi = useUIStore((s) => s.language === 'vi');
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = menu.current;
    if (!state || !el) return;
    const place = () => {
      el.style.left = Math.max(6, Math.min(state.x, window.innerWidth - el.offsetWidth - 6)) + 'px';
      el.style.top = Math.max(6, Math.min(state.y, window.innerHeight - el.offsetHeight - 6)) + 'px';
    };
    place();
    el.focus({ preventScroll: true });
    const outside = (e: Event) => {
      if (!el.contains(e.target as Node)) onClose();
    };
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', outside, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', outside, true);
      window.removeEventListener('resize', place);
    };
  }, [state, onClose]);
  if (!state) return null;
  const id = state.sectionId;
  const parent = findParent(sections, id)?.parent;
  const blocked = selectedSectionIds.some(containsLock) || containsLock(id);
  const actions = [
    { icon: Copy, label: vi ? 'Sao chép' : 'Copy', keys: 'Ctrl C', run: () => runBlockAction('copy', id) },
    {
      icon: Scissors,
      label: vi ? 'Cắt' : 'Cut',
      keys: 'Ctrl X',
      run: () => runBlockAction('cut', id),
      disabled: blocked,
    },
    {
      icon: ClipboardPaste,
      label: vi ? 'Dán' : 'Paste',
      keys: 'Ctrl V',
      run: () => runBlockAction('paste', id),
      disabled: blocked || !hasClipboard,
    },
    {
      icon: CopyPlus,
      label: vi ? 'Nhân đôi' : 'Duplicate',
      keys: 'Ctrl D',
      run: () => runBlockAction('duplicate', id),
      disabled: blocked,
    },
    {
      icon: CornerLeftUp,
      label: vi ? 'Chọn lớp cha' : 'Select parent',
      run: () => parent && onSectionSelect(parent.id),
      disabled: !parent,
    },
    {
      icon: lockedIds.has(id) ? Unlock : Lock,
      label: lockedIds.has(id) ? (vi ? 'Mở khóa' : 'Unlock') : vi ? 'Khóa lớp' : 'Lock layer',
      run: () => toggleLock(id),
      disabled: !!parent && isLocked(parent.id),
    },
    {
      icon: hiddenIds.has(id) ? Eye : EyeOff,
      label: hiddenIds.has(id)
        ? vi
          ? 'Hiện trên canvas'
          : 'Show on canvas'
        : vi
          ? 'Ẩn trên canvas'
          : 'Hide on canvas',
      run: () => toggleHidden(id),
      disabled: !!parent && isHidden(parent.id),
    },
    {
      icon: Trash2,
      label: vi ? 'Xóa' : 'Delete',
      keys: 'Del',
      run: () => runBlockAction('delete', id),
      disabled: blocked,
    },
  ];
  return createPortal(
    <div
      data-editor-chrome
      className="editor-menu"
      role="menu"
      ref={menu}
      tabIndex={-1}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || e.key === 'Tab') {
          e.preventDefault();
          onClose();
          return;
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
        const index = items.findIndex((item) => item === document.activeElement);
        items[
          (index + (e.key === 'ArrowDown' ? 1 : index === -1 ? 0 : -1) + items.length) % items.length
        ]?.focus();
      }}
    >
      {actions.map(({ label, icon: Icon, keys, run, disabled }) => (
        <button
          key={label}
          role="menuitem"
          disabled={disabled}
          onClick={() => {
            onClose();
            run();
          }}
        >
          <Icon size={14} />
          {label}
          {keys && <kbd>{keys}</kbd>}
        </button>
      ))}
    </div>,
    document.body,
  );
}
