import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { FieldDefinition, ValueSchema } from './content.types';

export const MAX_DEPTH = 8;
export const MAX_ITEMS = 200;

export function invalid(fieldPath: string, reason: string): never {
  throw new BadRequestException({
    fieldPath,
    message: fieldPath + ': ' + reason,
  });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validKey(key: string) {
  return (
    key.length > 0 &&
    !key.includes('.') &&
    !key.startsWith('$') &&
    !key.includes('\0') &&
    !Object.hasOwn(Object.prototype, key) &&
    key !== 'prototype'
  );
}

export function only(
  obj: Record<string, unknown>,
  keys: string[],
  path: string,
) {
  for (const key of Object.keys(obj)) {
    if (!keys.includes(key)) invalid(path + '.' + key, 'Unknown property');
  }
}

export function buildFields(input: unknown[]) {
  let nodes = 0;
  const targets = new Map<string, string>();

  function fields(
    list: unknown,
    path: string,
    depth: number,
  ): FieldDefinition[] {
    if (!Array.isArray(list)) invalid(path, 'Expected fields array');
    const keys = new Set<string>();
    return list.map((item: unknown, index) => {
      const at = path + '[' + index + ']';
      if (!isRecord(item)) invalid(at, 'Expected field object');
      only(item, ['key', 'label', 'required', 'schema'], at);
      const { key, label, required } = item;
      if (
        typeof key !== 'string' ||
        !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ||
        !validKey(key)
      )
        invalid(at + '.key', 'Invalid field key');
      if (keys.has(key)) invalid(at + '.key', 'Duplicate field key');
      keys.add(key);
      if (typeof label !== 'string' || !label.trim())
        invalid(at + '.label', 'Label required');
      if (required !== undefined && typeof required !== 'boolean')
        invalid(at + '.required', 'Expected boolean');
      return {
        id: new Types.ObjectId().toHexString(),
        key,
        label,
        ...(required !== undefined && { required }),
        schema: schema(item.schema, at + '.schema', depth),
      };
    });
  }

  function schema(raw: unknown, path: string, depth: number): ValueSchema {
    if (depth > MAX_DEPTH || ++nodes > 200)
      invalid(path, 'Schema exceeds 8 levels or 200 nodes');
    if (!isRecord(raw)) invalid(path, 'Expected schema object');
    const { type, min, max, maxLength, targetCollectionId, multiple } = raw;
    switch (type) {
      case 'text':
        only(raw, ['type', 'maxLength'], path);
        if (maxLength === undefined) return { type };
        if (
          typeof maxLength !== 'number' ||
          !Number.isSafeInteger(maxLength) ||
          maxLength < 0
        )
          invalid(path + '.maxLength', 'Expected non-negative integer');
        return { type, maxLength };
      case 'number':
        only(raw, ['type', 'min', 'max'], path);
        if (
          min !== undefined &&
          (typeof min !== 'number' || !Number.isFinite(min))
        )
          invalid(path + '.min', 'Expected finite number');
        if (
          max !== undefined &&
          (typeof max !== 'number' || !Number.isFinite(max))
        )
          invalid(path + '.max', 'Expected finite number');
        if (min !== undefined && max !== undefined && min > max)
          invalid(path + '.max', 'Maximum below minimum');
        return {
          type,
          ...(min !== undefined && { min }),
          ...(max !== undefined && { max }),
        };
      case 'boolean':
      case 'json':
        only(raw, ['type'], path);
        return { type };
      case 'object':
        only(raw, ['type', 'fields'], path);
        return {
          type,
          fields: fields(raw.fields, path + '.fields', depth + 1),
        };
      case 'array':
        only(raw, ['type', 'items'], path);
        return { type, items: schema(raw.items, path + '.items', depth + 1) };
      case 'relation':
        only(raw, ['type', 'targetCollectionId', 'multiple'], path);
        if (
          typeof targetCollectionId !== 'string' ||
          !Types.ObjectId.isValid(targetCollectionId)
        )
          invalid(path + '.targetCollectionId', 'Expected collection ID');
        if (typeof multiple !== 'boolean')
          invalid(path + '.multiple', 'Expected boolean');
        targets.set(targetCollectionId, path + '.targetCollectionId');
        return { type, targetCollectionId, multiple };
      default:
        invalid(path + '.type', 'Unknown field type');
    }
  }
  return { fields: fields(input, 'fields', 1), targets };
}
