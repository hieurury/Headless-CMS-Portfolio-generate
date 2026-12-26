import { editorGridSize } from '../limits';
import type { BlockDefinition } from '../types';

export const columns = {
  category: 'layout',
  keywords: ['horizontal', 'cells'],
  childRule: 'columns',
  generate: true,
  displayName: 'Columns',
  description: 'Split into N side-by-side columns — each column holds one block directly',
  defaultProps: {
    columns: '2',
    gap: 'md',
    alignX: 'stretch',
    alignY: 'stretch',
    margin: '',
    padding: '',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { responsive: true, type: 'color', label: 'Text Color' },
    backgroundColor: { responsive: true, type: 'color', label: 'Background Color' },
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
    columns: { type: 'number', label: 'Number of Columns', ...editorGridSize },
    gap: {
      responsive: true,
      type: 'select',
      label: 'Column Gap',
      options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
    },
    alignX: {
      responsive: true,
      type: 'select',
      label: 'Horizontal Align (X)',
      options: ['start', 'center', 'end', 'stretch'],
    },
    alignY: {
      responsive: true,
      type: 'select',
      label: 'Vertical Align (Y)',
      options: ['start', 'center', 'end', 'stretch'],
    },
  },
} satisfies BlockDefinition;
