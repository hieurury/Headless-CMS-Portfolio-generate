import type { LayoutSection, PageLayout } from '../../core/types/layout.types';
import {
  findParent,
  findSectionById,
  isDescendant,
  removeSection,
  replaceSection,
  addChildToSection,
} from '../../core/utils/layoutUtils.ts';
import { makeEmptySlot } from '../../core/renderer/dropTargets.ts';
import { childRuleFor, editorGridSize } from '@cms/layout-core/rules';

const grid = (type: string) => type === 'rows' || type === 'columns';
const empty = (node?: LayoutSection) => !node || node.type === '_empty' || node.type === '_colpad';
const spanKey = (type: string) => (type === 'rows' ? 'rowSpans' : 'colSpans');

function replace(layout: PageLayout, node: LayoutSection) {
  return { ...layout, sections: replaceSection(layout.sections, node.id, node) };
}

export function changeProps(layout: PageLayout, id: string, props: Record<string, unknown>) {
  const node = findSectionById(layout.sections, id);
  if (!node || Object.keys(props).every((k) => Object.is(node.props[k], props[k]))) return layout;
  const next = { ...node, props: { ...node.props, ...props } };
  if (grid(node.type) && Object.hasOwn(props, node.type)) {
    const count = Number(props[node.type]);
    if (!Number.isInteger(count) || count < editorGridSize.min || count > editorGridSize.max) return layout;
    const children = node.children ?? [];
    if (children.slice(count).some((child) => !empty(child))) return layout;
    const key = spanKey(node.type);
    const spans = node.props[key] as number[] | undefined;
    next.props[key] = Array.from({ length: count }, (_, i) => spans?.[i] ?? 1);
    next.children = Array.from({ length: count }, (_, i) => children[i] ?? makeEmptySlot());
  }
  return replace(layout, next);
}

export function deleteBlock(layout: PageLayout, id: string): PageLayout {
  const info = findParent(layout.sections, id);
  if (!info) return layout;
  const { parent, index } = info;
  if (!parent) return { ...layout, sections: removeSection(layout.sections, id)[0] };
  const children = [...parent.children!];
  if (children.length === 1 && empty(children[index])) return deleteBlock(layout, parent.id);
  if (grid(parent.type) && empty(children[index])) {
    const key = spanKey(parent.type);
    const spans = [...((parent.props[key] as number[] | undefined) ?? Array(children.length).fill(1))];
    spans.splice(index, 1);
    children.splice(index, 1);
    return replace(layout, {
      ...parent,
      children,
      props: { ...parent.props, [key]: spans, [parent.type]: String(children.length) },
    });
  }
  if (grid(parent.type) || children.length === 1) children[index] = makeEmptySlot();
  else children.splice(index, 1);
  return replace(layout, { ...parent, children });
}

// Validate both ends before detaching. A stale drop must never discard a subtree.
export function moveBlock(
  layout: PageLayout,
  id: string,
  targetId: string | null,
  index?: number,
): PageLayout {
  const tree = layout.sections;
  const node = findSectionById(tree, id);
  if (!node || empty(node)) return layout;
  return placeBlock(layout, node, targetId, index, true);
}

export function insertBlock(
  layout: PageLayout,
  node: LayoutSection,
  targetId: string | null,
  index?: number,
): PageLayout {
  if (findSectionById(layout.sections, node.id)) return layout;
  return placeBlock(layout, node, targetId, index, false);
}

