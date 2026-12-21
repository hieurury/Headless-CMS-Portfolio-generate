import type { LayoutSection } from '../types/layout.types';

/**
 * Recursively search all nested sections to find one by id.
 * Skips null/undefined entries (can appear in Columns sparse children).
 */
export function findSectionById(
  sections: LayoutSection[],
  id: string,
): LayoutSection | null {
  for (const s of sections) {
    if (!s) continue;                         // guard against null gaps
    if (s.id === id || (s.name && s.name === id)) return s;
    if (s.children?.length) {
      const found = findSectionById(s.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Find the parent of a section (null = top-level).
 * Returns { parent, index } where parent.children[index] === target section.
 */
export function findParent(
  sections: LayoutSection[],
  id: string,
  _parent: LayoutSection | null = null,
): { parent: LayoutSection | null; index: number } | null {
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (!s) continue;                         // guard against null gaps
    if (s.id === id) return { parent: _parent, index: i };
    if (s.children?.length) {
      const found = findParent(s.children, id, s);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Check if a section (childId) is a descendant of another section (parentId).
 */
export function isDescendant(
  sections: LayoutSection[],
  parentId: string,
  childId: string,
): boolean {
  let currentId = childId;
  while (true) {
    const parentInfo = findParent(sections, currentId);
    if (!parentInfo || !parentInfo.parent) return false;
    if (parentInfo.parent.id === parentId) return true;
    currentId = parentInfo.parent.id;
  }
}

/**
 * Immutably remove a section by id (from any nesting level).
 * Returns [newSections, removedSection].
 */
export function removeSection(
  sections: LayoutSection[],
  id: string,
): [LayoutSection[], LayoutSection | null] {
  let removed: LayoutSection | null = null;

  const recurse = (list: LayoutSection[], isColumnsChildren = false): LayoutSection[] => {
    const filtered: LayoutSection[] = [];
    for (const s of list) {
      if (!s) { 
        if (isColumnsChildren) filtered.push(s); 
        continue; 
      }
      if (s.id === id) {
        removed = s;
        if (isColumnsChildren) filtered.push(null as unknown as LayoutSection);
      } else if (s.children?.length) {
        filtered.push({ ...s, children: recurse(s.children, s.type === 'columns') });
      } else {
        filtered.push(s);
      }
    }
    return filtered;
  };

  return [recurse(sections, false), removed];
}

/**
 * Immutably add a section as a child of the given parent (by parentId).
 * If atIndex is provided, inserts at that position; otherwise appends.
 */
export function addChildToSection(
  sections: LayoutSection[],
  parentId: string,
  child: LayoutSection,
  atIndex?: number,
): LayoutSection[] {
  return sections.map((s) => {
    if (!s) return s;                         // guard against null gaps
    if (s.id === parentId) {
      const children = [...(s.children ?? [])];
      if (atIndex !== undefined) {
        children.splice(atIndex, 0, child);
      } else {
        children.push(child);
      }
      return { ...s, children };
    }
    if (s.children?.length) {
      return { ...s, children: addChildToSection(s.children, parentId, child, atIndex) };
    }
    return s;
  });
}

/**
 * Immutably update props of a section by id (at any nesting level).
 */
export function updateSectionProps(
  sections: LayoutSection[],
  id: string,
  newProps: Record<string, unknown>,
): LayoutSection[] {
  return sections.map((s) => {
    if (!s) return s;                         // guard against null gaps
    if (s.id === id || (s.name && s.name === id)) return { ...s, props: { ...s.props, ...newProps } };
    if (s.children?.length) {
      return { ...s, children: updateSectionProps(s.children, id, newProps) };
    }
    return s;
  });
}

/**
 * Immutably update the name of a section by id (at any nesting level).
 */
export function updateSectionName(
  sections: LayoutSection[],
  id: string,
  name: string,
): LayoutSection[] {
  return sections.map((s) => {
    if (!s) return s;                         // guard against null gaps
    if (s.id === id) return { ...s, name };
    if (s.children?.length) {
      return { ...s, children: updateSectionName(s.children, id, name) };
    }
    return s;
  });
}

/**
 * Immutably replace a section (by id) with a new section at the same position.
 * Used to replace an _empty placeholder with a real block.
 */
export function replaceSection(
  sections: LayoutSection[],
  targetId: string,
  replacement: LayoutSection,
): LayoutSection[] {
  return sections.map((s) => {
    if (!s) return s;                         // guard against null gaps
    if (s.id === targetId) return replacement;
    if (s.children?.length) {
      return { ...s, children: replaceSection(s.children, targetId, replacement) };
    }
    return s;
  });
}

/**
 * Deep-clone a section (and all its descendants) assigning fresh UUIDs
 * to every node so no IDs collide with the originals.
 * Used by the copy-paste feature in the editor.
 */
export function cloneSection(section: LayoutSection): LayoutSection {
  const newId = crypto.randomUUID();
  const clonedChildren = section.children?.map((child) =>
    child ? cloneSection(child) : (null as unknown as LayoutSection),
  );
  return {
    ...section,
    id: newId,
    props: section.props ? JSON.parse(JSON.stringify(section.props)) : {},
    ...(clonedChildren !== undefined ? { children: clonedChildren } : {}),
  };
}

/**
 * Immutably insert `newSection` immediately after the section with `targetId`
 * at any nesting level (top-level or inside a container's children).
 * Stale targets leave the tree unchanged.
 */
export function insertSectionAfter(
  sections: LayoutSection[],
  targetId: string,
  newSection: LayoutSection,
): LayoutSection[] {
  // Check top-level first
  const topIdx = sections.findIndex((s) => s && s.id === targetId);
  if (topIdx !== -1) {
    const result = [...sections];
    result.splice(topIdx + 1, 0, newSection);
    return result;
  }

  // Recurse into children
  const recurse = (list: LayoutSection[]): { found: boolean; list: LayoutSection[] } => {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s) continue;
      if (s.id === targetId) {
        const newList = [...list];
        newList.splice(i + 1, 0, newSection);
        return { found: true, list: newList };
      }
      if (s.children?.length) {
        const res = recurse(s.children);
        if (res.found) {
          const newList = [...list];
          newList[i] = { ...s, children: res.list };
          return { found: true, list: newList };
        }
      }
    }
    return { found: false, list };
  };

  const result = recurse(sections);
  return result.list;
}

