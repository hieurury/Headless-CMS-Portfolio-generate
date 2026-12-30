import { designLayout, DesignError, type DesignState } from '@cms/layout-core/design';
import type { Page, LayoutSection } from '../../core/types/layout.types';
import type { Translate } from '../collections/formValues';
import type { Project } from '../collections/projectSources';
import type { CollectionDefinition } from '../collections/types';
import { assignmentsOf, nodesOf, type DynamicSource } from '../dynamic/model.ts';
import { isHomeSlug } from '../portfolios/projectSummary.ts';

export type ReviewInput = {
  project: Project;
  pages: Page[];
  design: DesignState;
  sources: DynamicSource[];
  definitions: CollectionDefinition[];
};

export type Panel = 'design' | 'settings' | 'sections';
type Action = { label: string; to: string; panel?: Panel; pageId?: string };
type Check = { message: string; warning: boolean; action?: Action };

// The descriptor already accounts for publication, entry selection and source filters.
// These diagnostics do not grant access or attempt to reproduce the database query.
function fieldIssues(node: LayoutSection, source: DynamicSource) {
  const q = node.query!;
  const bindings = assignmentsOf(node);
  const ids = [
    q.filter?.fieldId,
    q.slugFieldId,
    q.controls?.sortField,
    ...(q.controls?.search ?? []),
    ...(q.controls?.filters?.map((f) => f.fieldId) ?? []),
    ...bindings.map((a) => a.fieldId),
  ];
  const allowed = new Map(source.fields.map((f) => [f.id, f.type]));
  // Slugs must resolve to a text field. The built-in $id is supplied by the descriptor.
  return (
    (q.mode === 'detail' && allowed.get(q.slugFieldId!) !== 'text') ||
    ids.some((id) => id && id !== '$detail' && !allowed.has(id)) ||
    bindings.some(
      ({ fieldId, prop }) =>
        ['href', 'url'].includes(prop) && fieldId !== '$detail' && allowed.get(fieldId) !== 'text',
    )
  );
}

