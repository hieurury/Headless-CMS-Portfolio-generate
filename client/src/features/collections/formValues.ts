import type { Entry, FieldDefinition, ValueSchema } from './types';

export type Data = Record<string, unknown>;
export type Translate = (vi: string, en: string) => string;
export type FormError = { fieldPath?: string; message: string };

export function blankField(): FieldDefinition {
  return { id: crypto.randomUUID(), key: '', label: '', schema: { type: 'text' } };
}

// Field IDs in the builder are React keys only. MongoDB generates persistent IDs.
export function schemaPayload(fields: FieldDefinition[]): unknown[] {
  function serialize(schema: ValueSchema): unknown {
    if (schema.type === 'object')
      return { type: schema.type, fields: schemaPayload(schema.fields) };
    if (schema.type === 'array') return { type: schema.type, items: serialize(schema.items) };
    return schema;
  }
  return fields.map(({ key, label, required, schema }) => ({
    key: key.trim(),
    label: label.trim(),
    required,
    schema: serialize(schema),
  }));
}

export function initial(schema: ValueSchema): unknown {
  switch (schema.type) {
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return initialFields(schema.fields);
    case 'number':
      return undefined;
    case 'relation':
      return schema.multiple ? [] : '';
    default:
      return '';
  }
}
export function initialFields(fields: FieldDefinition[]): Data {
  return Object.fromEntries(
    fields.filter((f) => f.required).map((f) => [f.key, initial(f.schema)]),
  );
}

export function relationTargets(fields: FieldDefinition[]): string[] {
  const ids = new Set<string>();
  function visit(schema: ValueSchema) {
    if (schema.type === 'relation') ids.add(schema.targetCollectionId);
    if (schema.type === 'array') visit(schema.items);
    if (schema.type === 'object') schema.fields.forEach((f) => visit(f.schema));
  }
  fields.forEach((f) => visit(f.schema));
  return [...ids];
}

// JSON editors retain raw text (including invalid input) until submission.
export function convertForm(
  fields: FieldDefinition[],
  data: Data,
  direction: 'load' | 'save',
  t: Translate,
): Data {
  function convert(schema: ValueSchema, value: unknown, path: string): unknown {
    if (value === undefined) {
      if (direction === 'save')
        throw { fieldPath: path, message: path + ' · ' + t('Cần nhập giá trị', 'Enter a value') };
      return undefined;
    }
    if (schema.type === 'json') {
      if (direction === 'load') return JSON.stringify(value, null, 2);
      try {
        return JSON.parse(String(value));
      } catch {
        throw { fieldPath: path, message: path + ' · ' + t('JSON không hợp lệ', 'Invalid JSON') };
      }
    }
    if (schema.type === 'array' && Array.isArray(value))
      return value.map((item, i) => convert(schema.items, item, path + '[' + i + ']'));
    if (schema.type === 'object') return mapFields(schema.fields, value as Data, path + '.');
    return value;
  }
  function mapFields(list: FieldDefinition[], obj: Data, prefix: string): Data {
    const result: Data = {};
    for (const { key, schema } of list) {
      if (!Object.hasOwn(obj, key)) continue;
      result[key] = convert(schema, obj[key], prefix + key);
    }
    return result;
  }
  return mapFields(fields, data, '');
}

export function entryCaption(row: Entry, includeId = false) {
  if ('blog' in row) return (row.blog as { title: string }).title;
  const title = Object.values(row.data).find((v) => typeof v === 'string' && v.trim());
  if (typeof title !== 'string') return '#' + row.id.slice(-8);
  return includeId ? title + ' · ' + row.id.slice(-6) : title;
}
