export enum EntryStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
  SCHEDULED = 'scheduled',
}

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

export interface OwnedRecord {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CollectionInput = {
  name: string;
  description?: string;
} & (
  | { kind: 'custom'; fields: FieldDefinition[] }
  | {
      kind: 'blog';
      fields: BlogField[];
      blog: { slug: string; publicFieldIds: string[] };
    }
);

export type CollectionDefinition = OwnedRecord & CollectionInput;
export type BlogCollection = Extract<CollectionDefinition, { kind: 'blog' }>;

export interface BlogContent {
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: string;
  tags: string[];
  seoMeta?: { metaTitle?: string; metaDescription?: string };
  layout: unknown;
  readingTime: number;
  isFeatured: boolean;
  viewCount: number;
}

export interface Entry extends OwnedRecord {
  blog?: BlogContent;
  collectionId: string;
  status: EntryStatus;
  publishedAt?: Date;
  data: Record<string, unknown>;
}
