import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newSource,
  sourceFields,
  sourcePayload,
  toggle,
} from '../src/features/collections/projectSources.ts';

test('new sources have no implicit public access or entries', () => {
  assert.deepEqual(newSource('demo'), {
    collectionId: 'demo',
    access: 'private',
    scope: 'selected',
    entryIds: [],
    fieldIds: [],
  });
});

test('switching scope strips old filters, selections and server-only properties', () => {
  const original = {
    ...newSource('demo'),
    kind: 'custom',
    entryIds: ['a'],
    filterFieldId: 'f',
    equals: false,
  };
  const [selected] = sourcePayload([original]);
  assert.deepEqual(selected, { ...newSource('demo'), entryIds: ['a'] });
  for (const value of [false, 0, '']) {
    const [filtered] = sourcePayload([{ ...original, scope: 'equals', equals: value }]);
    assert.deepEqual(filtered.entryIds, []);
    assert.equal(filtered.equals, value);
    assert.equal(filtered.filterFieldId, 'f');
  }
  assert.deepEqual(toggle(['a'], 'a'), []);
});

test('custom choices expose leaves through arrays and exclude relation IDs', () => {
  const level = { id: 'leaf', key: 'level', label: 'Level', schema: { type: 'number' } };
  const target = { id: 'hidden', key: 'contact', label: 'Contact', schema: { type: 'relation' } };
  const list = {
    id: 'parent',
    key: 'skills',
    schema: { type: 'array', items: { type: 'object', fields: [level, target] } },
  };
  assert.deepEqual(sourceFields({ kind: 'custom', fields: [list] }), [
    { id: 'leaf', label: 'Level', path: 'skills[].level' },
  ]);
});

test('Blog grants exclude duplicate names and fields not approved by the author', () => {
  const fields = ['name', 'hidden', 'repeat', 'repeat'].map((key, i) => ({
    key,
    label: key,
    id: String(i),
  }));
  assert.deepEqual(sourceFields({ kind: 'blog', blog: { publicFieldIds: ['0', '2'] }, fields }), [
    { id: '0', label: 'name', path: 'name' },
  ]);
});
