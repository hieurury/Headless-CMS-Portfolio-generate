import type { LayoutSection } from '../../core/types/layout.types';
import { componentRegistry } from '../../core/registry/ComponentRegistry';

export function buildSection(type: string): LayoutSection {
  const entry = componentRegistry.getEntry(type);
  if (!entry) throw new Error('Unknown block type: ' + type);
  return {
    id: `section-${type}-${crypto.randomUUID()}`,
    type,
    name: '',
    props: componentRegistry.getDefaultProps(type),
    children: entry.defaultChildren ? entry.defaultChildren() : [],
  };
}
