import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const badge = {
  childRule: childRules['badge'],
  generate: true,
  displayName: 'Badge',
  description:
    'A small tag or badge used to highlight status, tags, or features',
  defaultProps: {
    text: 'New Feature',
    variant: 'subtle',
    size: 'sm',
    shape: 'rounded',
    alignX: 'left',
    alignY: 'middle',
    margin: '',
    padding: '',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    text: { type: 'string', label: 'Badge Text', placeholder: 'New Feature' },
    variant: {
      type: 'select',
      label: 'Style Variant',
      options: ['solid', 'outline', 'subtle'],
    },
    size: { type: 'select', label: 'Size', options: ['sm', 'md', 'lg'] },
    shape: { type: 'select', label: 'Shape', options: ['rounded', 'square'] },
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
