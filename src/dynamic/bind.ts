import { BadRequestException } from '@nestjs/common';
import type { LayoutSection } from '../pages/schemas/page.schema';
import type { DynamicSource, Item } from './values';

export class BindingError extends BadRequestException {}

function permittedUrl(value: string, link: boolean) {
  if (value.includes('\\') || value !== value.trim()) return false;
  for (const char of value) if (char.charCodeAt(0) < 32) return false;
  if (/^\/(?!\/)/.test(value) || (link && value.startsWith('#'))) return true;
  try {
    const parsed = new URL(value);
    return (
      ['http:', 'https:'].includes(parsed.protocol) || (link && ['mailto:', 'tel:'].includes(parsed.protocol))
    );
  } catch {
    return false;
  }
}

export function requireFields(node: LayoutSection, source: DynamicSource) {
  for (const [prop, id] of Object.entries(node.bindings ?? {})) {
    if (id === '$detail') continue;
    const field = source.fields.get(id);
    if (!field || (['url', 'href'].includes(prop) && field.type !== 'text'))
      throw new BindingError('Binding field unavailable or incompatible');
  }
  for (const child of node.children ?? []) if (child) requireFields(child, source);
}

// Never send the bound template prop for a missing, unsafe or revoked value.
export function bindItem(node: LayoutSection, item: Item, repeat: boolean, href?: string): LayoutSection {
  const { bindings, ...copy } = node;
  delete copy.query;
  if (repeat) {
    copy.styleId = node.id;
    copy.id = node.id + '--' + item.id;
    if (copy.name) copy.name = copy.name + '--' + item.id;
  }
  if (bindings) {
    copy.props = { ...node.props };
    for (const [prop, id] of Object.entries(bindings)) {
      const value = id === '$detail' ? href : item.values.get(id);
      let text = value === undefined ? '' : String(value);
      if ((prop === 'url' || prop === 'href') && !permittedUrl(text, prop === 'href')) text = '';
      copy.props[prop] = text;
      if (id === '$detail') copy.props.external = false;
    }
  }
  if (repeat && node.type === 'label' && typeof copy.props.target === 'string' && copy.props.target) {
    copy.props = { ...copy.props, target: copy.props.target + '--' + item.id };
  }
  if (node.children)
    copy.children = node.children.map((child) => child && bindItem(child, item, repeat, href));
  return copy;
}
