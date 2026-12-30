import { useState, type FormEvent } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { Button, Dialog, IconButton, Input, ScrollArea, Select } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { createBlog } from './blog.service';
import { formError } from './collection.service';

type Field = { id: string; key: string; label: string; type: string; options: string };

export function BlogCollectionModal({
  onCreated,
  close,
}: {
  onCreated: (id: string) => void;
  close: () => void;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const title = vi ? 'Tạo Collection Blog' : 'New Blog collection';
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const guard = useUnsavedChanges({ dirty: !!(name || description || fields.length), busy, onClose: close });
  const [error, setError] = useState('');
  const options = [
    { value: 'text', label: vi ? 'Văn bản' : 'Text' },
    { value: 'textarea', label: vi ? 'Đoạn văn' : 'Long text' },
    { value: 'markdown', label: 'Markdown' },
    { value: 'number', label: vi ? 'Số' : 'Number' },
    { value: 'url', label: 'URL' },
    { value: 'date', label: vi ? 'Ngày' : 'Date' },
    { value: 'select', label: vi ? 'Danh sách' : 'Select' },
    { value: 'image', label: vi ? 'Ảnh' : 'Image' },
  ];
  function update(id: string, change: Partial<Field>) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...change } : f)));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const schema = fields.map(({ key, label, type, options }) => ({
        key: key.trim().replace(/\s+/g, '_').toLowerCase(),
        label: label.trim(),
        schema: {
          type,
          options:
            type === 'select'
              ? [
                  ...new Set(
                    options
                      .split(',')
                      .map((option) => option.trim())
                      .filter(Boolean),
                  ),
                ]
              : undefined,
        },
      }));
      if (schema.some((f) => !f.key || !f.label || f.schema.options?.length === 0))
        throw new Error(vi ? 'Vui lòng điền đầy đủ các trường.' : 'Please complete every field.');
      if (new Set(schema.map((f) => f.key)).size !== schema.length)
        throw new Error(vi ? 'Khóa của mỗi trường phải khác nhau.' : 'Each field needs a unique key.');
      const created = await createBlog(name.trim(), description.trim(), schema);
      guard.afterSave(() => onCreated(created.id));
      close();
    } catch (err) {
      setError(formError(err).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title={title} onClose={guard.requestClose} busy={busy} className="w-[540px]">
      <form onSubmit={submit} className="flex max-h-[90dvh] flex-col text-sm">
        <header className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <h2 className="font-semibold text-base">{title}</h2>
          <IconButton title={vi ? 'Đóng' : 'Close'} onClick={guard.requestClose} disabled={busy}>
            <X size={16} />
          </IconButton>
        </header>
        <ScrollArea viewportClassName="max-h-[60dvh]">
          <fieldset disabled={busy} className="space-y-4 px-5 py-4">
            <label className="grid gap-1.5">
              {vi ? 'Tên Collection' : 'Collection name'}
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="grid gap-1.5">
              {vi ? 'Mô tả (không bắt buộc)' : 'Description (optional)'}
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="flex items-center justify-between gap-2">
              <h3>{vi ? 'Trường tùy chỉnh' : 'Custom fields'}</h3>
              <Button
                className="flex items-center gap-1 px-2 py-1 text-xs hover:bg-[var(--color-surface-2)] rounded"
                onClick={() =>
                  setFields([
                    ...fields,
                    { id: crypto.randomUUID(), key: '', label: '', type: 'text', options: '' },
                  ])
                }
              >
                <Plus size={14} /> {vi ? 'Thêm trường' : 'Add field'}
              </Button>
            </div>
            {fields.map((field, i) => (
              <fieldset
                key={field.id}
                className="flex items-start gap-1 border-t border-[var(--color-border)] pt-3 text-xs"
              >
                <legend className="sr-only">
                  {vi ? 'Trường' : 'Field'} {i + 1}
                </legend>
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                  <label className="grid gap-1">
                    {vi ? 'Nhãn' : 'Label'}
                    <Input
                      required
                      value={field.label}
                      onChange={(e) => update(field.id, { label: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1">
                    {vi ? 'Khóa' : 'Key'}
                    <Input
                      required
                      value={field.key}
                      onChange={(e) => update(field.id, { key: e.target.value })}
                    />
                  </label>
                  <div className="grid gap-1">
                    {vi ? 'Kiểu dữ liệu' : 'Type'}
                    <Select
                      label={vi ? 'Kiểu dữ liệu' : 'Type'}
                      disabled={busy}
                      value={field.type}
                      options={options}
                      onValueChange={(type) => update(field.id, { type })}
                    />
                  </div>
                  {field.type === 'select' && (
                    <label className="grid gap-1">
                      {vi ? 'Lựa chọn' : 'Options'}
                      <Input
                        required
                        placeholder="A, B, C"
                        value={field.options}
                        onChange={(e) => update(field.id, { options: e.target.value })}
                      />
                    </label>
                  )}
                </div>
                <IconButton
                  title={(vi ? 'Xóa trường ' : 'Remove field ') + (i + 1)}
                  onClick={() => setFields(fields.filter((f) => f.id !== field.id))}
                >
                  <X size={14} />
                </IconButton>
              </fieldset>
            ))}
          </fieldset>
        </ScrollArea>
        {error && (
          <p role="alert" className="px-5 pb-2 text-sm text-red-500">
            {error}
          </p>
        )}
        <footer className="flex justify-end gap-2 border-t border-[var(--color-border)] px-5 py-3">
          <Button onClick={guard.requestClose} disabled={busy} className="px-4 py-2">
            {vi ? 'Hủy' : 'Cancel'}
          </Button>
          <Button
            type="submit"
            disabled={busy || !name.trim()}
            className="inline-flex items-center gap-2 bg-[var(--color-text)] text-[var(--color-bg)] rounded px-4 py-2 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            {vi ? 'Tạo Collection' : 'Create collection'}
          </Button>
        </footer>
      </form>
      {guard.dialog}
    </Dialog>
  );
}
