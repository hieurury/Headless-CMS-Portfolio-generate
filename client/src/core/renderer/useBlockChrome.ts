import type { LayoutSection } from '../types/layout.types';
import { componentRegistry } from '../registry/ComponentRegistry';
import { useEditorContext } from '../context/EditorContext';

export function useBlockChrome(section: LayoutSection) {
  const { hoveredId, isLocked, selectedSectionIds } = useEditorContext();
  return {
    'data-block-id': section.id,
    'data-label': section.name || componentRegistry.getEntry(section.type)?.displayName || section.type,
    'data-hovered': hoveredId === section.id || undefined,
    'data-selected': selectedSectionIds.includes(section.id) || undefined,
    'data-locked': isLocked(section.id) || undefined,
  };
}
