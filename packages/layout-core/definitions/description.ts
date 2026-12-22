import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const description = {
  childRule: childRules['description'],
  generate: true,
  displayName: 'Description',
  description:
    'A block of text suitable for paragraphs, descriptions, or body copy',
  defaultProps: {
    text: 'Enter your description here. This block is perfect for paragraphs and longer text.',
    size: 'base',
    textAlign: 'left',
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
    text: {
      type: 'textarea',
      label: 'Text Content',
      placeholder: 'Write your description...',
    },
    size: {
      type: 'select',
      label: 'Text Size',
      options: ['xs', 'sm', 'base', 'lg', 'xl'],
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
