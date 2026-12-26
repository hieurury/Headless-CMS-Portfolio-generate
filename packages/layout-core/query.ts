import { blockCatalog, blockTypes, type BlockDefinition } from './catalog';

export interface BlockQuery {
  collectionId: string;
  mode: 'list' | 'detail';
  limit?: number;
  sort?: 'newest' | 'oldest';
  filter?: { fieldId: string; equals: string | number | boolean };
  slugFieldId?: string;
  detailPageId?: string;
}

// Only content slots can be bound. Style, handlers and arbitrary paths stay outside the query language.
export const bindableProps: Record<string, readonly string[]> = Object.fromEntries(
  blockTypes.flatMap((type) => {
    const block: BlockDefinition = blockCatalog[type];
    const keys = Object.keys(block.schema).filter((key) => block.schema[key].bindable);
    return keys.length ? [[type, keys]] : [];
  }),
);
