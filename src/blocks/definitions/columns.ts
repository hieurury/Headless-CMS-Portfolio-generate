import { childRules, editorGridSize } from '../rules';
import type { BlockDefinition } from '../types';

export const columns = {
  childRule: childRules['columns'],
  generate: true,
  displayName: 'Columns',
  description:
    'Split into N side-by-side columns — each column holds one block directly',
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
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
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
    columns: { type: 'number', label: 'Number of Columns', ...editorGridSize },
    gap: {
      type: 'select',
      label: 'Column Gap',
      options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
    },
    alignX: {
      type: 'select',
      label: 'Horizontal Align (X)',
      options: ['start', 'center', 'end', 'stretch'],
    },
    alignY: {
      type: 'select',
      label: 'Vertical Align (Y)',
      options: ['start', 'center', 'end', 'stretch'],
    },
  },
} satisfies BlockDefinition;
