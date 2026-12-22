import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const button = {
  childRule: childRules['button'],
  generate: true,
  displayName: 'Button',
  description: 'A call-to-action button with customizable style',
  defaultProps: {
    label: 'Click Me',
    href: '#',
    variant: 'solid',
    size: 'md',
    shape: 'default',
    alignX: 'left',
    alignY: 'middle',
    icon: '',
    iconPosition: 'right',
    margin: '',
    padding: '',
    fullWidth: false,
    external: false,
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    label: { type: 'string', label: 'Button Label', placeholder: 'Click Me' },
    href: {
      type: 'link',
      label: 'Link / URL',
      placeholder: '#about or /page or https://...',
    },
    variant: {
      type: 'select',
      label: 'Style',
      options: ['solid', 'ghost', 'outline'],
    },
    size: {
      type: 'select',
      label: 'Size',
      options: ['xs', 'sm', 'md', 'lg', 'xl'],
    },
    shape: {
      type: 'select',
      label: 'Shape',
      options: ['default', 'square', 'pill', 'icon-only'],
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
    icon: { type: 'icon', label: 'Icon', hasPosition: true },
    fullWidth: { type: 'boolean', label: 'Full Width' },
    external: { type: 'boolean', label: 'Open in new tab' },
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
  },
} satisfies BlockDefinition;
