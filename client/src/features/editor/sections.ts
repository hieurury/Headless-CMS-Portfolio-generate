import type { LayoutSection } from '../../core/types/layout.types';
import { componentRegistry } from '../../core/registry/ComponentRegistry';
/** Build the auto-generated default children for container types */
export function buildDefaultChildren(
  _type: string,
  _props: Record<string, unknown>,
): LayoutSection[] {
  // Columns: no default children — cells are rendered as empty drop zones directly
  // Split: _column slots are still needed (two halves)
  const entry = componentRegistry.getEntry(_type);
  if (entry?.defaultChildren) {
    return entry.defaultChildren();
  }
  return [];
}

/**
 * Immutably patch a specific section's fields (e.g. children) at any depth.
 * Used to trim Columns children when removing a column.
 */
export function patchSection(
  section: LayoutSection,
  targetId: string,
  patch: Partial<LayoutSection>,
): LayoutSection {
  if (!section) return section;
  if (section.id === targetId) return { ...section, ...patch };
  if (!section.children?.length) return section;
  return {
    ...section,
    children: section.children.map((c) => patchSection(c, targetId, patch)),
  };
}
