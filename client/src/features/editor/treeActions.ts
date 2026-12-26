import type { LayoutSection, PageLayout } from '../../core/types/layout.types';
import {
  cloneSection,
  findParent,
  findSectionById,
  insertSectionAfter,
  isDescendant,
} from '../../core/utils/layoutUtils.ts';
import { insertBlock, moveBlock, reorderBlocks } from './commands.ts';
import { nodesOf, validTree } from '../dynamic/model.ts';
import { childRuleFor } from '@cms/layout-core/rules';

export type Position = 'before' | 'after' | 'inside';
export type BlockAction = 'copy' | 'cut' | 'paste' | 'duplicate' | 'delete';
export function blockPath(tree: LayoutSection[], id: string): LayoutSection[] {
  for (const node of tree) {
    if (!node) continue;
    if (node.id === id) return [node];
    const path = node.children && blockPath(node.children, id);
    if (path?.length) return [node, ...path];
  }
  return [];
}

export function selectionRoots(tree: LayoutSection[], ids: ReadonlySet<string>): LayoutSection[] {
  return tree.flatMap((node) => {
    if (!node || node.type === '_empty' || node.type === '_colpad') return [];
    if (ids.has(node.id)) return [node];
    return node.children ? selectionRoots(node.children, ids) : [];
  });
}

export function moveRelative(layout: PageLayout, id: string, target: string, position: Position) {
  const { sections } = layout;
  const from = findParent(sections, id);
  const to = findParent(sections, target);
  if (!from || !to || id === target || isDescendant(sections, id, target)) return layout;
  if (position === 'inside' || findSectionById(sections, target)?.type === '_empty')
    return moveBlock(layout, id, target);
  let index = to.index + Number(position === 'after');
  if (from.parent === to.parent) {
    if (from.index < index) index--;
    if (from.index === index) return layout;
    if (to.parent) return reorderBlocks(layout, to.parent.id, from.index, index);
    const next = sections.slice();
    next.splice(index, 0, ...next.splice(from.index, 1));
    return { ...layout, sections: next };
  }
  if (to.parent && ['columns', 'rows'].includes(to.parent.type)) return layout;
  return moveBlock(layout, id, to.parent?.id ?? null, index);
}

// Keep multi-paste atomic, including grid growth and validation of dynamic templates.
export function pasteBlocks(
  layout: PageLayout,
  blocks: LayoutSection[],
  target: string | null,
  duplicate: boolean,
) {
  const names = new Set(nodesOf(layout.sections).map(({ node }) => node.name || node.id));
  const copies = blocks.map(cloneSection);
  const originals = nodesOf(blocks);
  const cloned = nodesOf(copies);
  const ids = new Map(cloned.map(({ node }, index) => [originals[index].node.id, node.id]));
  for (const { node } of cloned) {
    if (node.type === 'list-control' && typeof node.props.listId === 'string')
      node.props.listId = ids.get(node.props.listId) ?? node.props.listId;
    if (!node.name) continue;
    const base = node.name;
    let suffix = 2;
    while (names.has(node.name)) node.name = base + '-' + suffix++;
    names.add(node.name);
  }
  let next = layout;
  let anchor = target;
  for (const [i, copy] of copies.entries()) {
    const id: string | null = duplicate ? blocks[i].id : anchor;
    const focus = id ? findSectionById(next.sections, id) : null;
    if (id && !focus) return null;
    const parent = id ? findParent(next.sections, id)?.parent : null;
    const slot = !duplicate && i === 0 && focus?.children?.find((c) => c?.type === '_empty');
    const before = next;
    if (!focus || focus.type === '_empty') next = insertBlock(next, copy, focus?.id ?? null);
    else if (slot) next = insertBlock(next, copy, slot.id);
    else if (parent && ['columns', 'rows'].includes(parent.type)) next = insertBlock(next, copy, parent.id);
    else if (parent && childRuleFor(parent.type) !== 'any') return null;
    else next = { ...next, sections: insertSectionAfter(next.sections, focus.id, copy) };
    if (before === next || !findSectionById(next.sections, copy.id)) return null;
    anchor = copy.id;
  }
  return validTree(next) ? { layout: next, ids: copies.map((node) => node.id) } : null;
}

export function preservesLocks(before: PageLayout, after: PageLayout, locked: ReadonlySet<string>) {
  for (const id of locked) {
    const original = blockPath(before.sections, id);
    if (!original.length) continue;
    const path = blockPath(after.sections, id);
    if (path.length !== original.length || original.some((n, i) => n.id !== path[i].id)) return false;
    if (JSON.stringify(original.at(-1)) !== JSON.stringify(path.at(-1))) return false;
  }
  return true;
}