export function reviewPublication(
  input: ReviewInput,
  pageId: string | undefined,
  root: string,
  t: Translate,
) {
  const { project, pages, design, sources, definitions } = input;
  const projectUrl = root + '/portfolios/' + project.id;
  const edit = (page: Page, panel: Panel = 'sections'): Action => ({
    pageId: page._id,
    panel,
    to: projectUrl + '/pages/' + page._id + '/edit?panel=' + panel,
    label:
      panel === 'settings'
        ? t('Sửa SEO', 'Edit SEO')
        : panel === 'design'
          ? t('Mở thiết kế', 'Open design')
          : t('Mở trang', 'Open page'),
  });
  const rows: Check[] = [];
  const warn = (message: string, action?: Action) => rows.push({ message, action, warning: true });
  const ok = (message: string) => rows.push({ message, warning: false });
  // Making a project public leaves page drafts untouched. Only the page action promotes its draft.
  const visible = pages.filter((p) => p.isPublished);
  const target = pages.find((p) => p._id === pageId);
  if (pageId && !target) throw new Error('Page unavailable');
  const checked = target ? [{ ...target, ...target.draft }] : visible;
  const home = pages.find((p) => isHomeSlug(p.slug));
  const first = checked[0] ?? home ?? pages[0];
  if (target) {
    if (!project.isPublished)
      warn(
        t(
          'Dự án đang riêng tư. Khách chưa thể xem trang này.',
          'The project is private. Visitors cannot see this page yet.',
        ),
        { label: t('Mở dự án', 'Open project'), to: projectUrl },
      );
    ok(t('Bản đã lưu', 'Saved page') + ' · ' + checked[0].title + ' · ' + checked[0].slug);
  } else {
    if (!visible.length)
      warn(t('Chưa có trang nào được xuất bản.', 'No pages published yet.'), first && edit(first));
    else if (!home?.isPublished)
      warn(t('Chưa xuất bản trang chủ (/).', 'The home page (/) is not published.'), home && edit(home));
    else ok(t('Trang chủ đã xuất bản.', 'Home page published.'));
    const pending = visible.filter((page) => page.draft);
    if (pending.length)
      warn(
        t('Trang vẫn dùng bản đã xuất bản', 'Pages still showing the published version') +
          ' · ' +
          pending.length,
        edit(pending[0]),
      );
  }
  if (design.draft)
    warn(
      t(
        'Thiết kế chung còn bản nháp. Chỉ bản đã xuất bản được hiển thị.',
        'Shared design has a draft. Only the published design is shown.',
      ),
      first && edit(first, 'design'),
    );
  const queried = new Map<string, LayoutSection[]>();
  for (const page of checked) {
    if (!page.meta?.seo?.description?.trim())
      warn(
        page.title + ' · ' + t('Chưa có mô tả SEO riêng.', 'No page-specific SEO description.'),
        edit(page, 'settings'),
      );
    let layout;
    try {
      layout = designLayout(page.layout, design.published);
    } catch (error) {
      if (!(error instanceof DesignError)) throw error;
      warn(
        page.title +
          ' · ' +
          t('Thiết kế đã xuất bản không thể dựng trang này.', 'Published design cannot render this page.'),
        edit(page, 'design'),
      );
      continue;
    }
    if (!layout.sections.length) warn(page.title + ' · ' + t('Trang trống.', 'Empty page.'), edit(page));
    for (const { node } of nodesOf(layout.sections)) {
      if (!node.query) continue;
      const { collectionId, detailPageId } = node.query;
      const group = queried.get(collectionId) ?? [];
      group.push(node);
      queried.set(collectionId, group);
      if (detailPageId && !visible.some((p) => p._id === detailPageId))
        warn(
          page.title +
            ' · ' +
            t('Trang chi tiết chưa được xuất bản hoặc đã bị xóa.', 'Detail page is unpublished or missing.'),
          edit(page),
        );
    }
  }
  // Public sources can also be read through the site's data API without a bound block.
  if (!target)
    for (const s of project.sources) {
      if (s.access === 'public' && !queried.has(s.collectionId)) queried.set(s.collectionId, []);
    }
  for (const [id, nodes] of queried) {
    const policy = project.sources.find((s) => s.collectionId === id);
    const source = sources.find((s) => s.collectionId === id);
    const type = definitions.find((c) => c.id === id);
    const name = source?.name ?? type?.name ?? t('Collection không khả dụng', 'Unavailable collection');
    const action = {
      label: policy ? t('Sửa quyền', 'Edit access') : t('Kết nối', 'Connect'),
      to: root + '/collections/projects/' + project.id + (policy ? '?source=' + encodeURIComponent(id) : ''),
    };
    if (!policy) warn(name + ' · ' + t('Chưa kết nối với dự án.', 'Not connected to this project.'), action);
    else if (policy.access !== 'public')
      warn(name + ' · ' + t('Nguồn đang riêng tư.', 'Private source.'), action);
    else if (!source) warn(name + ' · ' + t('Không thể đọc nguồn.', 'Source unavailable.'), action);
    else {
      if (!source.entries.length && type?.summary?.publishedCount === 0)
        warn(
          name +
            ' · ' +
            (type.summary.entryCount === 0
              ? t('Collection chưa có bản ghi.', 'This collection is empty.')
              : t('Chưa có bản ghi đã xuất bản.', 'No published entries yet.')),
          {
            label: t('Mở bản ghi', 'View entries'),
            to:
              root +
              '/collections' +
              (type.kind === 'blog' ? '/blog' : '') +
              '?collectionId=' +
              encodeURIComponent(id),
          },
        );
      else if (!source.entries.length)
        warn(
          name +
            ' · ' +
            t(
              'Không có bản ghi đã xuất bản trong phạm vi được chia sẻ.',
              'No published entries within the shared scope.',
            ),
          action,
        );
      else ok(name + ' · ' + t('Bản ghi được phép đọc', 'Readable entries') + ' · ' + source.entries.length);
      if (nodes.some((node) => fieldIssues(node, source)))
        warn(
          name +
            ' · ' +
            t(
              'Có trường đã gắn bị thiếu, chưa chia sẻ hoặc sai kiểu.',
              'A bound field is missing, not shared or incompatible.',
            ),
          action,
        );
    }
  }
  return rows;
}
