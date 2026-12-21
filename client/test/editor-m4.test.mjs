import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHistory,
  historyReducer,
} from '../src/features/editor/history.ts';
import {
  insertBlock,
  changeProps,
  deleteBlock,
  editGrid,
  moveBlock,
  reorderBlocks,
} from '../src/features/editor/commands.ts';
import { gridLayout } from '../src/core/renderer/geometry.ts';

const heading = { id: 'title-01', type: 'heading', props: { text: 'Dự án' } };
const root = {
  id: 'root-01',
  type: 'container',
  props: { gap: 0 },
  children: [heading],
};
const slot = { id: '_empty-2', type: '_empty', props: {}, children: [] };
const row = {
  id: 'row',
  type: 'rows',
  props: { rows: '2', rowSpans: [2, 1] },
  children: [slot, root],
};
const initial = { sections: [row] };
const edit = (state, apply, time = 1, group) =>
  historyReducer(state, { type: 'edit', apply, time, group });
const undo = (state) => historyReducer(state, { type: 'undo' });
const redo = (state) => historyReducer(state, { type: 'redo' });

test('legacy IDs, nested children and unknown fields survive edit, undo, redo and JSON round trip', () => {
  const start = createHistory(initial);
  const edited = edit(start, (l) => changeProps(l, heading.id, { text: 'M4' }));
  assert.equal(undo(edited).present, initial);
  const loaded = JSON.parse(JSON.stringify(redo(undo(edited)).present));
  const saved = loaded.sections[0].children[1];
  assert.deepEqual(saved, {
    ...root,
    children: [{ ...heading, props: { text: 'M4' } }],
  });
  assert.equal(heading.props.text, 'Dự án');
});

test('editing a child of a legacy column keeps the wrapper and its sibling', () => {
  const column = { id: 'old-col', type: '_column', props: {}, children: [heading, slot] };
  const sibling = { ...heading, id: 'title-02' };
  const layout = { sections: [{ ...row, children: [column, sibling] }] };
  const changed = changeProps(layout, heading.id, { text: 'M4' });
  assert.deepEqual(changed.sections[0].children[0], {
    ...column,
    children: [{ ...heading, props: { text: 'M4' } }, slot],
  });
  assert.equal(changed.sections[0].children[1], sibling);
});

test('only typing in the same field merges, a new branch discards redo and no-op is clean', () => {
  const start = createHistory(initial);
  assert.equal(undo(start), start);
  const first = edit(
    start,
    (l) => changeProps(l, heading.id, { text: 'A' }),
    20,
    'title',
  );
  const next = edit(
    first,
    (l) => changeProps(l, heading.id, { text: 'AB' }),
    21,
    'title',
  );
  assert.equal(undo(next).present, initial);
  const deleted = edit(next, (l) => deleteBlock(l, heading.id), 22);
  assert.equal(undo(deleted).present, next.present);
  const branched = edit(
    undo(deleted),
    (l) => changeProps(l, heading.id, { text: 'C' }),
    23,
    'title',
  );
  assert.equal(redo(branched), branched);
  assert.equal(
    edit(start, (l) => moveBlock(l, root.id, heading.id)),
    start,
  );
});

test('late save preserves newer edits and undo returns to the saved snapshot', () => {
  const editing = edit(createHistory(initial), (l) =>
    changeProps(l, heading.id, { text: 'new' }),
  );
  const saved = structuredClone(initial);
  const current = historyReducer(editing, {
    type: 'save',
    submitted: initial,
    saved,
  });
  assert.equal(current.present, editing.present);
  assert.equal(undo(current).present, current.saved);
});

test('dragging into a row preserves the source cell, the subtree and sibling positions', () => {
  const result = moveBlock(initial, root.id, row.id, 0);
  assert.equal(result.sections[0].children[0], root);
  assert.equal(result.sections[0].children[1].type, '_empty');
  assert.equal(
    moveBlock(initial, root.id, slot.id).sections[0].children[0],
    root,
  );
  assert.equal(moveBlock(initial, root.id, 'gone'), initial);
  assert.equal(moveBlock(initial, root.id, root.id), initial);
  assert.equal(moveBlock(initial, root.id, row.id, 1), initial);
  assert.equal(moveBlock(initial, heading.id, row.id, 9), initial);
});

test('row and column commands keep span arrays immutable and refuse destructive resizing', () => {
  for (const type of ['rows', 'columns']) {
    const key = type === 'rows' ? 'rowSpans' : 'colSpans';
    const node = {
      ...row,
      type,
      props: { [type]: '2', [key]: Object.freeze([2, 1]) },
    };
    const input = { sections: [node] };
    assert.equal(editGrid(input, row.id, 'shrink'), input);
    assert.equal(editGrid(input, row.id, 'merge', 0), input);
    const grown = editGrid(input, row.id, 'grow');
    assert.deepEqual(grown.sections[0].props[key], [2, 1, 1]);
    const reordered = reorderBlocks(grown, row.id, 1, 0);
    assert.equal(reordered.sections[0].children[0], root);
    const merged = editGrid(reordered, row.id, 'merge', 1);
    assert.deepEqual(gridLayout(merged.sections[0]).weights, [1, 3]);
    const split = editGrid(merged, row.id, 'split', 1);
    assert.deepEqual(gridLayout(split.sections[0]).weights, [1, 2, 1]);
    assert.equal(split.sections[0].children[0], root);
  }
});

test('inserting a template fills a free cell, then grows a full grid without overwriting a block', () => {
  const badge = { type: 'badge', id: 'tag', props: { text: 'New' } };
  const first = insertBlock(initial, badge, slot.id);
  assert.deepEqual(first.sections[0].children, [badge, root]);
  assert.equal(insertBlock(first, badge, row.id), first);
  const next = insertBlock(first, { ...badge, id: 'new' }, row.id);
  assert.equal(next.sections[0].props.rows, '3');
  assert.equal(next.sections[0].children[1], root);
  assert.equal(insertBlock(first, { ...badge, id: 'other' }, row.id, 1), first);
});
