import type { BlockAction, Position } from '../../features/editor/treeActions';
import React, { createContext, useContext } from 'react';
import type { LayoutSection } from '../types/layout.types';

export type PendingUpload = {
  sectionId: string;
  fieldKey?: string;
  file: File;
  objectUrl: string;
};

export interface EditorContextValue {
  isEditorMode: boolean;
  /** true = Preview mode (links work, no editing). false = Edit mode (inline editing active). */
  previewMode: boolean;
  pointerMode: 'normal' | 'select';
  selectedSectionId: string | null;
  selectedSectionIds: string[];
  selectedFieldKey: string | null;
  sections: LayoutSection[];

  lockedIds: ReadonlySet<string>;
  hiddenIds: ReadonlySet<string>;
  isLocked: (id: string) => boolean;
  isHidden: (id: string) => boolean;
  containsLock: (id: string) => boolean;
  toggleLock: (id: string) => void;
  toggleHidden: (id: string) => void;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  moveRelative: (id: string, target: string, position: Position) => void;
  hasClipboard: boolean;
  runBlockAction: (action: BlockAction, target?: string) => void;
  // Selection
  onSectionSelect: (id: string, multi?: boolean) => void;
  onFieldSelect: (sectionId: string, fieldKey: string) => void;
  onPointerModeChange: (mode: 'normal' | 'select') => void;

  // Preview mode toggle
  onTogglePreviewMode: () => void;

  // Top-level reorder (by index, from sidebar or preview sort)
  onSectionReorder: (oldIndex: number, newIndex: number) => void;

  // Child management (for container blocks)
  onAddChild: (parentId: string, childType?: string) => void;
  onRemoveSections: (sectionIds: string[]) => void;
  onRemoveSection: (sectionId: string) => void;
  onMoveToContainer: (sectionId: string, toContainerId: string | null, toIndex?: number) => void;
  onReorderChildren: (parentId: string, oldIndex: number, newIndex: number) => void;
  /** Replace an _empty slot block with a real block that was dragged onto it */
  onReplaceEmptySlot: (sectionId: string, slotId: string) => void;

  // Props / name editing (works for any depth — finds section by id)
  onPropsChange: (sectionId: string, newProps: Record<string, unknown>) => void;
  onNameChange: (sectionId: string, name: string) => void;

  // Pending Uploads for global save
  pendingUploads: PendingUpload[];
  setPendingUpload: (sectionId: string, file: File, objectUrl: string, fieldKey?: string) => void;
  removePendingUpload: (sectionId: string, fieldKey?: string) => void;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export const EditorProvider: React.FC<{
  value: EditorContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;

export function useEditorContext() {
  const context = useContext(EditorContext);
  if (!context) throw new Error('Editor controls require an EditorProvider');
  return context;
}
