import { useRef, useState } from 'react';
import { FileImage, Loader2, X } from 'lucide-react';
import { Button, IconButton, Input, Select, Switch, Textarea } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import MyEditor from '../../pages/editor/components/BlockNote';
import { uploadService } from '../media/upload.service';
import { isBlockDocument } from './blogForm';
import type { BlogField } from './types';

interface UploadProps {
  fieldId: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploading: (busy: boolean) => void;
}
export function BlogImage({ fieldId, label, value, onChange, onUploading }: UploadProps) {
  const vi = useUIStore((s) => s.language === 'vi');
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function upload(file: File) {
    if (uploading) return;
    setUploading(true);
    onUploading(true);
    setFailed(false);
    try {
      const { url } = await uploadService.uploadImage(file);
      onChange(url);
    } catch {
      setFailed(true);
    } finally {
      setUploading(false);
      onUploading(false);
    }
  }
  return (
    <div>
      <Input
        id={fieldId}
        ref={input}
        type="file"
        className="hidden"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }}
      />
      {value && <img className="w-full rounded-md max-h-56 object-cover mb-2" src={value} alt={label} />}
      <div className="flex gap-2 items-center">
        <Button
          disabled={uploading}
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file?.type.startsWith('image/')) void upload(file);
          }}
          className="inline-flex min-h-9 items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <FileImage size={15} />}
          {value ? (vi ? 'Đổi ảnh' : 'Change image') : label}
        </Button>
        {value && (
          <IconButton
            disabled={uploading}
            title={vi ? 'Gỡ ảnh' : 'Remove image'}
            onClick={() => onChange('')}
          >
            <X size={15} />
          </IconButton>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-xs text-red-500">
          {vi ? 'Không thể tải ảnh lên.' : 'Upload failed.'}
        </p>
      )}
    </div>
  );
}

export function BlogFieldInput({
  field,
  value,
  onChange,
  onUploading,
}: {
  field: BlogField;
  value: unknown;
  onChange: (value: unknown) => void;
  onUploading: (busy: boolean) => void;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const fieldId = 'field-' + field.id;
  const text = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const { type, options } = field.schema;
  switch (type) {
    case 'checkbox':
    case 'boolean':
      return <Switch label={field.label} checked={value === true} onCheckedChange={onChange} />;
    case 'number':
      return (
        <Input
          id={fieldId}
          type="number"
          step="any"
          value={text}
          onChange={(event) => onChange(event.target.value === '' ? '' : event.target.valueAsNumber)}
        />
      );
    case 'markdown':
      if (typeof value === 'string' && !isBlockDocument(value))
        return (
          <Textarea id={fieldId} value={value} rows={10} onChange={(event) => onChange(event.target.value)} />
        );
      return (
        <div className="rounded-md overflow-hidden border border-[var(--color-border)]">
          <MyEditor value={value} onChange={onChange} />
        </div>
      );
    case 'image':
      return (
        <BlogImage
          fieldId={fieldId}
          label={vi ? 'Thêm ảnh' : 'Add image'}
          value={text}
          onChange={onChange}
          onUploading={onUploading}
        />
      );
    case 'textarea':
      return (
        <Textarea id={fieldId} value={text} rows={4} onChange={(event) => onChange(event.target.value)} />
      );
    case 'select':
      return (
        <Select
          label={field.label}
          value={text}
          onValueChange={onChange}
          options={[
            { value: '', label: vi ? 'Chưa chọn' : 'No selection' },
            ...[...new Set(options?.filter(Boolean))].map((item) => ({ value: item, label: item })),
          ]}
        />
      );
    default:
      return (
        <Input
          id={fieldId}
          type={['date', 'url'].includes(type) ? type : 'text'}
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
}
