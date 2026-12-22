import { childRules } from '../rules';
import type { BlockDefinition } from '../types';

export const link = {
  childRule: childRules['link'],
  generate: true,
  displayName: 'Link',
  description:
    'A single hyperlink — nav style, inline, underline, or pill. Atomic unit for navigation and text links.',
  defaultProps: {
    label: 'Link',
    href: '#',
    variant: 'nav',
    size: 'base',
    alignX: 'left',
    alignY: 'middle',
    showIcon: false,
    external: false,
    margin: '',
    padding: '',
    textColor: '',
    backgroundColor: '',
  },
  schema: {
    textColor: { type: 'color', label: 'Text Color' },
    backgroundColor: { type: 'color', label: 'Background Color' },
    label: { type: 'string', label: 'Link Text', placeholder: 'About' },
    href: {
      type: 'link',
      label: 'URL / Anchor',
      placeholder: '#about or /page or https://...',
    },
    variant: {
      type: 'select',
      label: 'Style',
      options: ['inline', 'nav', 'underline', 'pill'],
    },
    size: { type: 'select', label: 'Size', options: ['sm', 'base', 'lg'] },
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
    showIcon: { type: 'boolean', label: 'Show Arrow / External Icon' },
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
