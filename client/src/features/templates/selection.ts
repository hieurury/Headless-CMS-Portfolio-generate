import type { LayoutSection, PageLayout } from '../../core/types/layout.types';

// A selected child may inherit bindings from a query outside the selection.
// Clear these values before sending a standalone tree. Intact queries are
// validated and detached on the server, just like they are for full pages.
export function selectedLayout(sections: LayoutSection[]): PageLayout {
  function detach(node: LayoutSection): LayoutSection {
    if (!node || node.query) return node;
    const { bindings, ...copy } = node;
    if (bindings) {
      copy.props = { ...node.props };
      for (const key of Object.keys(bindings)) copy.props[key] = '';
    }
    if (node.children) copy.children = node.children.map(detach);
    return copy;
  }
  return { sections: sections.map(detach) };
}
