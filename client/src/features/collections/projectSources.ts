import type { CollectionDefinition, FieldDefinition, ValueSchema } from './types';

export type Source = {
  collectionId: string;
  access: 'public' | 'private';
  scope: 'selected' | 'published' | 'featured' | 'equals';
  filterFieldId?: string;
  equals?: string | number | boolean;
  fieldIds: string[];
  entryIds: string[];
};
export type Project = {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  mode: 'legacy' | 'scoped';
  revision: number;
  sources: Source[];
};

export function newSource(collectionId: string): Source {
  return { collectionId, access: 'private', scope: 'selected', fieldIds: [], entryIds: [] };
}
export function sourcePayload(sources: Source[]) {
  return sources.map(({ collectionId, access, scope, entryIds, fieldIds, filterFieldId, equals }) => ({
    collectionId,
    access,
    scope,
    entryIds: scope === 'selected' ? entryIds : [],
    fieldIds,
    ...(scope === 'equals' && { filterFieldId, equals }),
  }));
}

export function sourceFields(type: CollectionDefinition) {
  if (type.kind === 'blog')
    return type.fields
      .filter(
        (field) =>
          type.blog.publicFieldIds.includes(field.id) &&
          type.fields.filter((other) => other.key === field.key).length === 1,
      )
      .map((field) => ({ id: field.id, label: field.label, path: field.key }));
  const result: { id: string; label: string; path: string }[] = [];
  function visit(field: FieldDefinition, schema: ValueSchema, path: string) {
    if (schema.type === 'object')
      schema.fields.forEach((child) => visit(child, child.schema, path + '.' + child.key));
    else if (schema.type === 'array') visit(field, schema.items, path + '[]');
    else if (schema.type !== 'relation') result.push({ id: field.id, label: field.label, path });
  }
  type.fields.forEach((field) => visit(field, field.schema, field.key));
  return result;
}

export function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
}

export function filterFields(type: CollectionDefinition) {
  return type.kind === 'custom'
    ? type.fields.filter((f) => ['boolean', 'number', 'text'].includes(f.schema.type))
    : [];
}
