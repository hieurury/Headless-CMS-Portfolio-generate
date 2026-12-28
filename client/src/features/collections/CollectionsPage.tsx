import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Database, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, TooltipProvider } from '../../components/ui';
import { BlogCollectionModal } from './BlogCollectionModal';
import { useUIStore } from '../../store/uiStore';
import { collections, formError, type CustomCollection } from './collection.service';
import { entryCaption, type Translate } from './formValues';
import type { CollectionDefinition, Entry } from './types';
import { EntryForm } from './EntryForm';
import { SchemaBuilder } from './SchemaBuilder';
import './collections.css';

function Entries({ type, t, back }: { type: CustomCollection; t: Translate; back: () => void }) {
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
            edit === 'new'
              ? [row, ...previous!]
              : previous!.map((item) => (item.id === row.id ? row : item)),
          );
          setEdit(undefined);
          setSaved(true);
        }}
      />
    );
  return (
    <>
      <Button type="button" onClick={back} className="cf-link">
        <ArrowLeft size={15} />
        Collections
      </Button>
      <div className="cf-heading">
        <div>
          <h2>{type.name}</h2>
          <p>{type.fields.map((f) => f.label).join(' · ')}</p>
        </div>
        <Button
          className="cf-primary"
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
        <p className="cf-empty">
          {t(
            'Chưa có bản ghi. Chọn “Thêm bản ghi” để nhập dữ liệu.',
            'No entries yet. Choose “New entry” to enter data.',
          )}
        </p>
      )}
      {rows?.map((row) => (
        <Button
          className="cf-list"
          key={row.id}
          onClick={() => {
            setSaved(false);
            setEdit(row);
          }}
        >
          <span>
            <strong>{entryCaption(row)}</strong>
            <code>{row.id}</code>
          </span>
          <small>{row.status}</small>
          <ChevronRight size={16} />
        </Button>
      ))}
    </>
  );
}

export default function CollectionsPage() {
  const navigate = useNavigate();
  const [creatingBlog, setCreatingBlog] = useState(false);
  const language = useUIStore((s) => s.language);
  const t: Translate = (vi, en) => (language === 'vi' ? vi : en);
  const [all, setAll] = useState<CollectionDefinition[]>();
  const [selected, setSelected] = useState<CustomCollection | 'create'>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    collections
      .list()
      .then((result) => {
        if (active) setAll(result);
      })
      .catch((err) => {
        if (active) setError(formError(err).message);
      });
    return () => {
      active = false;
    };
  }, []);
  const blogUrl = (id: string) => 'blog?collectionId=' + encodeURIComponent(id);
  return (
    <main className="cf-page">
      <div className="cf-wrap">
        <Link to=".." relative="path" className="cf-link">
          <ArrowLeft size={15} />
          {t('Bảng điều khiển', 'Dashboard')}
        </Link>
        <div className="cf-heading">
          <h1>
            <Database size={22} />
            Collections
          </h1>
          {!selected && (
            <div className="flex flex-wrap gap-2">
              <Button disabled={!all} onClick={() => setCreatingBlog(true)}>
                <Plus size={16} aria-hidden />
                {t('Tạo Blog', 'New blog')}
              </Button>
              <Button className="cf-primary" disabled={!all} onClick={() => setSelected('create')}>
                <Plus size={16} aria-hidden />
                {t('Tạo Collection', 'New collection')}
              </Button>
            </div>
          )}
        </div>
        {!selected && (
          <nav className="cf-links">
            <Link to="projects">
              {t('Nguồn dữ liệu Project', 'Project sources')} <ChevronRight size={15} />
            </Link>
          </nav>
        )}
        <section className="cf-panel">
          {error && <p role="alert">{error}</p>}
          {!all && !error && <p>{t('Đang tải…', 'Loading…')}</p>}
          {selected === 'create' && all && (
            <SchemaBuilder
              targets={all}
              t={t}
              cancel={() => setSelected(undefined)}
              onDone={(type) => {
                setAll([...all, type]);
                setSelected(type);
              }}
            />
          )}
          {selected && selected !== 'create' && (
            <Entries type={selected} t={t} back={() => setSelected(undefined)} />
          )}
          {!selected && all && (
            <>
              <p>
                {t(
                  'Mỗi Collection có thể được kết nối với nhiều Project.',
                  'Each collection can be connected to multiple projects.',
                )}
              </p>
              {all.length === 0 && (
                <div className="cf-empty">
                  <h2>{t('Tạo Collection đầu tiên', 'Create your first collection')}</h2>
                  <p>
                    {t(
                      'Đặt tên, định nghĩa các trường và nhập dữ liệu bằng biểu mẫu được tạo tự động.',
                      'Define fields and enter data using the generated form.',
                    )}
                  </p>
                </div>
              )}
              {all.map((type) =>
                type.kind === 'blog' ? (
                  <Link key={type.id} to={blogUrl(type.id)} className="cf-list">
                    <span>
                      <strong>{type.name}</strong>
                      <code>{type.blog.slug}</code>
                    </span>
                    <small>Blog</small>
                    <ChevronRight size={16} aria-hidden />
                  </Link>
                ) : (
                  <Button key={type.id} className="cf-list" onClick={() => setSelected(type)}>
                    <span>
                      <strong>{type.name}</strong>
                      <code>{type.fields.map((f) => f.key).join(' · ')}</code>
                    </span>
                    <small>
                      {type.fields.length} {t('trường', 'fields')}
                    </small>
                    <ChevronRight size={16} />
                  </Button>
                ),
              )}
            </>
          )}
        </section>
      </div>
      {creatingBlog && (
        <TooltipProvider>
          <BlogCollectionModal
            close={() => setCreatingBlog(false)}
            onCreated={(id) => navigate(blogUrl(id))}
          />
        </TooltipProvider>
      )}
    </main>
  );
}
