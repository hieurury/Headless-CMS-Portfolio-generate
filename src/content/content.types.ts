export enum EntryStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
  SCHEDULED = 'scheduled',
}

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
  createdAt: Date;
  updatedAt: Date;
}

export interface CollectionDefinition extends OwnedRecord {
  kind: 'blog' | 'custom';
  name: string;
  description?: string;
  fields: FieldDefinition[];
}

export interface Entry extends OwnedRecord {
  collectionId: string;
  status: EntryStatus;
  publishedAt?: Date;
  data: Record<string, unknown>;
}
