import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const icon = {
  childRule: childRules['icon'],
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
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    name: { type: 'icon', label: 'Icon Name (Lucide)' },
    size: {
      type: 'select',
      label: 'Size',
      options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'],
    },
    shape: {
      type: 'select',
      label: 'Background Shape',
      options: ['none', 'square', 'rounded'],
    },
    color: { type: 'color', label: 'Custom Icon Color' },
    alignX: {
      type: 'select',
      label: 'Horizontal (X)',
      options: ['left', 'center', 'right'],
    },
    alignY: {
      type: 'select',
      label: 'Vertical (Y)',
      options: ['top', 'middle', 'bottom'],
    },
    margin: {
      type: 'spacing',
      label: 'Margin',
      placeholder: '0',
      description: 'CSS shorthand — e.g. 8px 16px',
    },
    padding: {
      type: 'spacing',
      label: 'Padding',
      placeholder: '0',
      description: 'CSS shorthand — e.g. 8px 16px',
    },
  },
} satisfies BlockDefinition;
