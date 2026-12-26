import { instanceType } from '@cms/layout-core/design';
import { InstanceView } from '../../features/design/DesignContext';
import { Component as ComponentIcon } from 'lucide-react';
import { blockCatalog, blockTypes, type BlockType, type BlockDefinition } from '@cms/layout-core/catalog';
import { makeEmptySlot } from '../renderer/dropTargets';
import React from 'react';
import {
  PanelTop,
  Columns2,
  LayoutPanelTop,
  Heading1,
  Link2,
  MousePointerClick,
  Sparkles,
  Rows2,
  Image as ImageIcon,
  AlignLeft,
  Tag,
  LayoutList,
  Table as TableIcon,
} from 'lucide-react';
import { componentRegistry } from './ComponentRegistry';

import { NavBarWrapperBlock } from '../../components/blocks/NavBarWrapperBlock';
import { ColumnsBlock } from '../../components/blocks/ColumnsBlock';
import { ContainerBlock } from '../../components/blocks/ContainerBlock';
import { HeadingBlock } from '../../components/blocks/HeadingBlock';
import { LinkBlock } from '../../components/blocks/LinkBlock';
import { ButtonBlock } from '../../components/blocks/ButtonBlock';
import { IconBlock } from '../../components/blocks/IconBlock';
import { RowsBlock } from '../../components/blocks/RowsBlock';
import { ImageBlock } from '../../components/blocks/ImageBlock';
import { DescriptionBlock } from '../../components/blocks/DescriptionBlock';
import { BadgeBlock } from '../../components/blocks/BadgeBlock';
import { FlexBlock } from '../../components/blocks/FlexBlock';
import { TableBlock } from '../../components/blocks/TableBlock';

import { layoutViews } from '../../components/blocks/LayoutBlocks';
import { navigationViews } from '../../components/blocks/NavigationBlocks';
import { mediaViews } from '../../components/blocks/MediaBlocks';
import { contentViews } from '../../components/blocks/ContentBlocks';
import { formViews } from '../../components/blocks/FormBlocks';

const views = {
  ...layoutViews,
  ...navigationViews,
  ...mediaViews,
  ...contentViews,
  ...formViews,
  'nav-bar-wrapper': { component: NavBarWrapperBlock, Icon: PanelTop },
  columns: { component: ColumnsBlock, Icon: Columns2 },
  rows: { component: RowsBlock, Icon: Rows2 },
  flex: { component: FlexBlock, Icon: LayoutList },
  container: { component: ContainerBlock, Icon: LayoutPanelTop },
  heading: { component: HeadingBlock, Icon: Heading1 },
  link: { component: LinkBlock, Icon: Link2 },
  button: { component: ButtonBlock, Icon: MousePointerClick },
  icon: { component: IconBlock, Icon: Sparkles },
  image: { component: ImageBlock, Icon: ImageIcon },
  description: { component: DescriptionBlock, Icon: AlignLeft },
  badge: { component: BadgeBlock, Icon: Tag },
  table: { component: TableBlock, Icon: TableIcon },
} satisfies Record<BlockType, { component: React.ElementType; Icon: React.ElementType }>;

for (const type of blockTypes) {
  const definition: BlockDefinition = blockCatalog[type];
  const { childRule, schema, defaultProps, displayName, description } = definition;
  const { component, Icon } = views[type];
  const isContainer = childRule !== 'none';
  const slotCount = childRule === 'rows' || childRule === 'columns' ? Number(defaultProps[childRule]) : 1;
  componentRegistry.register({
    type,
    component: component as React.ComponentType<Record<string, unknown>>,
    displayName,
    description,
    icon: <Icon size={16} />,
    schema,
    defaultProps,
    category: definition.category,
    keywords: definition.keywords,
    passChildrenDirect: type === 'grid',
    isAtom: !isContainer,
    isContainer,
    defaultChildren: isContainer ? () => Array.from({ length: slotCount }, makeEmptySlot) : undefined,
  });
}

// A reference is an editor-only leaf. Public pages receive the expanded tree.
componentRegistry.register({
  type: instanceType,
  displayName: 'Shared component',
  category: 'layout',
  component: InstanceView,
  icon: <ComponentIcon size={16} />,
  isInternal: true,
  isAtom: true,
  defaultProps: {},
});
componentRegistry.register({
  type: 'list-control',
  displayName: 'List control',
  category: 'forms',
  component: ({ caption }) => (
    <div className="flex min-h-11 items-center gap-2 rounded-md border border-current px-3 text-sm">
      <span>{String(caption ?? '')}</span>
    </div>
  ),
  icon: <ComponentIcon size={16} />,
  isInternal: true,
  isAtom: true,
  defaultProps: {},
});
export { componentRegistry };
