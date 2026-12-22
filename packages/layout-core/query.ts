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
export const bindableProps: Record<string, readonly string[]> = {
  heading: ['text'],
  description: ['text'],
  badge: ['text'],
  link: ['label', 'href'],
  button: ['label', 'href'],
  image: ['url', 'alt'],
};
