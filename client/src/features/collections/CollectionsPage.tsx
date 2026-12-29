import { useLibrary, collectionUrl } from './useLibrary';
import { useEffect, useState } from 'react';
import { ChevronRight, Files, Table2, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui';
import { BlogCollectionModal } from './BlogCollectionModal';
import { Workspace, action, primary, rowStyle, titleStyle, headerStyle, muted } from './CollectionWorkspace';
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
      <div className={headerStyle}>
        <div>
          <h1 className={titleStyle}>{type.name}</h1>
          <p className={'mt-2 wrap-anywhere ' + muted}>{type.fields.map((f) => f.label).join(' · ')}</p>
        </div>
        <Button
          className={primary}
          disabled={!rows}
          onClick={() => {
            setSaved(false);
            setEdit('new');
          }}
        >
          <Plus size={16} />
          {t('Thêm bản ghi', 'New entry')}
        </Button>
      </div>
      {saved && <p role="status">{t('Đã lưu bản ghi.', 'Entry saved.')}</p>}
      {error && <p role="alert">{error}</p>}
      {!rows && !error && <p>{t('Đang tải…', 'Loading…')}</p>}
      {rows?.length === 0 && (
        <p className={'py-12 text-center ' + muted}>
          {t(
            'Chưa có bản ghi. Chọn “Thêm bản ghi” để nhập dữ liệu.',
            'No entries yet. Choose “New entry” to enter data.',
          )}
        </p>
      )}
      {rows?.map((row) => (
        <Button
          className={rowStyle}
          key={row.id}
          onClick={() => {
            setSaved(false);
            setEdit(row);
          }}
        >
          <span className="flex-1 truncate">
            <strong className="font-medium">{entryCaption(row, true)}</strong>
          </span>
          <small>
            {
              {
                draft: t('Bản nháp', 'Draft'),
                published: t('Đã xuất bản', 'Published'),
                archived: t('Đã lưu trữ', 'Archived'),
                scheduled: t('Đã lên lịch', 'Scheduled'),
              }[row.status]
            }
          </small>
          <ChevronRight size={16} />
        </Button>
      ))}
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
      {typeError && <p role="alert">{typeError}</p>}
      {!types && !typeError && <p role="status">{t('Đang tải…', 'Loading…')}</p>}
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
            <p role="alert">{t('Không tìm thấy Collection.', 'Collection not found.')}</p>
          )
        ) : (
          <>
            <div className={headerStyle}>
              <h1 className={titleStyle}>Collections</h1>
              <div className="flex flex-wrap gap-2">
                <Button className={action} onClick={() => setCreatingBlog(true)}>
                  <Plus size={16} />
                  {t('Tạo Blog', 'New blog')}
                </Button>
                <Link className={primary} to="?new=1">
                  <Plus size={16} />
                  {t('Tạo Collection', 'New collection')}
                </Link>
              </div>
            </div>
            <p className={'mb-7 ' + muted}>
              {t(
                'Chọn Collection để quản lý bản ghi. Chọn dự án trong Nguồn dự án để cấp quyền đọc.',
                'Open a collection to manage entries. Choose a project under Project sources to manage access.',
              )}
            </p>
            {types.length === 0 ? (
              <p className="border-t border-[var(--color-border)] py-10">
                {t(
                  'Tạo Collection đầu tiên để thêm trường và nhập dữ liệu.',
                  'Create your first collection to define fields and add entries.',
                )}
              </p>
            ) : (
              <div>
                <div
                  className={
                    'grid grid-cols-[1fr_64px_16px] items-center gap-3 border-b border-[var(--color-border-hover)] px-3 pb-3 text-xs sm:grid-cols-[1fr_80px_90px_16px] ' +
                    muted
                  }
                >
                  <span>{t('Tên Collection', 'Collection')}</span>
                  <span className="text-right">{t('Số trường', 'Fields')}</span>
                  <span className="hidden text-right sm:block">{t('Dự án', 'Projects')}</span>
                </div>
                {types.map((type) => (
                  <Link to={collectionUrl(root, type)} key={type.id} className={rowStyle}>
                    {type.kind === 'blog' ? (
                      <Files size={18} className={muted} />
                    ) : (
                      <Table2 size={18} className={muted} />
                    )}
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate font-medium">{type.name}</strong>
                      <span className={'mt-1 block truncate text-xs ' + muted}>
                        {type.kind === 'blog'
                          ? 'Blog · /' + type.blog.slug
                          : type.fields.map((f) => f.key).join(' · ')}
                      </span>
                    </span>
                    <span className="w-16 text-right tabular-nums sm:w-20">{type.fields.length}</span>
                    <span className="hidden w-[90px] text-right tabular-nums sm:block">
                      {projects?.filter((p) => p.sources.some((source) => source.collectionId === type.id))
                        .length ?? '—'}
                    </span>
                    <ChevronRight className={muted} size={16} />
                  </Link>
                ))}
              </div>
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
