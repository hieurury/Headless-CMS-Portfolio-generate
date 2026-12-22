import { Dialog, Combobox, ScrollArea } from '../../components/ui';
import { useEffect, useState } from 'react';
import { Database, X } from 'lucide-react';
import type { LayoutSection, PageLayout, Page } from '../../core/types/layout.types';
import { replaceSection } from '../../core/utils/layoutUtils';
import { useUIStore } from '../../store/uiStore';
import { useAlertStore } from '../../store/alertStore';
import { buildSection } from '../editor/sections';
import type { LayoutUpdate } from '../editor/history';
import type { Project } from '../collections/projectSources';
import { formError } from '../collections/collection.service';
import { pageService } from '../pages/page.service';
import { projectInfo, sources } from './service';
import { nodesOf, configure, type DynamicSource } from './model';
import { QueryForm } from './QueryForm';
import { FromCard } from './FromCard';
import './dynamic.css';

type DialogProps = {
  projectId: string;
  pageId: string;
  pageSlug: string;
  layout: PageLayout;
  selectedId: string | null;
  onClose: () => void;
  onApply: (id: string, apply: LayoutUpdate) => void;
};

function blankCard() {
  const card = buildSection('container');
  card.children = ['heading', 'description', 'link'].map((type) => {
    const section = buildSection(type);
    if (type === 'link') Object.assign(section.props, { label: '', href: '' });
    else section.props.text = '';
    return section;
  });
  return card;
}

export function DynamicDialog({
  projectId,
  pageId,
  pageSlug,
  layout,
  selectedId,
  onClose,
  onApply,
}: DialogProps) {
  const vi = useUIStore((s) => s.language) === 'vi';
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ project: Project; sources: DynamicSource[]; pages: Page[] }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const tree = nodesOf(layout.sections);
  const roots = tree.filter(
    ({ node, owner }) =>
      !owner &&
      !node.type.startsWith('_') &&
      !nodesOf(node.children ?? []).some(({ node: child }) => child.query),
  );
  const selected = tree.find(({ node }) => node.id === selectedId);
  const [card] = useState(blankCard);
  const [rootId, setRootId] = useState(() => {
    const current = selected?.owner ?? selected?.node;
    return (
      roots.find(({ node }) => node === current)?.node.id ??
      roots.find(({ node }) => node.query)?.node.id ??
      card.id
    );
  });
  const [create, setCreate] = useState(false);
  const existing = roots.find(({ node }) => node.id === rootId)?.node;
  const root = existing ?? card;
  const otherQueries = tree.filter(({ node }) => node.id !== root.id && node.query);
  const allowDetail =
    !otherQueries.some(({ node }) => node.query?.mode === 'detail') &&
    pageSlug.replace(/^\/+/, '') !== 'post';
  const apply = (updated: LayoutSection) => {
    onApply(updated.id, (current) => ({
      ...current,
      sections: existing
        ? replaceSection(current.sections, updated.id, updated)
        : [...current.sections, updated],
    }));
    useAlertStore
      .getState()
      .showAlert(
        vi
          ? 'Đã cập nhật mẫu. Lưu nháp để giữ thay đổi.'
          : 'Template updated. Save the draft to keep changes.',
        'success',
      );
  };
  useEffect(() => {
    const ctrl = new AbortController();
    Promise.all([
      projectInfo(projectId, ctrl.signal),
      sources(projectId, ctrl.signal),
      pageService.getAll(projectId),
    ])
      .then(([project, list, pages]) => {
        if (!ctrl.signal.aborted)
          setData({ project, sources: list, pages: pages.filter((p) => p._id !== pageId) });
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setError(formError(err).message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [projectId, pageId, reload]);

  return (
    <Dialog
      title={vi ? 'Dữ liệu động' : 'Dynamic content'}
      onClose={onClose}
      busy={busy}
      className="dynamic-dialog"
    >
      <header>
        <Database size={18} />
        <h2 id="dynamic-title">{vi ? 'Dữ liệu động' : 'Dynamic content'}</h2>
        <button type="button" disabled={busy} onClick={onClose} aria-label={vi ? 'Đóng' : 'Close'}>
          <X size={18} />
        </button>
      </header>
      <ScrollArea className="flex-1" aria-label={vi ? 'Dữ liệu động' : 'Dynamic content'}>
        <div className="dynamic-body">
          <label>
            {vi ? 'Thẻ mẫu' : 'Template block'}
            <Combobox
              label={vi ? 'Thẻ mẫu' : 'Template block'}
              value={root.id}
              disabled={busy}
              onValueChange={(id) => {
                setRootId(id);
                setCreate(false);
              }}
              options={[
                {
                  value: card.id,
                  label: vi ? '+ Thêm mẫu mới vào cuối trang' : '+ Add a new template at the end',
                },
                ...roots.map(({ node, depth }, index) => ({
                  value: node.id,
                  label: [
                    index + 1 + '.',
                    '· '.repeat(depth) + (node.name || node.type),
                    String(node.props.text ?? node.props.label ?? '').slice(0, 35),
                    node.query?.mode,
                  ]
                    .filter(Boolean)
                    .join(' '),
                })),
              ]}
            />
          </label>
          {root.query && (
            <button
              type="button"
              className="dynamic-detach"
              onClick={() => apply(configure(root, undefined, []))}
            >
              {vi ? 'Gỡ liên kết, giữ nội dung tĩnh' : 'Disconnect and keep static content'}
            </button>
          )}
          {existing && !root.query && (
            <div className="dynamic-modes">
              <button type="button" disabled={busy} aria-pressed={!create} onClick={() => setCreate(false)}>
                {vi ? 'Dùng nguồn có sẵn' : 'Use an existing source'}
              </button>
              <button type="button" disabled={busy} aria-pressed={create} onClick={() => setCreate(true)}>
                {vi ? 'Tạo Collection từ thẻ' : 'Create collection from card'}
              </button>
            </div>
          )}
          {loading && <p role="status">{vi ? 'Đang tải…' : 'Loading…'}</p>}
          {error && (
            <div role="alert">
              {error}{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setLoading(true);
                  setReload((n) => n + 1);
                }}
              >
                {vi ? 'Thử lại' : 'Retry'}
              </button>
            </div>
          )}
          {otherQueries.length >= 20 ? (
            <p role="alert">{vi ? 'Mỗi trang tối đa 20 truy vấn.' : 'Limit of 20 queries per page.'}</p>
          ) : (
            data &&
            (create && existing && !root.query ? (
              <FromCard
                key={root.id}
                root={root}
                project={data.project}
                projectId={projectId}
                busy={busy}
                setBusy={setBusy}
                onApply={apply}
              />
            ) : (
              <QueryForm
                key={root.id}
                root={root}
                isNew={!existing}
                sources={data.sources}
                pages={data.pages}
                allowDetail={allowDetail}
                onApply={apply}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </Dialog>
  );
}
