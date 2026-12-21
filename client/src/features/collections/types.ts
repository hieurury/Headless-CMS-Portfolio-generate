export type EntryStatus = 'draft' | 'published' | 'archived' | 'scheduled';

export interface FieldDefinition {
  id: string;
  key: string;
  label: string;
  required?: boolean;
  schema: { type: string; options?: string[] };
}

interface OwnedRecord {
  id: string;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CollectionDefinition = OwnedRecord & {
  name: string;
  description?: string;
  fields: FieldDefinition[];
} & (
  | { kind: 'custom' }
  | { kind: 'blog'; blog: { slug: string; publicFieldIds: string[] } }
);

export interface Entry extends OwnedRecord {
  collectionId: string;
  status: EntryStatus;
  publishedAt?: string;
  data: Record<string, unknown>;
}
