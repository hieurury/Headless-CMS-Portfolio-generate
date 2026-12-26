import type { BlockDefinition } from '../types';

export const image = {
  category: 'media',
  keywords: ['photo', 'picture'],
  childRule: 'none',
  generate: true,
  displayName: 'Image',
  description: 'An image block with customizable aspect ratio, fit, and rounded corners',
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
    textColor: { responsive: true, type: 'color', label: 'Text Color' },
    backgroundColor: { responsive: true, type: 'color', label: 'Background Color' },
    url: { bindable: true, type: 'image', label: 'Image URL', placeholder: 'https://...' },
    alt: { bindable: true, type: 'string', label: 'Alt Text', placeholder: 'Description of the image' },
    aspectRatio: {
      responsive: true,
      type: 'select',
      label: 'Aspect Ratio',
      options: ['auto', '16/9', '4/3', '1/1', '3/4'],
    },
    objectFit: {
      responsive: true,
      type: 'select',
      label: 'Object Fit',
      options: ['cover', 'contain', 'fill'],
    },
    filter: {
      responsive: true,
      type: 'select',
      label: 'Image Filter',
      options: ['none', 'grayscale', 'sepia', 'blur'],
    },
    borderRadius: {
      responsive: true,
      type: 'select',
      label: 'Border Radius',
      options: ['none', 'sm', 'md', 'lg', 'full'],
    },
    alignX: {
      responsive: true,
      type: 'select',
      label: 'Horizontal (X)',
      options: ['left', 'center', 'right'],
    },
    alignY: { responsive: true, type: 'select', label: 'Vertical (Y)', options: ['top', 'middle', 'bottom'] },
  },
} satisfies BlockDefinition;
