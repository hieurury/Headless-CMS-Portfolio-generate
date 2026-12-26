import type { BlockQuery, LayoutSection, PageLayout } from '../../core/types/layout.types';

export type SourceField = { id: string; key: string; label: string; type: 'text' | 'number' | 'boolean' };
export type DynamicSource = {
  collectionId: string;
  name: string;
  kind: 'custom' | 'blog';
  fields: SourceField[];
  entries: { id: string; label: string }[];
};
export type Assignment = { nodeId: string; prop: string; fieldId: string };
export type Suggestion = { nodeId: string; prop: string; key: string; label: string; value: string };
import { bindableProps as bindable } from '@cms/layout-core/query';
export function propertiesFor(type: string): readonly string[] {
  return Object.hasOwn(bindable, type) ? bindable[type] : [];
}

export function nodesOf(sections: LayoutSection[]) {
  const nodes: { node: LayoutSection; owner?: LayoutSection; depth: number }[] = [];
  function walk(list: LayoutSection[], owner?: LayoutSection, depth = 0) {
    for (const node of list) {
      if (!node) continue;
      nodes.push({ node, owner, depth });
      if (node.children) walk(node.children, node.query ? node : owner, depth + 1);
    }
  }
  walk(sections);
  return nodes;
}

export function assignmentsOf(root: LayoutSection) {
  return nodesOf([root]).flatMap(({ node }) =>
    Object.entries(node.bindings ?? {}).map(([prop, fieldId]) => ({ nodeId: node.id, prop, fieldId })),
  );
}

export function suggestFields(root: LayoutSection): Suggestion[] {
  const counts = new Map<string, number>();
  return nodesOf([root]).flatMap(({ node }) =>
    propertiesFor(node.type).flatMap((prop) => {
      const value = node.props[prop];
      if (typeof value !== 'string' || !value.trim() || value === '#') return [];
      const base = node.type + '_' + prop;
      const i = (counts.get(base) ?? 0) + 1;
      counts.set(base, i);
      const suffix = i === 1 ? '' : '_' + i;
      return [
        {
          nodeId: node.id,
          prop,
          key: base + suffix,
          label: (node.name || node.type) + ' ' + prop + suffix,
          value,
        },
      ];
    }),
  );
}

// Original props, IDs and empty slots remain intact when replacing or detaching a source.
export function configure(
  root: LayoutSection,
  query: BlockQuery | undefined,
  assignments: Assignment[],
): LayoutSection {
  function apply(node: LayoutSection): LayoutSection {
    const next = { ...node };
    delete next.query;
    delete next.bindings;
    if (query) {
      const pairs = assignments
        .filter((a) => a.nodeId === node.id && a.fieldId)
        .map((a) => [a.prop, a.fieldId]);
      if (pairs.length) next.bindings = Object.fromEntries(pairs);
      if (node === root) next.query = query;
    }
    if (node.children) next.children = node.children.map((child) => child && apply(child));
    return next;
  }
  if (nodesOf([root]).some(({ node }) => node !== root && node.query)) throw new Error('Nested query');
  return apply(root);
}

export function validTree(layout: PageLayout) {
  const slots = new Set<string>();
  let queries = 0,
    details = 0;
  for (const { node, owner } of nodesOf(layout.sections)) {
    if (node.type === 'list-control') {
      const key = JSON.stringify([node.props.listId, node.props.slot]);
      if (owner || node.query || node.children?.length || slots.has(key)) return false;
      slots.add(key);
    }
    if (node.query) {
      if (owner || ++queries > 20) return false;
      if (node.query.mode === 'detail' && ++details > 1) return false;
    } else if (node.bindings && !owner) return false;
  }
  return true;
}

export function filterValue(field: SourceField, raw: string): string | number | boolean | undefined {
  if (field.type === 'number') return raw.trim() && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
  if (field.type === 'boolean') return raw === 'true' ? true : raw === 'false' ? false : undefined;
  return raw;
}
