import { useId, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Input, SegmentedControl, Button } from '../../components/ui';

const MAX_LENGTH = 80;

export function TemplateNameForm({
  vi,
  selectionCount,
  canSavePage,
  busy,
  onSave,
  error,
}: {
  vi: boolean;
  selectionCount: number;
  canSavePage: boolean;
  busy: boolean;
  onSave: (name: string, kind: 'page' | 'blocks') => void;
  error?: string;
}) {
  const id = useId();
  const canSaveBlocks = selectionCount > 0;
  const [name, setName] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [selectedKind, setSelectedKind] = useState<'page' | 'blocks'>(canSaveBlocks ? 'blocks' : 'page');

  const kind: 'page' | 'blocks' =
    selectedKind === 'blocks' && !canSaveBlocks
      ? 'page'
      : selectedKind === 'page' && !canSavePage && canSaveBlocks
        ? 'blocks'
        : selectedKind;

  const trimmed = name.trim();
  const canSaveScope = kind === 'page' ? canSavePage : canSaveBlocks;
  const validationError =
    (attempted || name.length > 0) && !trimmed
      ? vi
        ? 'Vui lòng nhập tên mẫu.'
        : 'Please enter a template name.'
      : undefined;
  const alertMessage = error || validationError;
  const canSubmit = !busy && canSaveScope && trimmed.length > 0 && trimmed.length <= MAX_LENGTH;

  const blocksLabel = vi
    ? canSaveBlocks
      ? `${selectionCount} khối đã chọn`
      : 'Khối đã chọn'
    : selectionCount === 1
      ? '1 selected block'
      : canSaveBlocks
        ? `${selectionCount} selected blocks`
        : 'Selected blocks';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    if (canSubmit) onSave(trimmed, kind);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 text-[var(--color-text)]">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="text-xs font-medium text-[var(--color-text)]">
            {vi ? 'Tên mẫu' : 'Template name'}
          </label>
          <span className="tabular-nums text-[11px] text-[var(--color-text-muted)]">
            {name.length}/{MAX_LENGTH}
          </span>
        </div>
        <Input
          id={id}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_LENGTH}
          autoFocus
          disabled={busy}
          placeholder={vi ? 'Ví dụ, Giới thiệu dự án' : 'Project introduction'}
          aria-invalid={Boolean(alertMessage)}
          aria-describedby={alertMessage ? `${id}-note ${id}-error` : `${id}-note`}
        />
      </div>

      <SegmentedControl
        label={vi ? 'Phạm vi lưu' : 'Save scope'}
        value={kind}
        onValueChange={(value) => {
          if (value === 'page' || value === 'blocks') setSelectedKind(value);
        }}
        options={[
          { value: 'page', label: vi ? 'Cả trang' : 'Whole page', disabled: !canSavePage || busy },
          { value: 'blocks', label: blocksLabel, disabled: !canSaveBlocks || busy },
        ]}
      />

      <p
        id={`${id}-note`}
        className="rounded-md bg-[var(--color-surface-2)] px-3 py-2 text-xs leading-relaxed text-[var(--color-text-muted)]"
      >
        {vi
          ? 'Mẫu giữ bố cục và nội dung tĩnh. Thành phần chung sẽ tách thành khối riêng. Các trường gắn với dữ liệu sẽ để trống, không sao chép quyền truy cập.'
          : 'Keeps static content and layout. Shared components become independent blocks. Bound fields are cleared and source permissions are excluded.'}
      </p>

      {alertMessage && (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {alertMessage}
        </p>
      )}

      <div className="flex justify-end border-t border-[var(--color-border)] pt-3">
        <Button
          type="submit"
          disabled={!canSubmit}
          aria-busy={busy}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-4 bg-[var(--color-text)] text-[var(--color-bg)] font-medium disabled:opacity-50"
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {busy ? (vi ? 'Đang lưu...' : 'Saving...') : vi ? 'Lưu mẫu' : 'Save template'}
        </Button>
      </div>
    </form>
  );
}
