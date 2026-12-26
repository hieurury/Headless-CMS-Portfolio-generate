import type { BlockDefinition } from '../types';

export const description = {
  category: 'content',
  keywords: ['paragraph', 'text'],
  childRule: 'none',
  generate: true,
  displayName: 'Description',
  description: 'A block of text suitable for paragraphs, descriptions, or body copy',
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
    textColor: { responsive: true, type: 'color', label: 'Text Color' },
    backgroundColor: { responsive: true, type: 'color', label: 'Background Color' },
    text: {
      bindable: true,
      type: 'textarea',
      label: 'Text Content',
      placeholder: 'Write your description...',
    },
    size: { responsive: true, type: 'select', label: 'Text Size', options: ['xs', 'sm', 'base', 'lg', 'xl'] },
    textAlign: {
      responsive: true,
      type: 'select',
      label: 'Text Align',
      options: ['left', 'center', 'right'],
    },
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
