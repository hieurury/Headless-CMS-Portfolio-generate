import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const heading = {
  childRule: childRules['heading'],
  generate: true,
  displayName: 'Heading',
  description: 'A title or heading text with size, weight, and color options',
  defaultProps: {
    text: 'Your Heading Here',
    level: 'h2',
    size: 'xl',
    margin: '',
    padding: '',
    textAlign: 'left',
    alignX: 'left',
    alignY: 'middle',
    gradient: false,
    letterSpacing: 'tight',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    text: {
      type: 'string',
      label: 'Heading Text',
      placeholder: 'Your Heading Here',
    },
    level: {
      type: 'select',
      label: 'HTML Level',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    },
    size: {
      type: 'select',
      label: 'Size',
      options: ['sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'],
    },
    textAlign: {
      type: 'select',
      label: 'Text Align',
      options: ['left', 'center', 'right'],
    },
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
    gradient: { type: 'boolean', label: 'Gradient Effect' },
    letterSpacing: {
      type: 'select',
      label: 'Letter Spacing',
      options: ['tighter', 'tight', 'normal', 'wide', 'wider', 'widest'],
    },
    margin: {
      type: 'spacing',
      label: 'Margin',
      placeholder: '0',
      description:
        'CSS shorthand — e.g. 8px 16px (T/B · L/R) or 4px 8px 12px 0 (T · R · B · L)',
    },
    padding: {
      type: 'spacing',
      label: 'Padding',
      placeholder: '0',
      description:
        'CSS shorthand — e.g. 8px 16px (T/B · L/R) or 4px 8px 12px 0 (T · R · B · L)',
    },
  },
} satisfies BlockDefinition;
