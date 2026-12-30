import { useState } from 'react';
import { Button, Checkbox } from '../../components/ui';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { savePublicFields } from './blog.service';
import type { BlogCollection } from './types';

export function PublicFields({ collection, vi }: { collection: BlogCollection; vi: boolean }) {
  const [ids, setIds] = useState(() =>
    collection.fields.filter((f) => collection.blog.publicFieldIds.includes(f.id)).map((f) => f.id),
  );
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedIds, setSavedIds] = useState(ids);
  const busy = status === 'saving';
  const dirty = ids.length !== savedIds.length || ids.some((id) => !savedIds.includes(id));
  const guard = useUnsavedChanges({ dirty, busy });
  if (!collection.fields.length) return null;
  const submit = async () => {
    setStatus('saving');
    try {
      await savePublicFields(collection.id, ids);
      setSavedIds(ids);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };
  return (
    <details className="my-4 rounded-lg border border-[var(--color-border)] px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium">
        {vi ? 'Trường công khai' : 'Public fields'} · {collection.name}
      </summary>
      <p className="my-3 text-[var(--color-text-muted)]">
        {vi
          ? 'Website cũ dùng danh sách này. Dự án đã cấu hình nguồn chỉ được đọc các trường được chọn ở cả hai nơi. Bỏ chọn để thu hồi trên mọi website.'
          : 'Legacy sites use these fields. Configured projects need a grant here and in their source. Clear a field to revoke access everywhere.'}
      </p>
      <fieldset disabled={busy} className="flex flex-wrap gap-4">
        {collection.fields.map((field) => {
          const duplicate = collection.fields.some(
            (other) => other.key === field.key && other.id !== field.id,
          );
          return (
            <label key={field.id} className="inline-flex items-center gap-2">
              <Checkbox
                label={field.label}
                disabled={duplicate}
                checked={ids.includes(field.id)}
                onCheckedChange={(checked) => {
                  setIds((previous) =>
                    checked ? [...previous, field.id] : previous.filter((id) => id !== field.id),
                  );
                  setStatus('idle');
                }}
              />
              {field.label} <code className="text-xs">{field.key}</code>
              {duplicate && (vi ? 'Trùng tên, đã ẩn' : 'Duplicate key, hidden')}
            </label>
          );
        })}
      </fieldset>
      <div className="mt-4 flex items-center gap-3">
        <Button
          type="button"
          disabled={busy}
          onClick={submit}
          className="rounded-md bg-[var(--color-text)] px-3 py-1.5 text-[var(--color-bg)] disabled:opacity-50"
        >
          {vi ? 'Lưu quyền hiển thị' : 'Save visibility'}
        </Button>
        <span role="status">
          {status === 'saved' && (vi ? 'Đã lưu' : 'Saved')}
          {status === 'error' &&
            (vi ? 'Không lưu được. Vui lòng tải lại trang.' : 'Could not save. Reload the page.')}
        </span>
      </div>
      {guard.dialog}
    </details>
  );
}
