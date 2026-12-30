import test from 'node:test';
import assert from 'node:assert/strict';
import { projectSummary, projectSlug, suggestedPageSlug } from '../src/features/portfolios/projectSummary.ts';

test('Vietnamese project and homepage names produce readable suggestions', () => {
  assert.equal(projectSlug('Điện ảnh Nhà Vườn'), 'dien-anh-nha-vuon');
  assert.equal(suggestedPageSlug('Trang chủ'), '/');
  assert.equal(suggestedPageSlug('Home'), '/');
  assert.equal(suggestedPageSlug('Giới thiệu'), '/gioi-thieu');
  assert.equal(suggestedPageSlug(''), '');
});

test('the dashboard previews the saved homepage, including an owner-only change of slug', () => {
  const project = {
    updatedAt: '2026-01-01',
    pages: [
      { _id: 'a', slug: '/', draft: { slug: '/about' }, updatedAt: '2026-02-01' },
      { _id: 'b', slug: '/work', draft: { slug: '/home' }, updatedAt: '2026-01-20' },
    ],
  };
  assert.deepEqual(projectSummary(project), { homeId: 'b', updatedAt: Date.parse('2026-02-01') });
});

test('a project with no homepage never shows an unrelated page or a fabricated date', () => {
  assert.deepEqual(projectSummary({ pages: ['id', { _id: 'a', slug: '/about' }] }), {
    homeId: undefined,
    updatedAt: undefined,
  });
  assert.equal(projectSummary({ pages: [], updatedAt: '2026-01-01' }).updatedAt, Date.parse('2026-01-01'));
});
