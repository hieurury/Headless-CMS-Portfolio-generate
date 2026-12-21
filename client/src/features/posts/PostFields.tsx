import React, { useState, useRef } from 'react';
import {
  AlignLeft,
  Hash,
  Type,
  Link as LinkIcon,
  Calendar,
  List,
  FileImage,
  Upload,
  X,
  Loader2,
} from 'lucide-react';
import type { PostType } from '../posttypes/types';
import { uploadService } from '../media/upload.service';
import MyEditor from '../../pages/editor/components/BlockNote';
export const FIELD_ICONS: Record<string, React.ReactNode> = {
  text: <Type size={14} />,
  textarea: <AlignLeft size={14} />,
  markdown: <AlignLeft size={14} />,
  number: <Hash size={14} />,
  url: <LinkIcon size={14} />,
  date: <Calendar size={14} />,
  select: <List size={14} />,
  image: <FileImage size={14} />,
};

// Image Upload Field
interface ImageFieldProps {
  value: string | undefined;
  onChange: (url: string) => void;
  fieldId: string;
}
const ImageField: React.FC<ImageFieldProps> = ({ value, onChange, fieldId }) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadService.uploadImage(file);
      onChange(url);
    } catch {
      setError('Upload failed.');
    } finally {
      setUploading(false);
    }
  };
  return (
    <div>
      <input
        ref={inputRef}
        id={fieldId}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      {value ? (
        <div className="relative group/img rounded-lg overflow-hidden border border-[var(--color-border)]">
          <img src={value} alt="Uploaded" className="w-full h-40 object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs"
            >
              Change
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-white"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f?.type.startsWith('image/')) handleFile(f);
          }}
          onDragOver={(e) => e.preventDefault()}
          className="flex flex-col items-center justify-center gap-2 h-32 rounded-lg border border-dashed border-[var(--color-border)] hover:border-[var(--color-text-muted)] cursor-pointer transition-all text-[var(--color-text-faint)] hover:text-[var(--color-text-muted)]"
        >
          {uploading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <>
              <Upload size={18} />
              <span className="text-xs">Click or drag image here</span>
            </>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
};

// Cover Image Upload
interface CoverImageProps {
  value: string;
  onChange: (url: string) => void;
}
export const CoverImageUpload: React.FC<CoverImageProps> = ({ value, onChange }) => {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await uploadService.uploadImage(file);
      onChange(url);
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="relative mb-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      {value ? (
        <div className="relative group/cover rounded-xl overflow-hidden h-52 border border-[var(--color-border)]">
          <img src={value} alt="Cover" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/cover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 text-white text-sm"
            >
              <Upload size={14} /> Change Cover
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-white"
            >
              <X size={14} />
            </button>
          </div>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <Loader2 size={28} className="animate-spin text-white" />
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 text-sm text-[var(--color-text-faint)] hover:text-[var(--color-text-muted)] transition-colors"
        >
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <FileImage size={15} />} Add
          cover image
        </button>
      )}
    </div>
  );
};
// Field Input Renderer
interface FieldInputProps {
  field: PostType['customFieldsSchema'][number];
  index?: number;
  value: any;
  onChange: (val: any) => void;
}
export const FieldInput: React.FC<FieldInputProps> = ({ field, index, value, onChange }) => {
  const base =
    'w-full px-3 py-2.5 rounded-lg bg-transparent border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-sm';
  switch (field.type) {
    case 'markdown':
      return (
        <div className="rounded-lg overflow-hidden border border-[var(--color-border)]">
          <MyEditor value={value} onChange={onChange} />
        </div>
      );
    case 'image':
      return (
        <ImageField fieldId={`field-${index ?? field.name}`} value={value} onChange={onChange} />
      );
    case 'textarea':
      return (
        <textarea
          id={`field-${index ?? field.name}`}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${field.label}...`}
          rows={4}
          className={`${base} resize-none `}
        />
      );
    case 'number':
      return (
        <input
          id={`field-${index ?? field.name}`}
          type="number"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0"
          className={base}
        />
      );
    case 'url':
      return (
        <input
          id={`field-${field.name}`}
          type="url"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://"
          className={base}
        />
      );
    case 'date':
      return (
        <input
          id={`field-${field.name}`}
          type="date"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className={base}
        />
      );
    case 'select':
      return (
        <select
          id={`field-${field.name}`}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className={`${base} cursor-pointer bg-[var(--color-surface)] [&>option]:bg-[#18181b] [&>option]:text-white`}
        >
          <option value="">Select {field.label}...</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    default:
      return (
        <input
          id={`field-${field.name}`}
          type="text"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${field.label}...`}
          className={base}
        />
      );
  }
};
