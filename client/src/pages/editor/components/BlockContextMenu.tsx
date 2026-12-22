import { ContextMenu, Separator } from '../../../components/ui/primitives';
import { DropdownMenu } from 'radix-ui';
import { Fragment } from 'react';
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
  return (
    <ContextMenu
      x={state.x}
      y={state.y}
      label={vi ? 'Thao tác với block' : 'Block actions'}
      onClose={onClose}
    >
      {actions.map(({ label, icon: Icon, keys, run, disabled }, index) => (
        <Fragment key={label}>
          {(index === 4 || index === 7) && <Separator />}
          <DropdownMenu.Item className="ui-option" disabled={disabled} onSelect={run}>
            <Icon size={14} />
            {label}
            {keys && <kbd>{keys}</kbd>}
          </DropdownMenu.Item>
        </Fragment>
      ))}
    </ContextMenu>
  );
}
