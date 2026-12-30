import { isBlockDocument } from './blogForm';
import { lazy, Suspense } from 'react';
import { LoadingState } from '../../components/shared/Feedback';
import { BlockDocument } from './BlockDocument';
import { useUIStore } from '../../store/uiStore';
import type { BlogField } from './types';

const Markdown = lazy(async () => ({ default: (await import('@uiw/react-md-editor')).default.Markdown }));

export function BlogFieldValues({ fields, data }: { fields: BlogField[]; data: Record<string, unknown> }) {
  const theme = useUIStore((s) => s.theme);
  const vi = useUIStore((s) => s.language === 'vi');
  return (
    <div className="space-y-10">
      {fields.map((field) => {
        if (!Object.hasOwn(data, field.key)) return null;
        const value = data[field.key];
        if (value == null || value === '') return null;

        if (field.schema.type === 'markdown') {
          if (isBlockDocument(value)) {
            return (
              <div
                key={field.id}
                className="my-6 rounded-lg overflow-hidden border border-[var(--color-border)]"
              >
                <BlockDocument value={value} editable={false} />
              </div>
            );
          }
          return (
            <div key={field.id} data-color-mode={theme} className="prose max-w-none">
              <Suspense fallback={<LoadingState label={vi ? 'Đang tải nội dung…' : 'Loading content…'} />}>
                <Markdown skipHtml source={String(value)} style={{ backgroundColor: 'transparent' }} />
              </Suspense>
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
              <a href={value} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">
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
  );
}
