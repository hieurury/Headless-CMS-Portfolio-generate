import type { BlockDefinition, FieldSchema, FieldGroup } from './types';
import { layoutDefinitions } from './definitions/layout';
import { navigationDefinitions } from './definitions/navigation';
import { mediaDefinitions } from './definitions/media';
import { contentDefinitions } from './definitions/content';
import { formDefinitions } from './definitions/forms';
import { navBarWrapper } from './definitions/nav-bar-wrapper';
import { columns } from './definitions/columns';
import { rows } from './definitions/rows';
import { flex } from './definitions/flex';
import { container } from './definitions/container';
import { heading } from './definitions/heading';
import { link } from './definitions/link';
import { button } from './definitions/button';
import { icon } from './definitions/icon';
import { image } from './definitions/image';
import { description } from './definitions/description';
import { badge } from './definitions/badge';
import { table } from './definitions/table';

export type { BlockDefinition, FieldSchema, BlockCategory, FieldGroup } from './types';
export { generatedGridSize } from './limits';

export const blockCatalog = {
  'nav-bar-wrapper': navBarWrapper,
  columns,
  rows,
  flex,
  container,
  heading,
  link,
  button,
  icon,
  image,
  description,
  badge,
  table,
  ...layoutDefinitions,
  ...navigationDefinitions,
  ...mediaDefinitions,
  ...contentDefinitions,
  ...formDefinitions,
} satisfies Record<string, BlockDefinition>;

export type BlockType = keyof typeof blockCatalog;

export const blockTypes = Object.keys(blockCatalog) as BlockType[];

// Individual fields can specify a group. Common controls share the same defaults across blocks.
export function fieldGroup(type: string, key: string, field?: FieldSchema): FieldGroup {
  if (field?.group) return field.group;
  if (field?.type === 'color') return 'colors';
  if (field?.type === 'spacing' || ['gap', 'spacing'].includes(key)) return 'spacing';
  if (field?.type === 'array' || field?.bindable) return 'content';
  if (key === 'size') return ['heading', 'description', 'link'].includes(type) ? 'type' : 'size';
  if (
    ['rows', 'columns', 'direction', 'wrap', 'justify', 'align', 'alignX', 'alignY', 'sticky'].includes(key)
  )
    return 'layout';
  if (['maxWidth', 'fullWidth', 'aspectRatio', 'objectFit'].includes(key)) return 'size';
  if (['level', 'textAlign', 'letterSpacing', 'gradient', 'fontSize', 'lineHeight'].includes(key))
    return 'type';
  if (['icon', 'iconPosition', 'showIcon', 'external', 'tableData', 'name'].includes(key)) return 'content';
  if (field?.responsive || ['style', 'variant', 'shape', 'borderRadius', 'filter'].includes(key))
    return 'style';
  return 'other';
}
