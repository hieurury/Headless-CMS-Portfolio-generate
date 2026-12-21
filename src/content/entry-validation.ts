import { Types } from 'mongoose';
import type { FieldDefinition, ValueSchema } from './content.types';
import {
  invalid,
  isRecord,
  MAX_DEPTH,
  MAX_ITEMS,
  validKey,
} from './field-schema';

function checkJSON(value: unknown, path: string, depth: number) {
  if (depth > MAX_DEPTH) invalid(path, 'Too deeply nested');
  if (Array.isArray(value)) {
    if (value.length > MAX_ITEMS) invalid(path, 'Too many items');
    value.forEach((child, i) =>
      checkJSON(child, path + '[' + i + ']', depth + 1),
    );
  } else if (isRecord(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (!validKey(key)) invalid(path + '.' + key, 'Invalid key');
      checkJSON(child, path + '.' + key, depth + 1);
    }
  } else if (typeof value === 'number' && !Number.isFinite(value))
    invalid(path, 'Expected finite number');
}

// PATCH is partial only at the root. Supplied objects and arrays replace the whole field.
export function validateData(
  definition: FieldDefinition[],
  data: Record<string, unknown>,
  creating: boolean,
  unset: string[] = [],
) {
  const references = new Map<string, Map<string, string>>();
  for (const key of unset) {
    const field = definition.find((f) => f.key === key);
    if (!field || field.required || Object.hasOwn(data, key))
      invalid(key, 'Cannot remove this field');
  }
  function fields(
    list: FieldDefinition[],
    value: unknown,
    prefix: string,
    depth: number,
  ) {
    if (!isRecord(value)) invalid(prefix, 'Expected object');
    const byKey = new Map(list.map((f) => [f.key, f]));
    const path = (key: string) => (prefix ? prefix + '.' + key : key);
    for (const key of Object.keys(value)) {
      if (!validKey(key) || !byKey.has(key))
        invalid(path(key), 'Unknown field');
    }
    for (const field of list) {
      const { key, required, schema } = field;
      const present = Object.hasOwn(value, key);
      const child = value[key];
      if (
        required &&
        ((!present && (creating || depth > 0)) ||
          (present &&
            (child === '' ||
              child === null ||
              (Array.isArray(child) && child.length === 0))))
      )
        invalid(path(key), 'Required field');
      if (present) check(schema, child, path(key), depth + 1);
    }
  }

  function check(
    schema: ValueSchema,
    value: unknown,
    path: string,
    depth: number,
  ) {
    switch (schema.type) {
      case 'text':
        if (typeof value !== 'string') invalid(path, 'Expected text');
        if (schema.maxLength !== undefined && value.length > schema.maxLength)
          invalid(path, 'Maximum length ' + schema.maxLength);
        break;
      case 'number':
        if (typeof value !== 'number' || !Number.isFinite(value))
          invalid(path, 'Expected finite number');
        if (schema.min !== undefined && value < schema.min)
          invalid(path, 'Minimum ' + schema.min);
        if (schema.max !== undefined && value > schema.max)
          invalid(path, 'Maximum ' + schema.max);
        break;
      case 'boolean':
        if (typeof value !== 'boolean') invalid(path, 'Expected boolean');
        break;
      case 'object':
        fields(schema.fields, value, path, depth);
        break;
      case 'array':
        if (!Array.isArray(value)) invalid(path, 'Expected array');
        if (value.length > MAX_ITEMS) invalid(path, 'Too many items');
        value.forEach((item, i) =>
          check(schema.items, item, path + '[' + i + ']', depth + 1),
        );
        break;
      case 'json':
        checkJSON(value, path, depth);
        break;
      case 'relation': {
        const ids = schema.multiple ? value : [value];
        if (!Array.isArray(ids) || ids.length > MAX_ITEMS)
          invalid(path, 'Invalid relation list');
        const target = schema.targetCollectionId;
        const refs = references.get(target) ?? new Map<string, string>();
        const seen = new Set<string>();
        ids.forEach((id: unknown, i) => {
          const at = schema.multiple ? path + '[' + i + ']' : path;
          if (typeof id !== 'string' || !Types.ObjectId.isValid(id))
            invalid(at, 'Expected entry ID');
          if (seen.has(id.toLowerCase())) invalid(at, 'Duplicate entry ID');
          seen.add(id.toLowerCase());
          refs.set(id.toLowerCase(), at);
        });
        references.set(target, refs);
        break;
      }
    }
  }
  fields(definition, data, '', 0);
  return references;
}
