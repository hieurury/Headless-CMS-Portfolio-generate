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
import type { Entry } from './types';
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

export default function CollectionsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [creatingBlog, setCreatingBlog] = useState(false);
  const library = useLibrary();
  const { root, t, types, setTypes, typeError, projects } = library;
  const id = params.get('collectionId');
  const create = params.get('new') === '1';
  const selected = types?.find((type) => type.id === id);
  const current = create ? t('Tạo Collection', 'New collection') : selected?.name;
  return (
    <Workspace library={library} current={current}>
      {typeError && <ErrorState message={typeError} />}
      {!types && !typeError && <LoadingState label={t('Đang tải…', 'Loading…')} />}
      {types &&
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
              description={t(
                'Chọn Collection để quản lý bản ghi. Chọn dự án trong Nguồn dự án để cấp quyền đọc.',
                'Open a collection to manage entries. Choose a project under Project sources to manage access.',
              )}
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
                title={t(
                  'Tạo Collection đầu tiên để thêm trường và nhập dữ liệu.',
                  'Create your first collection to define fields and add entries.',
                )}
              />
            ) : (
              <DataTable
                label="Collections"
                rows={types}
                rowKey={(type) => type.id}
                columns={[
                  {
                    key: 'name',
                    header: t('Tên Collection', 'Collection'),
                    cell: (type) => (
                      <Link
                        to={collectionUrl(root, type)}
                        className="flex items-center gap-3 after:absolute after:inset-0"
                      >
                        {type.kind === 'blog' ? (
                          <Files size={18} className="text-[var(--color-text-muted)]" />
                        ) : (
                          <Table2 size={18} className="text-[var(--color-text-muted)]" />
                        )}
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate font-medium">{type.name}</strong>
                          <span className="mt-1 block truncate text-xs text-[var(--color-text-muted)]">
                            {type.kind === 'blog'
                              ? 'Blog · /' + type.blog.slug
                              : type.fields.map((f) => f.key).join(' · ')}
                          </span>
                        </span>
                      </Link>
                    ),
                  },
                  {
                    key: 'fields',
                    header: t('Số trường', 'Fields'),
                    className: 'w-24 text-right tabular-nums',
                    cell: (type) => type.fields.length,
                  },
                  {
                    key: 'projects',
                    header: t('Dự án', 'Projects'),
                    className: 'hidden w-28 text-right tabular-nums sm:table-cell',
                    cell: (type) =>
                      projects?.filter((p) => p.sources.some((source) => source.collectionId === type.id))
                        .length ?? '—',
                  },
                  {
                    key: 'open',
                    header: <span className="sr-only">{t('Mở', 'Open')}</span>,
                    className: 'w-9 px-2',
                    cell: () => <ChevronRight size={16} />,
                  },
                ]}
              />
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
