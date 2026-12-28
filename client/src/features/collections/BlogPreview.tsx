import { BlogFieldValues } from './BlogFieldValues';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import type { BlogEntry, BlogCollection } from './types';

export function BlogPreview({
  collection,
  entry,
  editPath,
}: {
  collection: BlogCollection;
  entry: BlogEntry;
  editPath: string;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Preview toolbar */}
      <div className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur-md">
        <div className="container-max mx-auto px-6 h-14 flex items-center gap-4">
          <Link
            to={editPath}
            className="flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            <ArrowLeft size={14} /> {vi ? 'Quay lại' : 'Back to edit'}
          </Link>
          <div className="w-px h-4 bg-[var(--color-border)]" />
          <span className="text-sm text-[var(--color-text-muted)]">
            {vi ? 'Xem trước' : 'Preview'} ·{' '}
            <span className="text-[var(--color-text)] font-medium">{entry.blog.title}</span>
          </span>
          <div className="w-px h-4 bg-[var(--color-border)]" />
          <span className="text-xs text-[var(--color-text-muted)] bg-[var(--color-surface-2)] px-2 py-1 rounded-md capitalize">
            {entry.status}
          </span>
        </div>
      </div>

      {/* Entry content */}
      <main className="pt-24 pb-20 container-max mx-auto px-6 max-w-4xl">
        {entry.blog.coverImage && (
          <div className="w-full h-[400px] rounded-2xl overflow-hidden mb-8 border border-[var(--color-border)]">
            <img src={entry.blog.coverImage} alt={entry.blog.title} className="w-full h-full object-cover" />
          </div>
        )}

        <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">{entry.blog.title}</h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-text-muted)] mb-10">
          {entry.createdAt && (
            <div className="flex items-center gap-1.5">
              <Calendar size={14} />
              {new Date(entry.createdAt).toLocaleDateString()}
            </div>
          )}
          {entry.blog.tags && entry.blog.tags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Tag size={14} />
              {entry.blog.tags.join(', ')}
            </div>
          )}
        </div>

        <BlogFieldValues fields={collection.fields} data={entry.data} />
      </main>
    </div>
  );
}
