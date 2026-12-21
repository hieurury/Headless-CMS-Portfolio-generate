import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const flex = {
  childRule: childRules['flex'],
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
    direction: {
      type: 'select',
      label: 'Direction',
      options: ['row', 'column', 'row-reverse', 'column-reverse'],
    },
    gap: {
      type: 'select',
      label: 'Gap',
      options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
    },
    justify: {
      type: 'select',
      label: 'Justify (main axis)',
      options: ['start', 'center', 'end', 'between', 'around', 'evenly'],
    },
    align: {
      type: 'select',
      label: 'Align (cross axis)',
      options: ['start', 'center', 'end', 'stretch', 'baseline'],
    },
    wrap: {
      type: 'select',
      label: 'Wrap',
      options: ['nowrap', 'wrap', 'wrap-reverse'],
    },
  },
} satisfies BlockDefinition;
