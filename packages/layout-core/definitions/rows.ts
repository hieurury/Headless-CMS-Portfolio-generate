import { childRules, editorGridSize } from '../rules';
import type { BlockDefinition } from '../types';

export const rows = {
  childRule: childRules['rows'],
  generate: true,
  displayName: 'Rows',
  description: 'Split into N rows',
  defaultProps: {
    rows: '2',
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
    rows: { type: 'number', label: 'Number of Rows', ...editorGridSize },
    gap: {
      type: 'select',
      label: 'Row Gap',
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
