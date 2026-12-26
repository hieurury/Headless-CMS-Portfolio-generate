import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignmentsOf,
  configure,
  filterValue,
  suggestFields,
  validTree,
} from '../src/features/dynamic/model.ts';
import { createHistory, historyReducer } from '../src/features/editor/history.ts';
import { moveBlock } from '../src/features/editor/commands.ts';
import { pasteBlocks } from '../src/features/editor/treeActions.ts';

const heading = { id: 'heading-1', type: 'heading', props: { text: 'Nội dung gốc', color: '#000' } };
const link = { id: 'link-1', type: 'link', props: { label: 'Đọc tiếp', href: '/original' } };
const card = { id: 'card', type: 'container', props: {}, children: [heading, null, link] };
const list = { collectionId: 'news', mode: 'list', detailPageId: 'page' };

test('pasted controls follow the new list and cannot repeat inside each card', () => {
  const source = { ...heading, query: { ...list, controls: { search: ['title'] } } };
  const search = { id: 'search', type: 'list-control', props: { listId: source.id, slot: 'search' } };
  const sections = [search, source];
  const result = pasteBlocks({ sections }, sections, null, true);
  const [copy, target] = result.ids;
  assert.notEqual(target, source.id);
  assert.equal(result.layout.sections.find(n => n.id === copy).props.listId, target);
  assert.equal(search.props.listId, source.id);
  assert.equal(pasteBlocks({ sections }, [search], null, true), null);
  assert.equal(validTree({ sections: [{...source, children: [search]}] }), false);
});
const detail = { collectionId: 'news', mode: 'detail', slugFieldId: '$id' };
const fields = [
  { nodeId: heading.id, prop: 'text', fieldId: 'title' },
  { nodeId: link.id, prop: 'href', fieldId: '$detail' },
];
const bound = configure(card, list, fields);

test('binding and switching sources preserve nested IDs, static content and empty slots', () => {
  assert.deepEqual(assignmentsOf(bound), fields);
  const switched = configure(bound, detail, [{ ...fields[0], fieldId: 'name' }]);
  assert.equal(switched.children[2].bindings, undefined);
  assert.deepEqual(assignmentsOf(switched), [{ ...fields[0], fieldId: 'name' }]);
  assert.deepEqual(configure(switched, undefined, []), card);
  assert.equal(heading.bindings, undefined);
  assert.equal(bound.children[0].props, heading.props);
});

test('design-first suggests only real content and stable unique keys for repeated types', () => {
  const fields = suggestFields({
    ...card,
    children: [
      ...card.children,
      { ...heading, id: 'heading-2' },
      { id: 'img', type: 'image', props: { url: '', alt: '' } },
    ],
  });
  assert.deepEqual(
    fields.map((f) => f.key),
    ['heading_text', 'link_label', 'link_href', 'heading_text_2'],
  );
  assert.equal(fields[0].value, heading.props.text);
  assert.equal(fields[3].nodeId, 'heading-2');
});

test('equality filters retain false and zero and reject invalid numbers', () => {
  assert.equal(filterValue({ type: 'number' }, '0'), 0);
  assert.equal(filterValue({ type: 'boolean' }, 'false'), false);
  assert.equal(filterValue({ type: 'text' }, '0'), '0');
  assert.equal(filterValue({ type: 'number' }, ''), undefined);
  assert.equal(filterValue({ type: 'number' }, 'Infinity'), undefined);
});

test('an invalid move does not remove bound children or add a history step', () => {
  const layout = { sections: [bound] };
  const result = historyReducer(createHistory(layout), {
    type: 'edit',
    time: 1,
    apply: (state) => moveBlock(state, heading.id, null),
  });
  assert.equal(result.present, layout);
  assert.equal(result.past.length, 0);
  assert.equal(result.rejected, 1);
  assert.equal(validTree({ sections: [{ ...bound, children: [bound] }] }), false);
  const route = { ...heading, query: detail };
  assert.equal(validTree({ sections: [route, { ...route, id: 'other' }] }), false);
  assert.equal(
    validTree({ sections: Array.from({ length: 21 }, (_, i) => ({ ...bound, id: String(i) })) }),
    false,
  );
});
