import type { BlockDefinition } from './types';
import type { BlockType } from './rules';
import { navBarWrapper } from './definitions/nav-bar-wrapper';
import { columns } from './definitions/columns';
import { rows } from './definitions/rows';
import { flex } from './definitions/flex';
import { container } from './definitions/container';
import { heading } from './definitions/heading';
import { link } from './definitions/link';
import { button } from './definitions/button';
import { icon } from './definitions/icon';
import { image } from './definitions/image';
import { description } from './definitions/description';
import { badge } from './definitions/badge';
import { table } from './definitions/table';

export type { BlockDefinition, FieldSchema } from './types';
export type { BlockType } from './rules';
export { generatedGridSize } from './rules';

export const blockCatalog = {
  'nav-bar-wrapper': navBarWrapper,
  columns,
  rows,
  flex,
  container,
  heading,
  link,
  button,
  icon,
  image,
  description,
  badge,
  table,
} satisfies Record<BlockType, BlockDefinition>;

export const blockTypes = Object.keys(blockCatalog) as BlockType[];
