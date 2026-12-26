import type { BlockDefinition } from '../types';

export const flex = {
  category: 'layout',
  keywords: ['flexbox', 'wrap'],
  childRule: 'any',
  generate: true,
  displayName: 'Flex',
  description:
    'Flexible container — children auto-size to content. Perfect for button groups, icon rows, tags, and any layout where items should not be forced into equal-width cells.',
  defaultProps: {
    direction: 'row',
    gap: 'md',
    justify: 'start',
    align: 'center',
    wrap: 'wrap',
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
    direction: {
      responsive: true,
      type: 'select',
      label: 'Direction',
      options: ['row', 'column', 'row-reverse', 'column-reverse'],
    },
    gap: {
      responsive: true,
      type: 'select',
      label: 'Gap',
      options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
    },
    justify: {
      responsive: true,
      type: 'select',
      label: 'Justify (main axis)',
      options: ['start', 'center', 'end', 'between', 'around', 'evenly'],
    },
    align: {
      responsive: true,
      type: 'select',
      label: 'Align (cross axis)',
      options: ['start', 'center', 'end', 'stretch', 'baseline'],
    },
    wrap: { responsive: true, type: 'select', label: 'Wrap', options: ['nowrap', 'wrap', 'wrap-reverse'] },
  },
} satisfies BlockDefinition;
