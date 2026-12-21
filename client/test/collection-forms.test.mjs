import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blankField,
  convertForm,
  initialFields,
  relationTargets,
  schemaPayload,
} from '../src/features/collections/formValues.ts';

const t = (vi) => vi;
const field = (key, schema) => ({ ...blankField(), key, label: key, required: true, schema });
const person = [
  field('level', { type: 'number', min: 0 }),
  field('active', { type: 'boolean' }),
  field('details', { type: 'json' }),
];
const fields = [field('members', { type: 'array', items: { type: 'object', fields: person } })];

test('loads flat M1 values and nested JSON, including zero, false and empty text', () => {
  const flat = person.slice(0, 2);
  const value = { level: 0, active: false };
  assert.deepEqual(convertForm(flat, value, 'load', t), value);
  const data = {
    members: [
      { ...value, details: [0, false, '', null] },
      { ...value, details: 'text' },
    ],
  };
  const form = convertForm(fields, data, 'load', t);
  assert.equal(form.members[1].details, '"text"');
  assert.deepEqual(convertForm(fields, form, 'save', t), data);
});

test('keeps local IDs out of the create body and does not prefill optional fields', () => {
  const payload = JSON.stringify(schemaPayload(fields));
  assert.ok(!payload.includes('"id":'));
  assert.equal(JSON.parse(payload)[0].schema.items.fields[0].schema.min, 0);
  const data = initialFields([
    ...fields,
    { ...field('optional', { type: 'text' }), required: false },
  ]);
  assert.deepEqual(data, { members: [] });
});

test('reports invalid JSON and missing numbers against the correct array element', () => {
  const row = { level: 0, active: false, details: '{}' };
  assert.throws(
    () => convertForm(fields, { members: [row, { ...row, details: '{' }] }, 'save', t),
    (error) => error.fieldPath === 'members[1].details',
  );
  const numbers = [field('scores', { type: 'array', items: { type: 'number' } })];
  assert.throws(
    () => convertForm(numbers, { scores: [0, undefined] }, 'save', t),
    (error) => error.fieldPath === 'scores[1]',
  );
});

test('deduplicates relation loads even inside nested lists', () => {
  const schema = { type: 'relation', multiple: false, targetCollectionId: 'a' };
  const nested = field('group', {
    type: 'object',
    fields: [field('items', { type: 'array', items: schema })],
  });
  assert.deepEqual(relationTargets([nested, field('author', schema)]), ['a']);
});