function placeBlock(
  layout: PageLayout,
  node: LayoutSection,
  targetId: string | null,
  index: number | undefined,
  moving: boolean,
): PageLayout {
  const { id } = node;
  const tree = layout.sections;
  if (targetId === id) return layout;
  let target = targetId === null ? null : findSectionById(tree, targetId);
  if (targetId !== null && (!target || isDescendant(tree, id, targetId))) return layout;
  if (target?.type === '_empty') {
    const info = findParent(tree, target.id);
    if (!info?.parent) return layout;
    target = info.parent;
    index = info.index;
  }
  if (target) {
    const rule = childRuleFor(target.type);
    if (!rule || rule === 'none') return layout;
    const cells = target.children ?? [];
    if (rule === 'single') {
      if (cells.some((child) => !empty(child))) return layout;
      index = 0;
    }
    if (grid(target.type)) {
      if (index === undefined) {
        const count = Number(target.props[target.type]);
        index = Array.from({ length: count }, (_, i) => cells[i]).findIndex((child) => empty(child));
        if (index < 0 && !moving) {
          const grown = editGrid(layout, target.id, 'grow');
          return grown === layout ? layout : insertBlock(grown, node, target.id, count);
        }
      }
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= Number(target.props[target.type]) ||
        !empty(cells[index])
      )
        return layout;
    }
  }
  const source = findParent(tree, id)?.parent;
  const rest = !moving
    ? tree
    : source && (grid(source.type) || source.children?.length === 1)
      ? replaceSection(tree, id, makeEmptySlot())
      : removeSection(tree, id)[0];
  if (!target) {
    const sections = [...rest];
    sections.splice(index ?? sections.length, 0, node);
    return { ...layout, sections };
  }
  const destination = findSectionById(rest, target.id)!;
  if (destination.type === 'form' && node.props.name === '' && node.type !== 'form') {
    const names = new Set<unknown>();
    function collect(child: LayoutSection) {
      names.add(child.props.name);
      child.children?.forEach(collect);
    }
    collect(destination);
    const base = node.type.replaceAll('-', '_');
    let name = base;
    for (let i = 2; names.has(name); i++) name = base + '_' + i;
    node = { ...node, props: { ...node.props, name } };
  }
  const children = [...(destination.children ?? [])];
  if (index !== undefined && (grid(target.type) || empty(children[index]))) {
    while (children.length < index) children.push(makeEmptySlot());
    children[index] = node;
  } else if (children.length === 1 && empty(children[0])) children[0] = node;
  else return { ...layout, sections: addChildToSection(rest, target.id, node, index) };
  return replace({ ...layout, sections: rest }, { ...destination, children });
}

export type GridAction = 'grow' | 'shrink' | 'merge' | 'split';
export function editGrid(layout: PageLayout, id: string, action: GridAction, index?: number) {
  const node = findSectionById(layout.sections, id);
  if (!node || !grid(node.type)) return layout;
  const count = Number(node.props[node.type]);
  if (action === 'grow' || action === 'shrink') {
    return changeProps(layout, id, { [node.type]: String(count + (action === 'grow' ? 1 : -1)) });
  }
  if (index === undefined || !Number.isInteger(index) || index < 0 || index >= count) return layout;
  const key = spanKey(node.type);
  const current = node.props[key] as number[] | undefined;
  const spans = Array.from({ length: count }, (_, i) => current?.[i] ?? 1);
  const children = Array.from({ length: count }, (_, i) => node.children?.[i] ?? makeEmptySlot());
  if ((node.children?.length ?? 0) > count || !empty(children[index])) return layout;
  if (action === 'merge') {
    if (index + 1 >= count || !empty(children[index + 1])) return layout;
    spans.splice(index, 2, spans[index] + spans[index + 1]);
    children.splice(index + 1, 1);
  } else {
    const span = spans[index];
    if (span <= 1 || count >= editorGridSize.max) return layout;
    spans.splice(index, 1, Math.ceil(span / 2), Math.floor(span / 2));
    children.splice(index + 1, 0, makeEmptySlot());
  }
  return replace(layout, {
    ...node,
    children,
    props: { ...node.props, [node.type]: String(children.length), [key]: spans },
  });
}

export function reorderBlocks(layout: PageLayout, id: string, from: number, to: number) {
  const node = findSectionById(layout.sections, id);
  if (!node?.children || from === to || !node.children[from] || !node.children[to]) return layout;
  function move<T>(values: T[]) {
    const result = [...values];
    const [value] = result.splice(from, 1);
    result.splice(to, 0, value);
    return result;
  }
  const props = { ...node.props };
  const key = spanKey(node.type);
  if (grid(node.type) && Array.isArray(props[key])) props[key] = move(props[key]);
  return replace(layout, { ...node, props, children: move(node.children) });
}
