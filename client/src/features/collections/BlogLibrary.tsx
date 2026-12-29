import { useLibrary } from './useLibrary';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Button, TooltipProvider } from '../../components/ui';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import { getCollection, listEntries, removeCollection, removeEntry } from './blog.service';
import { formError } from './collection.service';
import { PublicFields } from './PublicFields';
import type { BlogCollection, BlogEntry } from './types';
import {
  Workspace,
  primary,
  rowStyle,
  headerStyle,
  titleStyle,
  iconStyle,
  muted,
} from './CollectionWorkspace';

export default function BlogLibrary() {
  const [params] = useSearchParams();
  const collectionId = params.get('collectionId') ?? params.get('type');
  if (!collectionId) return <Navigate to=".." relative="path" replace />;
  return (
    <TooltipProvider>
      <BlogEntries key={collectionId} collectionId={collectionId} />
    </TooltipProvider>
  );
}

function BlogEntries({ collectionId }: { collectionId: string }) {
  const navigate = useNavigate();
  const library = useLibrary();
  const vi = useUIStore((s) => s.language === 'vi');
  const showConfirm = useAlertStore((s) => s.showConfirm);
  const [collection, setCollection] = useState<BlogCollection>();
  const [entries, setEntries] = useState<BlogEntry[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const status = vi
    ? {
        draft: 'Bản nháp',
        published: 'Đã xuất bản',
        archived: 'Đã lưu trữ',
        scheduled: 'Đã hẹn giờ',
      }
    : { draft: 'Draft', published: 'Published', archived: 'Archived', scheduled: 'Scheduled' };

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getCollection(collectionId, signal), listEntries(collectionId, signal)])
      .then(([definition, rows]) => {
        if (signal.aborted) return;
        setCollection(definition);
        setEntries(rows);
      })
      .catch((reason) => {
        if (!signal.aborted) setError(formError(reason).message);
      });
    return () => controller.abort();
  }, [collectionId]);

  async function confirmRemoval(entry?: BlogEntry) {
    if (!collection || busy) return;
    const question = entry
      ? vi
        ? `Xóa vĩnh viễn bài “${entry.blog.title}” khỏi tài khoản và mọi website sử dụng bài này?`
        : `Permanently delete “${entry.blog.title}” from your account and every site using it?`
      : vi
        ? `Xóa vĩnh viễn Collection “${collection.name}” và toàn bộ ${entries.length} bài viết? Mọi website dùng dữ liệu này sẽ mất quyền truy cập.`
        : `Permanently delete “${collection.name}” and all its entries (${entries.length})? Every connected site will lose access to this content.`;
    if (!(await showConfirm(question))) return;
    setBusy(true);
    setError('');
    try {
      if (entry) {
        await removeEntry(collection.id, entry.id);
        setEntries((previous) => previous.filter((row) => row.id !== entry.id));
      } else {
        await removeCollection(collection.id);
        navigate('..', { relative: 'path', replace: true });
      }
    } catch (reason) {
      setError(formError(reason).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Workspace library={library} current={collection?.name}>
      {error && <p role="alert">{error}</p>}
      {!collection && !error && <p role="status">{vi ? 'Đang tải…' : 'Loading…'}</p>}
      {collection && (
        <>
          <div className={headerStyle}>
            <div>
              <h1 className={titleStyle}>{collection.name}</h1>
              <p>
                Blog · {entries.length} {vi ? 'bài viết' : 'entries'}
              </p>
            </div>
            <Link className={primary} to={'new?collectionId=' + collection.id}>
              <Plus size={16} aria-hidden />
              {vi ? 'Viết bài' : 'New entry'}
            </Link>
          </div>
          <section className="min-w-0" aria-label={collection.name}>
            <PublicFields collection={collection} vi={vi} />
            {entries.length === 0 && <p className={muted}>{vi ? 'Chưa có bài viết.' : 'No entries yet.'}</p>}
            {entries.map((entry) => (
              <div className="flex items-center gap-2" key={entry.id}>
                <Link className={rowStyle} to={entry.id + '/edit?collectionId=' + collection.id}>
                  <span className="min-w-0 flex-1 truncate">
                    <strong>{entry.blog.title}</strong>
                    <code className={'ml-2 text-xs ' + muted}>{entry.blog.slug}</code>
                  </span>
                  <small>{status[entry.status]}</small>
                  <ChevronRight size={16} aria-hidden />
                </Link>
                <Button
                  className={iconStyle}
                  title={(vi ? 'Xóa bài ' : 'Delete entry ') + entry.blog.title}
                  disabled={busy}
                  onClick={() => void confirmRemoval(entry)}
                >
                  <Trash2 size={16} aria-hidden />
                </Button>
              </div>
            ))}
          </section>
          <div className="mt-6 flex justify-end">
            <Button
              className="flex min-h-10 items-center gap-2 text-[var(--color-error)]"
              disabled={busy}
              onClick={() => void confirmRemoval()}
            >
              <Trash2 size={15} aria-hidden />
              {vi ? 'Xóa Collection' : 'Delete collection'}
            </Button>
          </div>
        </>
      )}
    </Workspace>
  );
}
