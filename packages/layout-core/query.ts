import { blockCatalog, blockTypes, type BlockDefinition } from './catalog';

export type ListValue = string | number | boolean;

export interface ListControls {
  search?: string[];
  filters?: { fieldId: string; kind: 'select' | 'checkbox'; label?: string }[];
  sort?: boolean;
  sortField?: string;
  pagination?: 'pages' | 'more';
  placeholder?: string;
  empty?: string;
  moreLabel?: string;
  language?: 'vi' | 'en';
}

export interface ListState {
  page?: number;
  search?: string;
  filters?: ListValue[][];
  sort?: 'newest' | 'oldest' | 'asc' | 'desc';
}

export interface ListResult {
  controls: ListControls;
  total: number;
  pageSize: number;
  choices: ListValue[][];
  order: 'newest' | 'oldest';
  sortLabel?: string;
}

export interface BlockQuery {
  controls?: ListControls;
  collectionId: string;
  mode: 'list' | 'detail';
  limit?: number;
  sort?: 'newest' | 'oldest';
  filter?: { fieldId: string; equals: string | number | boolean };
  slugFieldId?: string;
  detailPageId?: string;
}

// Only content slots can be bound. Style, handlers and arbitrary paths stay outside the query language.
export const bindableProps: Record<string, readonly string[]> =
  Object.fromEntries(
    blockTypes.flatMap((type) => {
      const block: BlockDefinition = blockCatalog[type];
      const keys = Object.keys(block.schema).filter(
        (key) => block.schema[key].bindable,
      );
      return keys.length ? [[type, keys]] : [];
    }),
  );
