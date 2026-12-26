import { generatedGridSize } from '@cms/layout-core/catalog';
import { BLOCK_DEFS, VALID_BLOCK_TYPES } from './blocks/block-defs';
export interface RawNode {
  id?: string;
  type?: string;
  name?: string;
  props?: Record<string, unknown>;
  children?: unknown[];
}
// ─── Normalizer helpers ───────────────────────────────────────────────────────

function genId(): string {
  return `block-ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function validateProps(type: string, props: Record<string, unknown>) {
  for (const [key, def] of Object.entries(BLOCK_DEFS[type].props)) {
    if (!(key in props)) continue;
    const value = props[key];
    if (
      def.kind === 'boolean'
        ? typeof value !== 'boolean'
        : typeof value !== 'string' && typeof value !== 'number'
    ) {
      throw new Error('Invalid prop ' + key + ' for ' + type);
    }
    if (def.options && !def.options.includes(String(value)))
      throw new Error('Invalid option ' + key + ' for ' + type);
  }
  const normalized = { ...props };
  if (type === 'grid' && props.tracks !== undefined) normalized.tracks = String(props.tracks);
  return normalized;
}

export function normalizeNode(raw: unknown): RawNode {
  const node = raw as RawNode;
  if (!node || typeof node !== 'object' || !node.type || !VALID_BLOCK_TYPES.includes(node.type)) {
    throw new Error('Unrecognized AI block type');
  }

  const def = BLOCK_DEFS[node.type];
  const cleanedProps = validateProps(node.type, node.props ?? {});

  if (node.children != null && !Array.isArray(node.children)) throw new Error('Invalid layout children');
  const children: RawNode[] = Array.isArray(node.children) ? node.children.map(normalizeNode) : [];
  const rule = def.childRule;
  if ((rule === 'none' && children.length > 0) || (rule === 'single' && children.length > 1)) {
    throw new Error('Unexpected child count for ' + node.type);
  }
  if (rule === 'columns' || rule === 'rows') {
    const count = Number(cleanedProps[rule]);
    if (
      !Number.isInteger(count) ||
      count < generatedGridSize.min ||
      count > generatedGridSize.max ||
      count !== children.length
    )
      throw new Error('Invalid layout child count for ' + rule);
    cleanedProps[rule] = String(count);
  }
  // 'any' permits free composition.

  return {
    id: node.id && typeof node.id === 'string' ? node.id : genId(),
    type: node.type,
    name: node.name ?? '',
    props: cleanedProps,
    children,
  };
}
