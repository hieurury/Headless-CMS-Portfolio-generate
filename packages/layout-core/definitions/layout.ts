import type { BlockDefinition, FieldSchema } from '../types';

const layout = { category: 'layout', generate: true } as const;
const space = ['4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px', '96px', '128px'];
function choice(label: string, options: string[], group: FieldSchema['group']): FieldSchema {
  return { type: 'select', responsive: true, label, options, group };
}
const padding: FieldSchema = { type: 'spacing', label: 'Padding', responsive: true, group: 'spacing' };
export const layoutDefinitions = {
  section: {
    ...layout,
    displayName: 'Section',
    keywords: ['region', 'area', 'khu vực'],
    description: 'A semantic section with an accessible name and its own background.',
    childRule: 'any',
    defaultProps: { label: '', padding: '24px', backgroundColor: '' },
    schema: {
      label: { type: 'string', label: 'Section name', group: 'content' },
      padding,
      backgroundColor: { type: 'color', label: 'Background Color', responsive: true, group: 'colors' },
    },
  },
  grid: {
    ...layout,
    displayName: 'Grid',
    keywords: ['gallery', 'columns', 'ô lưới'],
    description: 'Flow any number of children into equal columns at each breakpoint.',
    childRule: 'any',
    defaultProps: { tracks: '3', gap: '16px', padding: '' },
    schema: {
      tracks: choice(
        'Columns per row',
        Array.from({ length: 12 }, (_, i) => String(i + 1)),
        'layout',
      ),
      gap: choice('Gap', ['0', ...space], 'spacing'),
      padding,
    },
  },
  spacer: {
    ...layout,
    displayName: 'Spacer',
    keywords: ['space', 'gap'],
    description: 'Adjust vertical space between blocks.',
    childRule: 'none',
    defaultProps: { space: '24px' },
    schema: { space: choice('Space', space, 'spacing') },
  },
  divider: {
    ...layout,
    displayName: 'Divider',
    keywords: ['rule', 'line', 'hr'],
    description: 'A horizontal separator with an adjustable stroke.',
    childRule: 'none',
    defaultProps: { thickness: '1px', stroke: 'solid', color: '' },
    schema: {
      thickness: choice('Thickness', ['1px', '2px', '3px', '4px', '6px', '8px'], 'size'),
      stroke: choice('Line style', ['solid', 'dashed', 'dotted', 'double'], 'style'),
      color: { type: 'color', label: 'Color', responsive: true, group: 'colors' },
    },
  },
} satisfies Record<string, BlockDefinition>;
