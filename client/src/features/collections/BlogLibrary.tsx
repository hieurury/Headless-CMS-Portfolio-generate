import { useLibrary } from './useLibrary';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import { getCollection, listEntries, removeCollection, removeEntry } from './blog.service';
import { formError } from './collection.service';
import { PublicFields } from './PublicFields';
import type { BlogCollection, BlogEntry } from './types';
import { Workspace } from './CollectionWorkspace';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable } from '../../components/shared/DataTable';
import { LoadingState, EmptyState, ErrorState } from '../../components/shared/Feedback';

export default function BlogLibrary() {
  const [params] = useSearchParams();
  const collectionId = params.get('collectionId') ?? params.get('type');
  if (!collectionId) return <Navigate to=".." relative="path" replace />;
  return <BlogEntries key={collectionId} collectionId={collectionId} />;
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
      {error && <ErrorState message={error} />}
      {!collection && !error && <LoadingState label={vi ? 'Đang tải…' : 'Loading…'} />}
      {collection && (
        <>
          <PageHeader
            title={collection.name}
            description={
              <>
                Blog · {entries.length} {vi ? 'bài viết' : 'entries'}
              </>
            }
          >
            <Button variant="default" asChild>
              <Link to={'new?collectionId=' + collection.id}>
                <Plus size={16} aria-hidden />
                {vi ? 'Viết bài' : 'New entry'}
              </Link>
            </Button>
          </PageHeader>
          <section className="min-w-0" aria-label={collection.name}>
            <PublicFields collection={collection} vi={vi} />
            {entries.length === 0 && <EmptyState title={vi ? 'Chưa có bài viết.' : 'No entries yet.'} />}
            {entries.length > 0 && (
              <DataTable
                label={collection.name}
                rows={entries}
                rowKey={(entry) => entry.id}
                columns={[
                  {
                    key: 'entry',
                    header: vi ? 'Bài viết' : 'Entry',
                    cell: (entry) => (
                      <Link
                        className="flex after:absolute after:inset-0"
                        to={entry.id + '/edit?collectionId=' + collection.id}
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <strong>{entry.blog.title}</strong>
                          <code className="ml-2 text-xs text-[var(--color-text-muted)]">
                            {entry.blog.slug}
                          </code>
                        </span>
                      </Link>
                    ),
                  },
                  {
                    key: 'status',
                    header: vi ? 'Trạng thái' : 'Status',
                    className: 'w-28 text-right text-xs',
                    cell: (entry) => status[entry.status],
                  },
                  {
                    key: 'delete',
                    header: <span className="sr-only">{vi ? 'Xóa' : 'Delete'}</span>,
                    className: 'w-12 p-1',
                    cell: (entry) => (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="relative"
                        title={(vi ? 'Xóa bài ' : 'Delete entry ') + entry.blog.title}
                        disabled={busy}
                        onClick={() => void confirmRemoval(entry)}
                      >
                        <Trash2 size={16} aria-hidden />
                      </Button>
                    ),
                  },
                ]}
              />
            )}
          </section>
          <div className="mt-6 flex justify-end">
            <Button variant="destructive" disabled={busy} onClick={() => void confirmRemoval()}>
              <Trash2 size={15} aria-hidden />
              {vi ? 'Xóa Collection' : 'Delete collection'}
            </Button>
          </div>
        </>
      )}
    </Workspace>
  );
}
