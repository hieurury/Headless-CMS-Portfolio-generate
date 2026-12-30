import { useLibrary, collectionUrl } from './useLibrary';
import { useEffect, useState } from 'react';
import { ChevronRight, Files, Table2, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui';
import { BlogCollectionModal } from './BlogCollectionModal';
import { Workspace } from './CollectionWorkspace';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable } from '../../components/shared/DataTable';
import { LoadingState, EmptyState, ErrorState } from '../../components/shared/Feedback';
import { collections, formError, type CustomCollection } from './collection.service';
import { entryCaption, type Translate } from './formValues';
import type { CollectionDefinition, Entry } from './types';
import type { Project } from './projectSources';
import { EntryForm } from './EntryForm';
import { SchemaBuilder } from './SchemaBuilder';

function Entries({ type, t }: { type: CustomCollection; t: Translate }) {
  const [rows, setRows] = useState<Entry[]>();
  const [edit, setEdit] = useState<Entry | 'new'>();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    collections
      .entries(type.id)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch((err) => {
        if (active) setError(formError(err).message);
      });
    return () => {
      active = false;
    };
  }, [type.id]);
  if (edit)
    return (
      <EntryForm
        type={type}
        t={t}
        row={edit === 'new' ? undefined : edit}
        cancel={() => setEdit(undefined)}
        onDone={(row) => {
          setRows((previous) =>
            edit === 'new' ? [row, ...previous!] : previous!.map((item) => (item.id === row.id ? row : item)),
          );
          setEdit(undefined);
          setSaved(true);
        }}
      />
    );
  return (
    <>
      <PageHeader title={type.name} description={type.fields.map((f) => f.label).join(' · ')}>
        <Button
          variant="default"
          disabled={!rows}
          onClick={() => {
            setSaved(false);
            setEdit('new');
          }}
        >
          <Plus size={16} />
          {t('Thêm bản ghi', 'New entry')}
        </Button>
      </PageHeader>
      {saved && <p role="status">{t('Đã lưu bản ghi.', 'Entry saved.')}</p>}
      {error && <ErrorState message={error} />}
      {!rows && !error && <LoadingState label={t('Đang tải…', 'Loading…')} />}
      {rows?.length === 0 && (
        <EmptyState
          title={t(
            'Chưa có bản ghi. Chọn “Thêm bản ghi” để nhập dữ liệu.',
            'No entries yet. Choose “New entry” to enter data.',
          )}
        />
      )}
      {!!rows?.length && (
        <DataTable
          label={type.name}
          rows={rows}
          rowKey={(row) => row.id}
          columns={[
            {
              key: 'caption',
              header: t('Bản ghi', 'Entry'),
              cell: (row) => (
                <Button
                  className="block w-full truncate text-left font-medium after:absolute after:inset-0"
                  onClick={() => {
                    setSaved(false);
                    setEdit(row);
                  }}
                >
                  {entryCaption(row, true)}
                </Button>
              ),
            },
            {
              key: 'status',
              header: t('Trạng thái', 'Status'),
              className: 'w-32 text-right text-xs',
              cell: (row) => (
                <span className="inline-flex items-center gap-2">
                  {
                    {
                      draft: t('Bản nháp', 'Draft'),
                      published: t('Đã xuất bản', 'Published'),
                      archived: t('Đã lưu trữ', 'Archived'),
                      scheduled: t('Đã lên lịch', 'Scheduled'),
                    }[row.status]
                  }
                  <ChevronRight size={16} />
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  );
}

function CollectionTable({
  types,
  projects,
  root,
  t,
}: {
  types: CollectionDefinition[];
  projects?: Project[];
  root: string;
  t: Translate;
}) {
  const counts = new Map<string, number>();
  for (const project of projects ?? []) {
    for (const id of new Set(project.sources.map((source) => source.collectionId))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  const dates = new Intl.DateTimeFormat(t('vi-VN', 'en-US'), { dateStyle: 'medium' });
  const rows = types.map((type) => ({
    type,
    ...type.summary,
    projectCount: projects ? (counts.get(type.id) ?? 0) : undefined,
  }));
  const updated = (date?: string) => date && <time dateTime={date}>{dates.format(new Date(date))}</time>;

  return (
    <div className="@container">
      <DataTable
        label="Collections"
        rows={rows}
        rowKey={(row) => row.type.id}
        columns={[
          {
            key: 'name',
            header: 'Collection',
            cell: ({ type, entryCount, publishedCount, projectCount, lastUpdatedAt }) => (
              <Link
                to={collectionUrl(root, type)}
                className="flex items-start gap-3 after:absolute after:inset-0 @2xl:items-center"
              >
                {type.kind === 'blog' ? (
                  <Files size={18} className="text-[var(--color-text-muted)]" />
                ) : (
                  <Table2 size={18} className="text-[var(--color-text-muted)]" />
                )}
                <span className="min-w-0 flex-1">
                  <strong className="block truncate font-medium">{type.name}</strong>
                  <span className="mt-1 block text-xs leading-5 whitespace-normal text-[var(--color-text-muted)] @2xl:hidden">
                    {entryCount} {t('bản ghi', entryCount === 1 ? 'entry' : 'entries')} · {publishedCount}{' '}
                    {t('đã xuất bản', 'published')}
                    {projects && (
                      <>
                        {' '}
                        · {projectCount} {t('dự án', projectCount === 1 ? 'project' : 'projects')}
                      </>
                    )}
                    <span className="block">
                      {t('Cập nhật', 'Updated')} {updated(lastUpdatedAt)}
                    </span>
                  </span>
                </span>
              </Link>
            ),
          },
          {
            key: 'entries',
            header: t('Bản ghi', 'Entries'),
            className: 'hidden w-24 text-right tabular-nums @2xl:table-cell',
            cell: (row) => row.entryCount,
          },
          {
            key: 'published',
            header: t('Đã xuất bản', 'Published'),
            className: 'hidden w-28 text-right tabular-nums @2xl:table-cell',
            cell: (row) => row.publishedCount,
          },
          {
            key: 'projects',
            header: t('Dự án', 'Projects'),
            className: projects ? 'hidden w-24 text-right tabular-nums @2xl:table-cell' : 'hidden',
            cell: (row) => row.projectCount,
          },
          {
            key: 'updated',
            header: t('Cập nhật', 'Updated'),
            className: 'hidden w-36 text-right text-[var(--color-text-muted)] @2xl:table-cell',
            cell: (row) => updated(row.lastUpdatedAt),
          },
          {
            key: 'open',
            header: <span className="sr-only">{t('Mở', 'Open')}</span>,
            className: 'w-9 px-2',
            cell: () => <ChevronRight size={16} />,
          },
        ]}
      />
    </div>
  );
}

export default function CollectionsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [creatingBlog, setCreatingBlog] = useState(false);
  const id = params.get('collectionId');
  const create = params.get('new') === '1';
  const overview = !id && !create;
  const library = useLibrary(overview);
  const { root, t, types, setTypes, typeError, projects, projectError, retry } = library;
  const missingSummary = overview && types?.some((type) => !type.summary);
  const selected = types?.find((type) => type.id === id);
  const current = create ? t('Tạo Collection', 'New collection') : selected?.name;
  return (
    <Workspace library={library} current={current}>
      {(typeError || missingSummary || (overview && projectError)) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ErrorState
            message={
              typeError ||
              (missingSummary
                ? t('Thiếu thống kê bản ghi.', 'Entry counts are unavailable.')
                : t('Không tải được số dự án.', 'Could not load project counts.'))
            }
          />
          <Button variant="outline" onClick={retry}>
            {t('Thử lại', 'Retry')}
          </Button>
        </div>
      )}
      {!types && !typeError && <LoadingState label={t('Đang tải…', 'Loading…')} />}
      {types &&
        !missingSummary &&
        (create ? (
          <SchemaBuilder
            targets={types}
            t={t}
            cancel={() => navigate(root)}
            onDone={(type) => {
              setTypes([...types, type]);
              navigate(collectionUrl(root, type), { replace: true });
            }}
          />
        ) : id ? (
          selected?.kind === 'custom' ? (
            <Entries key={id} type={selected} t={t} />
          ) : (
            <ErrorState message={t('Không tìm thấy Collection.', 'Collection not found.')} />
          )
        ) : (
          <>
            <PageHeader
              title="Collections"
              description={
                <>
                  {t('Chọn Collection để quản lý bản ghi. Vào ', 'Manage entries in a collection. Open ')}
                  <Link className="underline underline-offset-4" to={root + '/projects'}>
                    {t('Nguồn dự án', 'Project sources')}
                  </Link>
                  {t(' để chia sẻ dữ liệu.', ' to share data.')}
                </>
              }
            >
              <Button variant="outline" onClick={() => setCreatingBlog(true)}>
                <Plus size={16} />
                {t('Tạo Blog', 'New blog')}
              </Button>
              <Button variant="default" asChild>
                <Link to="?new=1">
                  <Plus size={16} />
                  {t('Tạo Collection', 'New collection')}
                </Link>
              </Button>
            </PageHeader>
            {types.length === 0 ? (
              <EmptyState
                icon={<Table2 />}
                title={t('Tạo Collection đầu tiên', 'Create your first collection')}
                description={t(
                  'Chọn Tạo Blog để viết bài hoặc Tạo Collection để tự chọn trường dữ liệu và nhập bản ghi.',
                  'Choose New blog to write articles or New collection to define fields and add entries.',
                )}
              />
            ) : !projects && !projectError ? (
              <LoadingState label={t('Đang tải dự án…', 'Loading projects…')} />
            ) : (
              <CollectionTable types={types} projects={projects} root={root} t={t} />
            )}
          </>
        ))}
      {creatingBlog && (
        <BlogCollectionModal
          close={() => setCreatingBlog(false)}
          onCreated={(id) => navigate(root + '/blog?collectionId=' + encodeURIComponent(id))}
        />
      )}
    </Workspace>
  );
}
