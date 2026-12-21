import { useState } from 'react';
import { usePostStore } from '../posts/postStore';
import type { PostType } from './types';

export function PublicFields({ type, vi }: { type: PostType; vi: boolean }) {
  const save = usePostStore((state) => state.setPublicFields);
  const [ids, setIds] = useState(() =>
    type.customFieldsSchema.filter((f) => type.publicFieldIds?.includes(f._id)).map((f) => f._id),
  );
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  if (!type.customFieldsSchema.length) return null;
  const busy = status === 'saving';
  const submit = async () => {
    setStatus('saving');
    try {
      await save(type._id, ids);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };
  return (
    <details className="my-4 rounded-lg border border-[var(--color-border)] px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium">
        {vi ? 'Trường công khai' : 'Public fields'} · {type.name}
      </summary>
      <p className="my-3 text-[var(--color-text-muted)]">
        {vi
          ? 'Website cũ dùng danh sách này. Project đã cấu hình nguồn chỉ được đọc các trường được chọn ở cả hai nơi. Bỏ chọn để thu hồi trên mọi website.'
          : 'Legacy sites use these fields. Configured projects need a grant here and in their source. Clear a field to revoke access everywhere.'}
      </p>
      <fieldset disabled={busy} className="flex flex-wrap gap-4">
        {type.customFieldsSchema.map((field) => {
          const duplicate = type.customFieldsSchema.some(
            (other) => other.name === field.name && other._id !== field._id,
          );
          return (
            <label key={field._id} className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                disabled={duplicate}
                checked={ids.includes(field._id)}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setIds((previous) =>
                    checked ? [...previous, field._id] : previous.filter((id) => id !== field._id),
                  );
                  setStatus('idle');
                }}
              />
              {field.label} <code className="text-xs">{field.name}</code>
              {duplicate && (vi ? 'Trùng tên, đã ẩn' : 'Duplicate key, hidden')}
            </label>
          );
        })}
      </fieldset>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="rounded-md bg-[var(--color-text)] px-3 py-1.5 text-[var(--color-bg)] disabled:opacity-50"
        >
          {vi ? 'Lưu quyền hiển thị' : 'Save visibility'}
        </button>
        <span role="status">
          {status === 'saved' && (vi ? 'Đã lưu' : 'Saved')}
          {status === 'error' &&
            (vi ? 'Không lưu được. Vui lòng tải lại trang.' : 'Could not save. Reload the page.')}
        </span>
      </div>
    </details>
  );
}
