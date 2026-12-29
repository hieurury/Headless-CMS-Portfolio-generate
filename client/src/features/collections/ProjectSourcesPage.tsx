import { useLibrary } from './useLibrary';
import { useEffect, useState } from 'react';
import { Link, useBeforeUnload, useBlocker, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, Globe, Lock, Plus } from 'lucide-react';
import { Button, Checkbox, Combobox, Dialog, Tabs } from '../../components/ui';
import api from '../../services/api';
import { formError } from './collection.service';
import type { Translate } from './formValues';
import type { CollectionDefinition } from './types';
import { filterFields, newSource, sourcePayload, type Project, type Source } from './projectSources';
import { Workspace } from './CollectionWorkspace';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable } from '../../components/shared/DataTable';
import { ConfirmDialog, LoadingState, EmptyState, ErrorState } from '../../components/shared/Feedback';
import { SourcePermissions } from './SourcePermissions';

function ProjectEditor({
  project,
  types,
  t,
  onDone,
}: {
  project: Project;
  types: CollectionDefinition[];
  t: Translate;
  onDone: (project: Project) => void;
}) {
  const { username } = useParams();
  const [sources, setSources] = useState(project.sources);
  const [params, setParams] = useSearchParams();
  const selected = params.get('source');
  function setSelected(id?: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('source', id);
        else next.delete('source');
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }
  const [connect, setConnect] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const legacy = project.mode === 'legacy';
  const changed = JSON.stringify(sourcePayload(sources)) !== JSON.stringify(sourcePayload(project.sources));
  const dirty = changed || (legacy && confirm);
  const active = sources.find((s) => s.collectionId === selected) ?? sources[0];
  const typeOf = (s: Source) => types.find((type) => type.id === s.collectionId);
  const remaining = types.filter((type) => !sources.some((s) => s.collectionId === type.id));
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (dirty || busy) && currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload((e) => {
    if (dirty || busy) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  useEffect(() => {
    if (!busy && blocker.state === 'blocked' && !dirty) blocker.proceed();
  }, [busy, dirty, blocker]);
  const live =
    project.isPublished &&
    project.sources.find((s) => s.collectionId === active?.collectionId && s.access === 'public');
  const invalid = sources.find((s) => {
    if (s.scope !== 'equals') return false;
    const type = typeOf(s);
    return (
      !type ||
      !s.filterFieldId ||
      !filterFields(type).some((f) => f.id === s.filterFieldId) ||
      !s.fieldIds.includes(s.filterFieldId) ||
      s.equals === undefined
    );
  });
  function edit(next: Source[]) {
    setError('');
    setSaved(false);
    setSources(next);
  }
  async function save() {
    if (busy || !dirty || (legacy && !confirm)) return;
    if (invalid) {
      setSelected(invalid.collectionId);
      setError(
        t(
          'Chọn trường lọc, giá trị và quyền đọc cho nguồn ',
          'Choose a filter field, value and read access for ',
        ) + (typeOf(invalid)?.name ?? invalid.collectionId),
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await api.put<Project>('/projects/' + project.id + '/sources', {
        revision: project.revision,
        confirmLegacy: confirm,
        sources: sourcePayload(sources),
      });
      setSources(response.data.sources);
      setConfirm(false);
      onDone(response.data);
      setSaved(true);
    } catch (err) {
      setError(formError(err).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        title={project.title}
        description={
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-[var(--color-text-muted)]">
            <Link
              className="inline-flex items-center gap-1 wrap-anywhere hover:underline"
              to={'/' + username + '/dashboard/portfolios/' + project.id}
            >
              /{project.slug}
              <ArrowUpRight size={14} />
            </Link>
            <span>{project.isPublished ? t('Đã xuất bản', 'Published') : t('Bản nháp', 'Draft')}</span>
          </div>
        }
      >
        {remaining.length > 0 && (
          <Button variant="outline" disabled={busy} onClick={() => setConnect(true)}>
            <Plus size={16} />
            {t('Kết nối Collection', 'Connect collection')}
          </Button>
        )}
      </PageHeader>
      {legacy && (
        <div className="mb-6 space-y-2 rounded-lg border border-[var(--color-border-hover)] p-4">
          <strong>
            {t('Website cũ đang đọc Blog theo tác giả', 'Legacy site reads Blog posts by author')}
          </strong>
          <p>
            {t(
              'Lần lưu đầu sẽ thay quyền cũ bằng danh sách này. Nếu để trống, mọi bài Blog trên website sẽ bị ẩn.',
              'The first save replaces author access with this list. An empty list hides all posts on this site.',
            )}
          </p>
          <label className="flex min-h-10 items-center gap-2">
            <Checkbox
              label={t('Xác nhận thay quyền cũ', 'Confirm replacing legacy access')}
              disabled={busy}
              checked={confirm}
              onCheckedChange={setConfirm}
            />
            {t('Xác nhận thay quyền cũ', 'Confirm replacing legacy access')}
          </label>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={busy} className="min-w-0">
          <legend className="mb-3 text-xs font-medium text-[var(--color-text-muted)]">
            {t('Collection đã kết nối', 'Connected collections')} · {sources.length}
          </legend>
          {active ? (
            <Tabs.Root value={active.collectionId} onValueChange={setSelected}>
              <Tabs.List
                aria-label={t('Collection đã kết nối', 'Connected collections')}
                className="flex flex-wrap gap-x-5 border-b border-[var(--color-border-hover)]"
              >
                {sources.map((s) => (
                  <Tabs.Trigger
                    type="button"
                    className="inline-flex min-h-11 max-w-full items-center gap-2 border-b-2 border-transparent text-[13px] font-medium hover:text-[var(--color-text)] data-[state=active]:border-current data-[state=active]:text-[var(--color-text)] text-[var(--color-text-muted)]"
                    key={s.collectionId}
                    value={s.collectionId}
                  >
                    {s.access === 'private' ? (
                      <Lock size={14} aria-label={t('Riêng tư', 'Private')} />
                    ) : (
                      <Globe size={14} aria-label={t('Công khai', 'Public')} />
                    )}
                    <span className="truncate">{typeOf(s)?.name ?? t('Nguồn đã mất', 'Missing source')}</span>
                  </Tabs.Trigger>
                ))}
              </Tabs.List>
              <Tabs.Content value={active.collectionId} key={active.collectionId}>
                <SourcePermissions
                  t={t}
                  source={active}
                  type={typeOf(active)}
                  published={project.isPublished}
                  update={(patch) => edit(sources.map((s) => (s === active ? { ...s, ...patch } : s)))}
                  remove={() => {
                    const rest = sources.filter((s) => s !== active);
                    edit(rest);
                    setSelected(rest[0]?.collectionId);
                  }}
                />
                {live && typeOf(live) && (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    className="ml-5 inline-flex min-h-10 items-center gap-1 text-[13px] hover:underline"
                    href={api.getUri({
                      url:
                        '/public/user/' +
                        encodeURIComponent(username!) +
                        '/' +
                        encodeURIComponent(project.slug) +
                        '/sources/' +
                        live.collectionId +
                        '/entries',
                    })}
                  >
                    {t('Mở API đang công khai', 'Open live API')} <ArrowUpRight size={14} />
                  </a>
                )}
              </Tabs.Content>
            </Tabs.Root>
          ) : (
            <EmptyState
              title={
                types.length
                  ? t(
                      'Chọn Kết nối Collection để thêm nguồn dữ liệu cho dự án này.',
                      'Choose Connect collection to add a data source.',
                    )
                  : t(
                      'Tạo Collection trước khi kết nối nguồn dữ liệu.',
                      'Create a collection before connecting a source.',
                    )
              }
            />
          )}
        </fieldset>
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t border-[var(--color-border-hover)] bg-[var(--color-bg)] py-4">
          <div className="min-w-0 flex-auto text-[13px]">
            {error ? (
              <ErrorState message={error} />
            ) : (
              <p role="status" className={dirty ? '' : 'text-[var(--color-text-muted)]'}>
                {dirty
                  ? t('Có thay đổi chưa lưu', 'Unsaved changes')
                  : saved
                    ? t('Đã lưu quyền dự án.', 'Project access saved.')
                    : t('Quyền áp dụng cho dự án này.', 'Access applies to this project.')}
              </p>
            )}
          </div>
          {dirty && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                edit(project.sources);
                if (!project.sources.some((s) => s.collectionId === selected)) setSelected();
                setConfirm(false);
              }}
            >
              {t('Hủy thay đổi', 'Discard changes')}
            </Button>
          )}
          <Button variant="default" type="submit" disabled={!dirty || busy || (legacy && !confirm)}>
            {busy ? t('Đang lưu…', 'Saving…') : t('Lưu quyền dự án', 'Save project access')}
          </Button>
        </div>
      </form>
      {connect && (
        <Dialog title={t('Kết nối Collection', 'Connect collection')} onClose={() => setConnect(false)}>
          <div className="grid gap-4 p-5">
            <h2 className="font-semibold">{t('Kết nối Collection', 'Connect collection')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t(
                'Nguồn mới mặc định là riêng tư. Hãy chọn quyền truy cập và lưu để kết nối.',
                'New sources start private. Set access and save to connect.',
              )}
            </p>
            <Combobox
              label={t('Chọn Collection', 'Choose collection')}
              value=""
              placeholder={t('Chọn Collection', 'Choose collection')}
              className="min-h-10"
              options={remaining.map((type) => ({
                value: type.id,
                label: type.name + (type.kind === 'blog' ? ' · Blog' : ''),
              }))}
              onValueChange={(id) => {
                edit([...sources, newSource(id)]);
                setSelected(id);
                setConnect(false);
              }}
            />
            <Button variant="outline" className="justify-self-end" onClick={() => setConnect(false)}>
              {t('Hủy', 'Cancel')}
            </Button>
          </div>
        </Dialog>
      )}
      {blocker.state === 'blocked' && dirty && !busy && (
        <ConfirmDialog
          title={t('Thay đổi chưa lưu', 'Unsaved changes')}
          description={t(
            'Rời dự án và bỏ các thay đổi chưa lưu?',
            'Leave this project and discard unsaved changes?',
          )}
          cancelLabel={t('Ở lại', 'Stay')}
          confirmLabel={t('Bỏ thay đổi', 'Discard changes')}
          destructive
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </>
  );
}

export default function ProjectSourcesPage() {
  const library = useLibrary();
  const { projects, types, setProjects, root, t, projectError, typeError } = library;
  const { projectId } = useParams();
  const current = projects?.find((p) => p.id === projectId);
  const error = projectError || typeError;
  return (
    <Workspace library={library} current={current?.title}>
      {error ? (
        <ErrorState message={error} />
      ) : !projects || !types ? (
        <LoadingState label={t('Đang tải…', 'Loading…')} />
      ) : projectId ? (
        current ? (
          <ProjectEditor
            key={current.id}
            project={current}
            types={types}
            t={t}
            onDone={(next) => setProjects(projects.map((p) => (p.id === next.id ? next : p)))}
          />
        ) : (
          <ErrorState message={t('Không tìm thấy dự án.', 'Project not found.')} />
        )
      ) : (
        <>
          <PageHeader
            title={t('Nguồn dự án', 'Project sources')}
            description={t(
              'Chọn dự án để quản lý các Collection mà website được phép đọc.',
              'Choose a project to manage which collections its website can read.',
            )}
          />
          {!projects.length && (
            <EmptyState
              title={t(
                'Hãy tạo dự án trong Bảng điều khiển trước.',
                'Create a project on the dashboard first.',
              )}
            />
          )}
          {!!projects.length && (
            <DataTable
              label={t('Nguồn dự án', 'Project sources')}
              rows={projects}
              rowKey={(p) => p.id}
              columns={[
                {
                  key: 'project',
                  header: t('Dự án', 'Project'),
                  cell: (p) => (
                    <Link
                      className="flex items-center gap-3 after:absolute after:inset-0"
                      to={root + '/projects/' + p.id}
                    >
                      <Globe size={17} className="text-[var(--color-text-muted)]" />
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate font-medium">{p.title}</strong>
                        <span className="block truncate text-xs text-[var(--color-text-muted)]">
                          /{p.slug} · {p.isPublished ? t('Đã xuất bản', 'Published') : t('Bản nháp', 'Draft')}
                        </span>
                      </span>
                    </Link>
                  ),
                },
                {
                  key: 'access',
                  header: t('Quyền đọc', 'Read access'),
                  className: 'w-36 text-right text-xs whitespace-normal sm:w-52',
                  cell: (p) => (
                    <span className="inline-flex items-center gap-2">
                      {p.mode === 'legacy'
                        ? t('Cần duyệt quyền cũ', 'Review legacy access')
                        : p.sources.length + t(' nguồn', ' sources')}
                      <ChevronRight size={16} />
                    </span>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
    </Workspace>
  );
}
