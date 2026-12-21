import type { LayoutSection } from '../types/layout.types';
// ─── Drop ID helpers ──────────────────────────────────────────────────────────
export const CONTAINER_DROP_PREFIX = 'drop:';
export const toDropId = (id: string) => `${CONTAINER_DROP_PREFIX}${id}`;
export const fromDropId = (dropId: string) => dropId.replace(CONTAINER_DROP_PREFIX, '');
export const isDropId = (id: string) => id.startsWith(CONTAINER_DROP_PREFIX);

/** Special type for the empty-slot placeholder block */
export const EMPTY_SLOT_TYPE = '_empty';
/** ID prefix used for per-cell empty zones inside a Columns block */
export const ROW_CELL_PREFIX = '_rowcell-';
export const COL_CELL_PREFIX = '_colcell-';
/** ID prefix used for drop zones inside a Flex block */
export const FLEX_CELL_PREFIX = '_flexcell-';

/** Create a new empty slot section */
export function makeEmptySlot(): LayoutSection {
  return {
    id: `_empty-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: EMPTY_SLOT_TYPE,
    name: '',
    props: {},
    children: [],
  };
}
