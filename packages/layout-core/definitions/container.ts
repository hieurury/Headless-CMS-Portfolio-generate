import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const container = {
  childRule: childRules['container'],
  generationRule: 'single',
  generate: true,
  displayName: 'Container',
  description:
    'Full-size position wrapper — places one block at any of 9 positions within the cell using separate X/Y controls',
  defaultProps: {
    style: 'none',
    padding: '',
    margin: '',
    borderRadius: 'none',
    maxWidth: 'none',
    alignX: 'center',
    alignY: 'middle',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    maxWidth: {
      type: 'select',
      label: 'Content Max Width',
      description:
        'Constrains the maximum horizontal width of child content inside the container',
      options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', 'full'],
    },
    alignX: {
      type: 'select',
      label: 'Horizontal (X)',
      description: 'Horizontal position of the child inside the container',
      options: ['left', 'center', 'right'],
    },
    alignY: {
      type: 'select',
      label: 'Vertical (Y)',
      description: 'Vertical position of the child inside the container',
      options: ['top', 'middle', 'bottom'],
    },
    style: {
      type: 'select',
      label: 'Box Style',
      options: [
        'none',
        'card',
        'glass',
        'glass-subtle',
        'glass-strong',
        'outlined',
        'outlined-subtle',
        'filled',
      ],
    },
    borderRadius: {
      type: 'select',
      label: 'Border Radius',
      options: ['none', 'sm', 'md', 'lg', 'full'],
    },
    margin: {
      type: 'spacing',
      label: 'Margin',
      placeholder: '0',
      description:
        'CSS shorthand — e.g. 8px 16px (T/B · L/R) or 4px 8px 12px 0',
    },
    padding: {
      type: 'spacing',
      label: 'Padding',
      placeholder: '0',
      description:
        'CSS shorthand — e.g. 8px 16px (T/B · L/R) or 4px 8px 12px 0',
    },
  },
} satisfies BlockDefinition;
