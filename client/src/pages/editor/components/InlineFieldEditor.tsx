import { Input, NumberInput, Select, Slider, Switch, Textarea } from '../../../components/ui/fields';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { X, Image as ImageIcon, ExternalLink } from 'lucide-react';
import type { FieldSchema } from '../../../core/types/registry.types';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { LinkPickerField } from '../../../components/editor/LinkPickerField';
import { usePageStore } from '../../../features/pages/pageStore';

interface InlineFieldEditorProps {
  /** The field schema to determine what editor widget to show */
  schema: FieldSchema;
  // fieldKey is kept for external consumers but not used internally
  fieldKey?: string;
  value: unknown;
  /** Bounding rect of the clicked element (used for positioning) */
  targetRect: DOMRect;
  /** Parent container ref for boundary detection */
  containerRef: React.RefObject<HTMLElement>;
  onChange: (value: unknown) => void;
  onClose: () => void;
  /** Open the full prop panel and focus this field */
  onOpenInPanel: () => void;
}

export const InlineFieldEditor: React.FC<InlineFieldEditorProps> = ({
  schema,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  fieldKey: _fieldKey,
  value,
  targetRect,
  containerRef,
  onChange,
  onClose,
  onOpenInPanel,
}) => {
  const { language } = useUIStore();
  const tr = t(language).editor.inlineFieldEditor;
  const panelRef = useRef<HTMLDivElement>(null);
  const [localValue, setLocalValue] = useState<unknown>(value);
  const [imgError, setImgError] = useState(false);
  const { portfolioId } = useParams<{ portfolioId: string }>();
  const storePages = usePageStore((s) => s.pages);

  // Position the panel near the clicked element
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!panelRef.current || !containerRef.current) return;
    const container = containerRef.current.getBoundingClientRect();
    const panel = panelRef.current;
    const panelH = panel.offsetHeight || 200;
    const panelW = panel.offsetWidth || 320;

    // Try placing below the element first
    let top = targetRect.bottom - container.top + 8;
    let left = targetRect.left - container.left;

    // If it goes off the bottom, place above
    if (top + panelH > container.height - 16) {
      top = targetRect.top - container.top - panelH - 8;
    }
    // Clamp horizontally
    left = Math.max(8, Math.min(left, container.width - panelW - 8));

    setPosition({ top, left });
  }, [targetRect, containerRef]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.ui-floating')) return;
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Delay to avoid the same click that opened the editor
    const t = setTimeout(() => document.addEventListener('mousedown', handler), 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', handler);
    };
  }, [onClose]);

  const commitAndClose = useCallback(() => {
    onChange(localValue);
    onClose();
  }, [localValue, onChange, onClose]);

  // Keyboard: Escape to close, Enter to confirm (except textarea)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.target instanceof Element && e.target.closest('.ui-floating')) return;
      if (e.key === 'Enter' && e.target instanceof Element && e.target.closest('button')) return;
      if (e.key === 'Escape') {
        commitAndClose();
      }
      if (e.key === 'Enter' && schema.type !== 'textarea') {
        commitAndClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [commitAndClose, schema.type]);

  const handleChange = (v: unknown) => {
    setLocalValue(v);
    // Live update for boolean/select
    if (schema.type === 'boolean' || schema.type === 'select' || schema.type === 'number') {
      onChange(v);
    }
  };

  // ----- Render the appropriate widget -----

  const renderWidget = () => {
    // Complex types → delegate to panel
    if (schema.type === 'array') {
      return (
        <div className="space-y-2">
          <p className="text-xs text-[var(--color-text-muted)]">{tr.listFieldHint}</p>
          <button
            onClick={onOpenInPanel}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-sm bg-[var(--color-accent)] text-[var(--color-bg)]/20 border border-[var(--color-border)] text-[var(--color-text)] font-semibold text-xs font-medium hover:bg-[var(--color-accent)] hover:text-[var(--color-bg)]/30 transition-all"
          >
            <ExternalLink size={12} /> {tr.openInPanel}
          </button>
        </div>
      );
    }

    if (schema.type === 'string') {
      return (
        <Input
          aria-label={schema.label}
          autoFocus
          type="text"
          value={(localValue as string) ?? ''}
          placeholder={schema.placeholder}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={commitAndClose}
        />
      );
    }

    if (schema.type === 'textarea') {
      return (
        <Textarea
          aria-label={schema.label}
          autoFocus
          value={(localValue as string) ?? ''}
          placeholder={schema.placeholder}
          rows={schema.rows ?? 3}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={commitAndClose}
        />
      );
    }

    if (schema.type === 'link') {
      return (
        <div className="space-y-1.5">
          <LinkPickerField
            value={(localValue as string) ?? ''}
            onChange={(v) => {
              setLocalValue(v);
              onChange(v);
            }}
            placeholder={schema.placeholder ?? tr.linkPlaceholder}
            portfolioId={portfolioId}
            pages={storePages}
          />
        </div>
      );
    }

    if (schema.type === 'image') {
      const src = (localValue as string) ?? '';
      return (
        <div className="space-y-2">
          <div className="relative">
            <ImageIcon
              size={12}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-faint)]"
            />
            <Input
              aria-label={schema.label}
              autoFocus
              type="text"
              value={src}
              placeholder={tr.imagePlaceholder}
              onChange={(e) => {
                handleChange(e.target.value);
                setImgError(false);
              }}
              onBlur={commitAndClose}
              className="pl-8"
            />
          </div>
          {src && !imgError && (
            <div className="rounded-sm overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-2)] h-24">
              <img
                src={src}
                alt="preview"
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
              />
            </div>
          )}
          {imgError && (
            <p className="text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded">{tr.failedImage}</p>
          )}
        </div>
      );
    }

    if (schema.type === 'boolean') {
      const checked = Boolean(localValue);
      return (
        <label className="flex gap-2 items-center text-xs">
          <Switch label={schema.label} checked={checked} onCheckedChange={handleChange} />
          {checked ? tr.booleanOn : tr.booleanOff}
        </label>
      );
    }

    if (schema.type === 'select') {
      return (
        <Select
          autoFocus
          label={schema.label}
          value={String(localValue ?? schema.options?.[0] ?? '')}
          onValueChange={handleChange}
          options={(schema.options ?? []).map((option) => ({ value: option, label: option }))}
        />
      );
    }

    if (schema.type === 'number') {
      return (
        <div className="space-y-2">
          <NumberInput
            autoFocus
            label={schema.label}
            min={schema.min}
            max={schema.max}
            value={Number(localValue ?? schema.min ?? 0)}
            onValueChange={handleChange}
          />
          {schema.min !== undefined && schema.max !== undefined && (
            <Slider
              label={schema.label}
              min={schema.min}
              max={schema.max}
              value={Number(localValue ?? schema.min)}
              onValueChange={handleChange}
            />
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      ref={panelRef}
      data-editor-chrome
      className="absolute z-[200] w-72 rounded-lg shadow-lg bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)]"
      style={{ top: position.top, left: position.left }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)]">
        <span className="text-xs font-semibold text-[var(--color-text)] font-semibold truncate max-w-[180px]">
          ✏️ {schema.label}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenInPanel}
            title={tr.openInPanel}
            className="p-1 rounded text-[var(--color-text-faint)] hover:text-[var(--color-text)] font-semibold hover:bg-[var(--color-surface-2)] transition-all"
          >
            <ExternalLink size={11} />
          </button>
          <button
            onClick={commitAndClose}
            className="p-1 rounded text-[var(--color-text-faint)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-all"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 space-y-2">{renderWidget()}</div>

      {/* Footer: confirm button for string/textarea/link/image/number */}
      {!['boolean', 'select', 'array'].includes(schema.type) && (
        <div className="px-3 pb-3">
          <button
            onClick={commitAndClose}
            className="w-full py-1.5 rounded-sm bg-[var(--color-accent)] text-[var(--color-bg)] hover:bg-[var(--color-accent)] hover:text-[var(--color-bg)] text-xs font-semibold transition-all"
          >
            {tr.confirm}
          </button>
        </div>
      )}
    </div>
  );
};

export default InlineFieldEditor;
