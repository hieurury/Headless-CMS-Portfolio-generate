import type { BlockDefinition } from '../types';

export const icon = {
  category: 'media',
  keywords: ['symbol'],
  childRule: 'none',
  generate: true,
  displayName: 'Icon',
  description:
    'A Lucide icon with optional background shape and accent color. Atomic — use inside cards, feature rows, or headings.',
  defaultProps: {
    name: 'Sparkles',
    size: 'md',
    shape: 'rounded',
    alignX: 'left',
    alignY: 'middle',
    margin: '',
    padding: '',
    color: '',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { responsive: true, type: 'color', label: 'Text Color' },
    backgroundColor: { responsive: true, type: 'color', label: 'Background Color' },
    name: { type: 'icon', label: 'Icon Name (Lucide)' },
    size: { responsive: true, type: 'select', label: 'Size', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] },
    shape: {
      responsive: true,
      type: 'select',
      label: 'Background Shape',
      options: ['none', 'square', 'rounded'],
    },
    color: { responsive: true, type: 'color', label: 'Custom Icon Color' },
    alignX: {
      responsive: true,
      type: 'select',
      label: 'Horizontal (X)',
      options: ['left', 'center', 'right'],
    },
    alignY: { responsive: true, type: 'select', label: 'Vertical (Y)', options: ['top', 'middle', 'bottom'] },
    margin: {
      responsive: true,
      type: 'spacing',
      label: 'Margin',
      placeholder: '0',
      description: 'CSS shorthand — e.g. 8px 16px',
    },
    padding: {
      responsive: true,
      type: 'spacing',
      label: 'Padding',
      placeholder: '0',
      description: 'CSS shorthand — e.g. 8px 16px',
    },
  },
} satisfies BlockDefinition;
