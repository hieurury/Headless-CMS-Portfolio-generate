import { blockCatalog, type BlockType, type BlockDefinition } from './catalog';
import type { LayoutSection, PageLayout } from './layout';

export const AVAILABLE_FONTS = [
  'Inter',
  'Roboto',
  'Poppins',
  'Lato',
  'Outfit',
  'Nunito',
  'Raleway',
  'Open Sans',
  'Source Sans Pro',
  'DM Sans',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'EB Garamond',
  'Source Code Pro',
] as const;
export interface ProjectTheme {
  primary?: string;
  secondary?: string;
  background?: string;
  text?: string;
  font?: string;
  headingFont?: string;
  bodySize?: number;
  radius?: number;
}
export interface Master {
  id: string;
  name: string;
  root: LayoutSection;
  archived?: boolean;
}
export interface ProjectDesign {
  components: Master[];
  headerId?: string;
  footerId?: string;
  theme: ProjectTheme;
}
export interface DesignState {
  revision: number;
  draft?: ProjectDesign;
  published?: ProjectDesign;
}
export const instanceType = 'global-component';
export type TextOverride = { nodeId: string; field: string; value: string };

export function textFields(root: LayoutSection) {
  const slots: { nodeId: string; field: string; label: string; value: string }[] = [];
  function visit(node: LayoutSection) {
    const def: BlockDefinition | undefined = Object.hasOwn(blockCatalog, node.type)
      ? blockCatalog[node.type as BlockType]
      : undefined;
    for (const [field, schema] of Object.entries(def?.schema ?? {})) {
      if (schema.bindable && ['string', 'textarea'].includes(schema.type) && field !== 'url') {
        slots.push({
          nodeId: node.id,
          field,
          label: (node.name || def!.displayName) + ' · ' + schema.label,
          value: String(node.props[field] ?? ''),
        });
      }
    }
    node.children?.forEach((child) => {
      if (child) visit(child);
    });
  }
  visit(root);
  return slots;
}

export function instance(id: string, componentId: string, name = ''): LayoutSection {
  return { id, name, type: instanceType, props: { componentId }, children: [] };
}

export class DesignError extends Error {}

// IDs, internal anchors and form targets belong to an occurrence, never to the master.
export function instantiate(master: Master, ref: LayoutSection): LayoutSection {
  const targets = new Map<string, string>();
  const { root } = master;
  const overrides = Array.isArray(ref.props.overrides) ? (ref.props.overrides as TextOverride[]) : undefined;
  function index(node: LayoutSection) {
    const id = node === root ? ref.id : ref.id + '--' + node.id;
    const name = node === root ? ref.name : node.name && ref.id + '--' + node.name;
    targets.set(node.id, name || id);
    if (node.name) targets.set(node.name, name || id);
    node.children?.forEach((child) => {
      if (child) index(child);
    });
  }
  index(root);
  function anchor(value: unknown) {
    if (typeof value !== 'string' || !value.startsWith('#')) return value;
    const target = targets.get(value.slice(1));
    return target ? '#' + target : value;
  }
  const fields = overrides?.length ? textFields(root) : [];
  function clone(node: LayoutSection): LayoutSection {
    const props = { ...node.props };
    for (const slot of fields) {
      if (slot.nodeId !== node.id) continue;
      const override = overrides?.find((o) => o.nodeId === node.id && o.field === slot.field);
      if (override) props[slot.field] = override.value;
    }
    if ('href' in props) props.href = anchor(props.href);
    if (Array.isArray(props.links))
      props.links = props.links.map((link) =>
        link && typeof link.href === 'string' ? { ...link, href: anchor(link.href) } : link,
      );
    if (node.type === 'label' && typeof props.target === 'string' && targets.has(props.target))
      props.target = targets.get(props.target);
    const top = node === root;
    return {
      ...node,
      props,
      id: top ? ref.id : ref.id + '--' + node.id,
      name: top ? ref.name : node.name && ref.id + '--' + node.name,
      children: node.children?.map((child) => child && clone(child)),
    };
  }
  const result = clone(root);
  // Instance-level box overrides compose with breakpoint styles inherited from the master.
  if (ref.responsive) {
    result.responsive = { ...root.responsive };
    for (const mode of ['desktop', 'tablet', 'mobile'] as const) {
      if (ref.responsive[mode])
        result.responsive[mode] = { ...root.responsive?.[mode], ...ref.responsive[mode] };
    }
  }
  return result;
}

export function containsInstance(nodes: LayoutSection[], id: string): boolean {
  return nodes.some(
    (n) =>
      n &&
      ((n.type === instanceType && n.props?.componentId === id) ||
        (n.children && containsInstance(n.children, id))),
  );
}

export function designLayout(layout: PageLayout, design?: ProjectDesign): PageLayout {
  const masters = new Map(design?.components.map((c) => [c.id, c]));
  let expanded = 0;
  let changed = false;
  const sizes = new Map<string, { nodes: number; length: number }>();
  let sharedLength = 0;
  function count(node: LayoutSection): number {
    return 1 + (node.children?.reduce((sum, n) => sum + (n ? count(n) : 0), 0) ?? 0);
  }
  function resolve(node: LayoutSection): LayoutSection {
    if (!node) return node;
    if (node.type === instanceType) {
      const master = masters.get(node.props?.componentId as string);
      if (!master) throw new DesignError('Shared component is unavailable in this project version');
      const size = sizes.get(master.id) ?? {
        nodes: count(master.root),
        length: JSON.stringify(master.root).length,
      };
      sizes.set(master.id, size);
      expanded += size.nodes;
      sharedLength += size.length;
      if (sharedLength > 4_000_000) throw new DesignError('Shared content exceeds the page size limit');
      if (expanded > 5000) throw new DesignError('Too many shared elements');
      changed = true;
      return instantiate(master, node);
    }
    return node.children?.length ? { ...node, children: node.children.map(resolve) } : node;
  }
  const sections = layout.sections.map(resolve);
  if (!layout.hideHeader && design?.headerId && !containsInstance(layout.sections, design.headerId))
    sections.unshift(resolve(instance('cms-global-header', design.headerId)));
  if (!layout.hideFooter && design?.footerId && !containsInstance(layout.sections, design.footerId))
    sections.push(resolve(instance('cms-global-footer', design.footerId)));
  return changed ? { ...layout, sections } : layout;
}
