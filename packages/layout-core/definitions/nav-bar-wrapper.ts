import type { BlockDefinition } from '../types';

export const navBarWrapper = {
  category: 'navigation',
  keywords: ['navbar', 'header'],
  childRule: 'any',
  generationRule: 'single',
  generate: true,
  displayName: 'Navbar Wrapper',
  description:
    'Sticky navbar container. Drop Columns(2) inside → left: Logo · right: NavGroup with Links + Button.',
  defaultProps: {
    sticky: true,
    transparent: false,
    padding: 'lg',
    maxWidth: 'xl',
    background: 'dark',
    alignX: 'center',
    alignY: 'middle',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { responsive: true, type: 'color', label: 'Text Color' },
    backgroundColor: { responsive: true, type: 'color', label: 'Background Color' },
    sticky: { responsive: true, type: 'boolean', label: 'Sticky on Scroll' },
    transparent: { responsive: true, type: 'boolean', label: 'Transparent at Top' },
    background: {
      responsive: true,
      type: 'select',
      label: 'Background Style',
      options: ['dark', 'glass', 'light', 'none'],
    },
    padding: {
      responsive: true,
      type: 'select',
      label: 'Horizontal Padding',
      options: ['sm', 'md', 'lg', 'xl'],
    },
    maxWidth: {
      responsive: true,
      type: 'select',
      label: 'Content Max Width',
      options: ['lg', 'xl', '2xl', 'full'],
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
