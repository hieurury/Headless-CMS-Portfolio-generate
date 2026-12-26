import type { BlockDefinition, FieldSchema } from '../types';

const base = {
  category: 'navigation',
  childRule: 'none',
  generate: false,
} as const;

const appearance = {
  textColor: { type: 'color', label: 'Text Color', responsive: true },
  backgroundColor: { type: 'color', label: 'Background Color', responsive: true },
  padding: { type: 'spacing', label: 'Padding', responsive: true },
} satisfies Record<string, FieldSchema>;

const label = { type: 'string', label: 'Label', bindable: true } satisfies FieldSchema;
const links = {
  type: 'array',
  label: 'Links',
  itemLabel: 'Link',
  itemSchema: {
    label: { type: 'string', label: 'Label' },
    href: { type: 'link', label: 'URL / Anchor' },
    external: { type: 'boolean', label: 'Open in new tab' },
  },
} satisfies FieldSchema;

function menuDefaults() {
  return {
    label: 'Menu',
    links: [{ label: 'Home', href: '/', external: false }],
    textColor: '',
    backgroundColor: '',
    padding: '',
  };
}

export const navigationDefinitions = {
  'navigation-menu': {
    ...base,
    displayName: 'Navigation Menu',
    description: 'Arrange site links horizontally or vertically.',
    keywords: ['navbar', 'links', 'điều hướng'],
    defaultProps: { ...menuDefaults(), direction: 'row' },
    schema: {
      label,
      links,
      direction: { type: 'select', label: 'Direction', options: ['row', 'column'], responsive: true },
      ...appearance,
    },
  },
  'dropdown-menu': {
    ...base,
    displayName: 'Dropdown Menu',
    description: 'Open a list of links below a menu button.',
    keywords: ['submenu', 'menu thả xuống'],
    defaultProps: menuDefaults(),
    schema: { label, links, ...appearance },
  },
  'mobile-menu': {
    ...base,
    displayName: 'Mobile Menu',
    description: 'Expand or collapse a vertical menu with a compact trigger.',
    keywords: ['hamburger', 'menu di động'],
    defaultProps: menuDefaults(),
    schema: { label, links, ...appearance },
  },
  breadcrumb: {
    ...base,
    displayName: 'Breadcrumb',
    description: 'Show links to parent pages followed by the current page label.',
    keywords: ['path', 'đường dẫn'],
    defaultProps: { ...menuDefaults(), label: 'Current page' },
    schema: { links, label, ...appearance },
  },
  tabs: {
    ...base,
    displayName: 'Tabs',
    description: 'Switch between labelled text panels using the keyboard or pointer.',
    keywords: ['panels', 'thẻ'],
    defaultProps: {
      label: 'Tabs',
      tabs: [
        { label: 'Overview', content: 'Overview' },
        { label: 'Details', content: 'Details' },
      ],
      textColor: '',
      backgroundColor: '',
      padding: '',
    },
    schema: {
      label,
      tabs: {
        type: 'array',
        label: 'Tabs',
        itemLabel: 'Tab',
        itemSchema: {
          label: { type: 'string', label: 'Label' },
          content: { type: 'textarea', label: 'Content', rows: 4 },
        },
      },
      ...appearance,
    },
  },
} satisfies Record<string, BlockDefinition>;
