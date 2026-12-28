import { isBlockDocument } from './blogForm';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';
import MDEditor from '@uiw/react-md-editor';
import MyEditor from '../../pages/editor/components/BlockNote';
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
  const theme = useUIStore((s) => s.theme);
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

        {/* Dynamic Fields */}
        <div className="space-y-10">
          {collection.fields.map((field) => {
            const value = entry.data[field.key];
            if (value == null || value === '') return null;

            if (field.schema.type === 'markdown') {
              if (isBlockDocument(value)) {
                return (
                  <div
                    key={field.id}
                    className="my-6 rounded-lg overflow-hidden border border-[var(--color-border)]"
                  >
                    <MyEditor value={value} editable={false} />
                  </div>
                );
              }
              return (
                <div key={field.id} data-color-mode={theme} className="prose max-w-none">
                  <MDEditor.Markdown
                    skipHtml
                    source={String(value)}
                    style={{ backgroundColor: 'transparent' }}
                  />
                </div>
              );
            }

            if (field.schema.type === 'image' && typeof value === 'string') {
              return (
                <div key={field.id} className="my-6">
                  <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">
                    {field.label}
                  </p>
                  <img
                    src={value}
                    alt={field.label}
                    className="rounded-xl border border-[var(--color-border)] max-w-full"
                  />
                </div>
              );
            }

            if (field.schema.type === 'url' && typeof value === 'string' && /^https?:\/\//i.test(value)) {
              return (
                <div key={field.id} className="my-4">
                  <span className="text-sm font-semibold text-[var(--color-text-muted)] mr-2">
                    {field.label}:
                  </span>
                  <a
                    href={value}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline"
                  >
                    {value}
                  </a>
                </div>
              );
            }

            return (
              <div key={field.id} className="my-4 flex flex-col gap-1">
                <span className="text-sm font-semibold text-[var(--color-text-muted)]">{field.label}:</span>
                <span className="text-[var(--color-text)]">{String(value)}</span>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
