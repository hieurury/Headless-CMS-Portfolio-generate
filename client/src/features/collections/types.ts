export type EntryStatus = 'draft' | 'published' | 'archived' | 'scheduled';

export type ValueSchema =
  | { type: 'text'; maxLength?: number }
  | { type: 'number'; min?: number; max?: number }
  | { type: 'boolean' }
  | { type: 'object'; fields: FieldDefinition[] }
  | { type: 'array'; items: ValueSchema }
  | { type: 'json' }
  | { type: 'relation'; targetCollectionId: string; multiple: boolean };

export interface FieldDefinition {
  id: string;
  key: string;
  label: string;
  required?: boolean;
  schema: ValueSchema;
}

export type BlogField = Omit<FieldDefinition, 'schema'> & {
  schema: { type: string; options?: string[] };
};

interface OwnedRecord {
  id: string;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CollectionDefinition = OwnedRecord & {
  name: string;
  description?: string;
  summary?: {
    entryCount: number;
    publishedCount: number;
    lastUpdatedAt: string;
  };
} & (
    | { kind: 'custom'; fields: FieldDefinition[] }
    | { kind: 'blog'; fields: BlogField[]; blog: { slug: string; publicFieldIds: string[] } }
  );

export interface Entry extends OwnedRecord {
  collectionId: string;
  status: EntryStatus;
  publishedAt?: string;
  data: Record<string, unknown>;
}

export type BlogCollection = Extract<CollectionDefinition, { kind: 'blog' }>;

export interface BlogEntry extends Entry {
  blog: {
    title: string;
    slug: string;
    excerpt?: string;
    coverImage?: string;
    tags?: string[];
    isFeatured?: boolean;
    readingTime?: number;
    viewCount?: number;
    layout?: unknown;
    seoMeta?: { metaTitle: string; metaDescription: string };
  };
}
