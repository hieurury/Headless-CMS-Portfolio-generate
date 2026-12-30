import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formChanged, leavesForm } from '../src/hooks/formChanges.ts';

test('entry values can be reverted without leaving a false warning', () => {
  const data = { tags: ['cms', 'ux'], author: { name: 'An' }, active: false };
  const initial = { status: 'draft', data };
  assert.equal(formChanged(initial, { ...initial, status: 'published' }), true);
  assert.equal(formChanged(initial, { ...initial, data: { ...data, author: { name: 'Thanh' } } }), true);
  assert.equal(formChanged(initial, { ...initial, data: { ...data, tags: ['ux', 'cms'] } }), true);
  assert.equal(formChanged(initial, { data: { ...data, author: { name: 'An' } }, status: 'draft' }), false);
});

test('empty optional numbers and invalid JSON are still unsaved inputs', () => {
  assert.equal(formChanged({}, { amount: undefined }), true);
  assert.equal(formChanged({ amount: 0 }, { amount: undefined }), true);
  assert.equal(formChanged({ details: '{}' }, { details: '{' }), true);
  assert.equal(formChanged({ tags: [] }, { tags: {} }), true);
});

test('edits to nested schema fields and Blog documents are detected', () => {
  const text = { type: 'text' };
  assert.equal(formChanged([{ schema: { items: text } }], [{ schema: { items: { type: 'json' } } }]), true);
  const block = { type: 'paragraph', content: [{ type: 'text', text: 'CMS' }] };
  assert.equal(formChanged([block], [{ ...block, content: [] }]), true);
  assert.equal(formChanged([block], structuredClone([block])), false);
});

test('query strings switch Collection forms, whereas project source tabs keep their form', () => {
  const path = '/me/dashboard/collections';
  const first = { pathname: path, search: '?collectionId=first' };
  assert.equal(leavesForm(first, { ...first, search: '?collectionId=second' }, false), true);
  assert.equal(leavesForm(first, { ...first, search: '?new=1' }, false), true);
  assert.equal(leavesForm(first, { ...first, hash: '#required' }, false), false);
  const project = { pathname: path + '/projects/cv', search: '?source=first' };
  assert.equal(leavesForm(project, { ...project, search: '?source=second' }, true), false);
  assert.equal(leavesForm(project, { ...project, pathname: path + '/projects/blog' }, true), true);
});
