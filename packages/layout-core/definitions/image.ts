import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const image = {
  childRule: childRules['image'],
  generate: true,
  displayName: 'Image',
  description:
    'An image block with customizable aspect ratio, fit, and rounded corners',
  defaultProps: {
    url: '',
    alt: 'Image',
    aspectRatio: 'auto',
    objectFit: 'cover',
    filter: 'none',
    borderRadius: 'md',
    alignX: 'center',
    alignY: 'middle',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    url: { type: 'image', label: 'Image URL', placeholder: 'https://...' },
    alt: {
      type: 'string',
      label: 'Alt Text',
      placeholder: 'Description of the image',
    },
    aspectRatio: {
      type: 'select',
      label: 'Aspect Ratio',
      options: ['auto', '16/9', '4/3', '1/1', '3/4'],
    },
    objectFit: {
      type: 'select',
      label: 'Object Fit',
      options: ['cover', 'contain', 'fill'],
    },
    filter: {
      type: 'select',
      label: 'Image Filter',
      options: ['none', 'grayscale', 'sepia', 'blur'],
    },
    borderRadius: {
      type: 'select',
      label: 'Border Radius',
      options: ['none', 'sm', 'md', 'lg', 'full'],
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
  },
} satisfies BlockDefinition;
