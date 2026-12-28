import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blogForm, blogInput, isBlockDocument } from '../src/features/collections/blogForm.ts';

test('Blog form sends the Entry payload without persistence metadata', () => {
  const form = blogForm();
  form.title = '  Tài liệu  ';
  form.tags = '  docs, , API ';
  form.data = { visible: false, count: 0 };
  const input = blogInput(form);
  assert.equal(input.status, 'draft');
  assert.deepEqual(input.data, form.data);
  assert.equal(input.blog.title, 'Tài liệu');
  assert.deepEqual(input.blog.tags, ['docs', 'API']);
  assert.ok(!Object.hasOwn(input, 'postTypeId'));
  assert.ok(!Object.hasOwn(input.blog, 'slug'));
});

test('Scheduled Blog entries preserve exact instants while edited dates use local time', () => {
  const publishedAt = '2030-01-05T01:29:45.003Z';
  const entry = { status: 'scheduled', publishedAt, blog: { title: 'Schedule' }, data: {} };
  const form = blogForm(entry);
  assert.equal(blogInput(form, entry).publishedAt, publishedAt);
  form.publishedAt = '2030-02-09T06:30';
  assert.equal(blogInput(form, entry).publishedAt, new Date(2030, 1, 9, 6, 30).toISOString());
  form.status = 'published';
  assert.equal(blogInput(form, entry).publishedAt, undefined);
});

test('A Markdown link is not a serialized BlockNote document', () => {
  const blocks = [{ type: 'paragraph', content: [] }];
  assert.equal(isBlockDocument(blocks), true);
  assert.equal(isBlockDocument(JSON.stringify(blocks)), true);
  assert.equal(isBlockDocument('[Docs](https://example.org)'), false);
});
