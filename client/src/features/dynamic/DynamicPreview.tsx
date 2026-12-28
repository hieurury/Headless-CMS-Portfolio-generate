import { Combobox } from '../../components/ui';
import { useEffect, useState } from 'react';
import type { PageLayout } from '../../core/types/layout.types';
import { PageRenderer } from '../../core/renderer/PageRenderer';
import { useUIStore } from '../../store/uiStore';
import { formError } from '../collections/collection.service';
import { nodesOf, type DynamicSource } from './model';
import { preview, sources } from './service';

type Props = { projectId: string; layout: PageLayout };

export function DynamicPreview({ projectId, layout }: Props) {
  const queries = nodesOf(layout.sections).flatMap(({ node }) => (node.query ? [node.query] : []));
  if (!queries.length) return <PageRenderer debugLogic layout={layout} />;
  const detail = queries.find((q) => q.mode === 'detail');
  const collectionIds = [...new Set(queries.map((q) => q.collectionId))];
  const selectId = detail?.collectionId ?? (collectionIds.length === 1 ? collectionIds[0] : undefined);
  return (
    <EntryPicker
      key={JSON.stringify([projectId, selectId, !!detail])}
      projectId={projectId}
      layout={layout}
      selectId={selectId}
      detail={!!detail}
    />
  );
}

function EntryPicker({
  projectId,
  layout,
  selectId,
  detail,
}: Props & { selectId?: string; detail: boolean }) {
  const vi = useUIStore((s) => s.language) === 'vi';
  const [source, setSource] = useState<DynamicSource>();
  const [entryId, setEntryId] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!selectId) return;
    const ctrl = new AbortController();
    sources(projectId, ctrl.signal)
      .then((list) => {
        if (!ctrl.signal.aborted) setSource(list.find((s) => s.collectionId === selectId));
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setError(formError(err).message);
      });
    return () => ctrl.abort();
  }, [projectId, selectId, reload]);
  return (
    <>
      <div
        data-editor-chrome
        className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[var(--color-surface-2)] text-xs text-[var(--color-text)]"
      >
        {selectId && (
          <label className="flex items-center gap-2">
            {vi ? 'Xem bản ghi' : 'Preview entry'}
            <Combobox
              label={vi ? 'Xem bản ghi' : 'Preview entry'}
              value={entryId}
              onValueChange={setEntryId}
              className="max-w-56"
              options={[
                {
                  value: '',
                  label: detail
                    ? vi
                      ? 'Chọn một bản ghi'
                      : 'Select an entry'
                    : vi
                      ? 'Cả danh sách'
                      : 'Full list',
                },
                ...(source?.entries ?? []).map((entry) => ({ value: entry.id, label: entry.label })),
              ]}
            />
          </label>
        )}
        {source?.entries.length === 0 && (
          <span>{vi ? 'Chưa có bản ghi công khai.' : 'No public entries.'}</span>
        )}
        <button
          className="underline"
          onClick={() => {
            setError('');
            setSource(undefined);
            setEntryId('');
            setReload((n) => n + 1);
          }}
        >
          {vi ? 'Tải lại dữ liệu' : 'Refresh data'}
        </button>
      </div>
      {error && (
        <p role="alert" className="p-3 text-red-500">
          {error}
        </p>
      )}
      {(!detail || entryId) && (
        <ResolvedPreview
          key={JSON.stringify([entryId, reload])}
          projectId={projectId}
          layout={layout}
          entryId={entryId || undefined}
        />
      )}
    </>
  );
}

function ResolvedPreview({ projectId, layout, entryId }: Props & { entryId?: string }) {
  const vi = useUIStore((s) => s.language) === 'vi';
  const [result, setResult] = useState<{ input: PageLayout; output?: PageLayout; error?: string }>();
  useEffect(() => {
    const ctrl = new AbortController();
    preview(projectId, layout, ctrl.signal, entryId)
      .then((output) => {
        if (!ctrl.signal.aborted) setResult({ input: layout, output });
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setResult({ input: layout, error: formError(err).message });
      });
    return () => ctrl.abort();
  }, [projectId, layout, entryId]);
  if (result?.input !== layout)
    return (
      <p role="status" className="p-3">
        {vi ? 'Đang tải dữ liệu…' : 'Loading data…'}
      </p>
    );
  if (!result.output)
    return (
      <p role="alert" className="p-3 text-red-500">
        {result.error}
      </p>
    );
  if (!result.output.sections.length)
    return <p className="p-3">{vi ? 'Không có kết quả.' : 'No matching entries.'}</p>;
  return (
    <PageRenderer
      debugLogic
      layout={result.output}
      loadList={(lists, signal) => preview(projectId, layout, signal, entryId, lists)}
    />
  );
}
