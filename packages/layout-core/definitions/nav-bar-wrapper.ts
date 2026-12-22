import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const navBarWrapper = {
  childRule: childRules['nav-bar-wrapper'],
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
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    sticky: { type: 'boolean', label: 'Sticky on Scroll' },
    transparent: { type: 'boolean', label: 'Transparent at Top' },
    background: {
      type: 'select',
      label: 'Background Style',
      options: ['dark', 'glass', 'light', 'none'],
    },
    padding: {
      type: 'select',
      label: 'Horizontal Padding',
      options: ['sm', 'md', 'lg', 'xl'],
    },
    maxWidth: {
      type: 'select',
      label: 'Content Max Width',
      options: ['lg', 'xl', '2xl', 'full'],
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
