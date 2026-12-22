import { ComponentCategory } from '../schemas/component.schema';
import {
  blockCatalog,
  blockTypes,
  type BlockDefinition,
  type FieldSchema,
} from '@cms/layout-core/catalog';

function jsonField(field: FieldSchema) {
  if (field.type === 'table') return { type: 'object' };
  if (field.type === 'number')
    return {
      type: ['integer', 'string'],
      minimum: field.min,
      maximum: field.max,
      pattern: '^[0-9]+$',
    };
  if (field.type === 'boolean') return { type: 'boolean' };
  return { type: 'string', ...(field.options && { enum: field.options }) };
}

export const BUILT_IN_COMPONENTS = blockTypes.map((type) => {
  const block: BlockDefinition = blockCatalog[type];
  return {
    type,
    name: block.displayName,
    description: block.description,
    category:
      block.childRule !== 'none'
        ? ComponentCategory.LAYOUT
        : type === 'image'
          ? ComponentCategory.MEDIA
          : ComponentCategory.CONTENT,
    version: '3.0.0',
    isBuiltIn: true,
    schema: {
      type: 'object',
      properties: Object.fromEntries(
        Object.entries(block.schema).map(([key, field]) => [
          key,
          jsonField(field),
        ]),
      ),
    },
    defaultProps: block.defaultProps,
  };
});

/** Types that were removed and must be purged from DB on startup */
export const REMOVED_COMPONENT_TYPES = [
  'navbar',
  'text',
  'divider',
  'spacer',
  'card',
  'row',
  'section-wrapper',
  'split',
  '_column',
  'nav-group',
  'logo',
  'stat',
  'feature-card',
  'timeline-item',
];
