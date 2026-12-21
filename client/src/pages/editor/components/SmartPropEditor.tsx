import React, { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Braces,
  SlidersHorizontal,
  Database,
  X,
  ChevronUp,
  GripVertical,
  Image as ImageIcon,
  Link,
  Eye,
  EyeOff,
  Search,
  Copy,
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import type { FieldSchema } from '../../../core/types/registry.types';
import { ImageUploadField } from '../../../components/editor/ImageUploadField';
import { LinkPickerField } from '../../../components/editor/LinkPickerField';
import { localizeSchema } from '../../../core/utils/schemaTranslator';
import { useUIStore } from '../../../store/uiStore';
import { usePageStore } from '../../../features/pages/pageStore';
import { t } from '../../../i18n';
import { panelSearch } from './panelSearch';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function get(obj: Record<string, unknown> | undefined | null, key: string): unknown {
  return obj ? obj[key] : undefined;
}

function set(
  obj: Record<string, unknown> | undefined | null,
  key: string,
  value: unknown,
): Record<string, unknown> {
  return { ...(obj || {}), [key]: value };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const Label: React.FC<{ children: React.ReactNode; description?: string }> = ({
  children, description,
}) => (
  <div className="mb-1.5" title={description}>
    <label className="text-xs font-medium text-[var(--color-text)]">
      {children}
    </label>
  </div>
);

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (
  props,
) => (
  <input
    {...props}
    className={`w-full px-3 py-2 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm
      placeholder-slate-600 focus:outline-none focus:border-[var(--color-border)] transition-colors ${props.className ?? ''}`}
  />
);

const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (
  props,
) => (
  <textarea
    {...props}
    className={`w-full px-3 py-2 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm
      placeholder-slate-600 focus:outline-none focus:border-[var(--color-border)] transition-colors resize-none leading-relaxed ${props.className ?? ''}`}
  />
);

const Toggle: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none
      ${checked ? 'bg-[var(--color-text)]' : 'bg-[var(--color-surface-2)] hover:brightness-110'}`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform
        ${checked ? 'translate-x-4.5' : 'translate-x-0.5'}`}
    />
  </button>
);

const SpacingInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  label: string;
}> = ({ value, onChange, label }) => {
  const [top, setTop] = useState('');
  const [right, setRight] = useState('');
  const [bottom, setBottom] = useState('');
  const [left, setLeft] = useState('');

  const formatVal = useCallback((val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return '0';
    if (trimmed === '0') return '0';
    // If it's a pure number (including decimals/negatives), append px
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return `${trimmed}px`;
    return trimmed;
  }, []);

  React.useEffect(() => {
    const stringVal = value || '';
    const parts = stringVal.trim().split(/\s+/).filter(Boolean);
    let parsedTop = '', parsedRight = '', parsedBottom = '', parsedLeft = '';
    
    if (parts.length === 1) {
      parsedTop = parts[0]; parsedRight = parts[0]; parsedBottom = parts[0]; parsedLeft = parts[0];
    } else if (parts.length === 2) {
      parsedTop = parts[0]; parsedBottom = parts[0];
      parsedRight = parts[1]; parsedLeft = parts[1];
    } else if (parts.length === 3) {
      parsedTop = parts[0];
      parsedRight = parts[1]; parsedLeft = parts[1];
      parsedBottom = parts[2];
    } else if (parts.length >= 4) {
      parsedTop = parts[0]; parsedRight = parts[1]; parsedBottom = parts[2]; parsedLeft = parts[3];
    }

    if (
      formatVal(top) !== formatVal(parsedTop) ||
      formatVal(right) !== formatVal(parsedRight) ||
      formatVal(bottom) !== formatVal(parsedBottom) ||
      formatVal(left) !== formatVal(parsedLeft)
    ) {
      setTop(parsedTop);
      setRight(parsedRight);
      setBottom(parsedBottom);
      setLeft(parsedLeft);
    }
  }, [value, top, right, bottom, left, formatVal]);

  const triggerChange = (t: string, r: string, b: string, l: string) => {
    if (!t && !r && !b && !l) onChange('');
    else onChange(`${formatVal(t)} ${formatVal(r)} ${formatVal(b)} ${formatVal(l)}`);
  };

  return (
    <div>
      <Label>{label}</Label>
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="text"
          value={top}
          placeholder="Top"
          title="Top"
          className="text-center px-1"
          onChange={(e) => { setTop(e.target.value); triggerChange(e.target.value, right, bottom, left); }}
        />
        <Input
          type="text"
          value={right}
          placeholder="Right"
          title="Right"
          className="text-center px-1"
          onChange={(e) => { setRight(e.target.value); triggerChange(top, e.target.value, bottom, left); }}
        />
        <Input
          type="text"
          value={bottom}
          placeholder="Bottom"
          title="Bottom"
          className="text-center px-1"
          onChange={(e) => { setBottom(e.target.value); triggerChange(top, right, e.target.value, left); }}
        />
        <Input
          type="text"
          value={left}
          placeholder="Left"
          title="Left"
          className="text-center px-1"
          onChange={(e) => { setLeft(e.target.value); triggerChange(top, right, bottom, e.target.value); }}
        />
      </div>
    </div>
  );
};
// ─── IconPicker ───────────────────────────────────────────────────────────────

const IconPicker: React.FC<{
  value: string;
  onChange: (val: string) => void;
  hasPosition?: boolean;
  positionValue?: string;
  onPositionChange?: (val: string) => void;
}> = ({ value, onChange, hasPosition, positionValue, onPositionChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const iconNames = Object.keys(LucideIcons).filter(
    (name) => name !== 'createLucideIcon' && name !== 'default',
  );

  const filteredIcons = iconNames.filter((name) =>
    name.toLowerCase().includes(search.toLowerCase()),
  );

  // Try to find the selected icon to render as preview
  const SelectedIcon = value
    ? (LucideIcons as any)[
        iconNames.find((k) => k.toLowerCase() === value.toLowerCase()) ||
          'Sparkles'
      ]
    : null;

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="w-12 h-9 flex items-center justify-center shrink-0 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm
            hover:border-[var(--color-border-hover)] transition-colors"
        >
          {SelectedIcon ? (
            <SelectedIcon size={16} />
          ) : (
            <div className="w-4 h-4 bg-white/10 rounded-full" />
          )}
        </button>

        {hasPosition && onPositionChange && (
          <select
            value={positionValue === 'left' ? 'left' : 'right'}
            onChange={(e) => onPositionChange(e.target.value)}
            className="flex-1 px-3 py-2 h-9 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm
              focus:outline-none focus:border-[var(--color-border)] transition-colors"
          >
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        )}
      </div>

      {open && (
        <div className="absolute z-50 bottom-full mb-1 left-0 w-[260px] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-sm shadow-xl overflow-hidden flex flex-col">
          <div className="p-2 border-b border-[var(--color-border)] flex items-center gap-2 bg-[var(--color-surface-2)]">
            <Search
              size={14}
              className="text-[var(--color-text-faint)] shrink-0"
            />
            <input
              type="text"
              autoFocus
              placeholder="Search icons..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent border-0 text-[var(--color-text)] text-xs focus:outline-none placeholder-[var(--color-text-faint)]"
            />
          </div>
          <div className="p-2 max-h-[160px] overflow-y-auto">
            {filteredIcons.length > 0 ? (
              <div className="grid grid-cols-5 gap-1">
                {filteredIcons.slice(0, 50).map((name) => {
                  const Icon = (LucideIcons as any)[name];
                  const isActive = value.toLowerCase() === name.toLowerCase();
                  return (
                    <button
                      key={name}
                      onClick={() => {
                        onChange(name);
                        setOpen(false);
                      }}
                      title={name}
                      className={`flex items-center justify-center p-2 rounded-sm transition-colors ${
                        isActive
                          ? 'bg-[var(--color-text)] text-[var(--color-bg)]'
                          : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      <Icon size={16} />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-[var(--color-text-faint)]">
                No icons found
              </div>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close (simple overlay) */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </div>
  );
};

// ─── ColorPicker ───────────────────────────────────────────────────────────────

const ColorPicker: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const [hexInput, setHexInput] = useState(value || '');
  const page = usePageStore(state=>state.current?.draft ?? state.current);
  
  React.useEffect(() => {
    setHexInput(value || '');
  }, [value]);

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim();
    if (val && !val.startsWith('#') && val.toLowerCase() !== 'transparent') {
      val = '#' + val;
    }
    setHexInput(val);
    onChange(val);
  };

  const handleCopy = () => {
    if (value) {
      navigator.clipboard.writeText(value);
    }
  };

  const pageColors: any = page?.meta?.colors?.light || {};
  const predefinedColors = [
    'transparent',
    '#ffffff',
    '#f8fafc',
    '#f1f5f9',
    '#e2e8f0',
    '#000000',
    pageColors.primary || '#6366f1',
    pageColors.secondary || '#8b5cf6',
    ...(pageColors.accents || [])
  ].filter(Boolean);

  while (predefinedColors.length < 10) {
    predefinedColors.push(['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#64748b'][predefinedColors.length - 8] || '#cccccc');
  }
  const finalPredefined = predefinedColors.slice(0, 10);

  return (
    <div className="relative w-full">
      <div className="flex items-center rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] overflow-hidden focus-within:border-[var(--color-border-strong)] transition-colors h-9">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="relative w-9 h-9 shrink-0 border-r border-[var(--color-border)] hover:bg-[var(--color-surface-3)] transition-colors"
        >
          {value === 'transparent' || !value ? (
            <div className="absolute inset-0 flex items-center justify-center opacity-40">
              <div 
                className="w-full h-full"
                style={{ backgroundImage: "url('data:image/svg+xml;utf8,<svg width=\"6\" height=\"6\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"3\" height=\"3\" fill=\"%23ccc\"/><rect x=\"3\" y=\"3\" width=\"3\" height=\"3\" fill=\"%23ccc\"/></svg>')" }}
              ></div>
            </div>
          ) : (
            <div
              className="absolute inset-0 m-1.5 rounded-sm shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] border border-white/10"
              style={{ backgroundColor: value }}
            />
          )}
        </button>
        <input
          type="text"
          value={hexInput}
          placeholder={placeholder || '#...'}
          onChange={handleHexChange}
          className="flex-1 bg-transparent px-3 text-sm text-[var(--color-text)] focus:outline-none w-full"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] shrink-0"
          title="Copy Hex"
        >
          <Copy size={14} />
        </button>
      </div>

      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 w-[200px] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-sm shadow-xl p-2.5 flex flex-col gap-2.5">
          <div className="text-[10px] font-semibold text-[var(--color-text-faint)] uppercase tracking-wider">Màu gợi ý</div>
          <div className="grid grid-cols-5 gap-1.5">
            {finalPredefined.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                }}
                className="w-7 h-7 rounded-sm shadow-sm border border-[var(--color-border)] hover:scale-110 transition-transform relative overflow-hidden"
                title={c}
              >
                {c === 'transparent' ? (
                  <div 
                    className="w-full h-full relative" 
                    style={{ backgroundImage: "url('data:image/svg+xml;utf8,<svg width=\"6\" height=\"6\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"3\" height=\"3\" fill=\"%23ccc\"/><rect x=\"3\" y=\"3\" width=\"3\" height=\"3\" fill=\"%23ccc\"/></svg>')" }}
                  >
                     <div className="absolute inset-0 flex items-center justify-center text-red-500 font-bold rotate-45 transform text-xs">|</div>
                  </div>
                ) : (
                  <div className="w-full h-full" style={{ backgroundColor: c }} />
                )}
              </button>
            ))}
          </div>
          <div className="relative w-full h-7 rounded-sm border border-[var(--color-border)] hover:bg-[var(--color-surface-2)] overflow-hidden transition-colors flex items-center justify-center cursor-pointer group">
            <span className="text-xs text-[var(--color-text-muted)] group-hover:text-[var(--color-text)] transition-colors">Tùy chỉnh...</span>
            <input
              type="color"
              value={value === 'transparent' ? '#000000' : (value || '#000000')}
              onChange={(e) => {
                const c = e.target.value;
                setHexInput(c);
                onChange(c);
              }}
              className="absolute -inset-2 w-full h-20 opacity-0 cursor-pointer z-10"
              title="Màu tùy chỉnh"
            />
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </div>
  );
};

// ─── FieldRenderer ─────────────────────────────────────────────────────────────

export interface FieldRendererProps {
  fieldKey: string;
  schema: FieldSchema;
  value: unknown;
  allProps?: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  depth?: number;
  sectionId?: string;
}

export const FieldRenderer: React.FC<FieldRendererProps> = ({
  fieldKey,
  schema,
  value,
  allProps,
  onChange,
  depth = 0,
  sectionId,
}) => {
  const { language } = useUIStore();
  const tr = t(language).editor.smartPropEditor;
  const [expanded, setExpanded] = useState(true);
  const [showRaw, setShowRaw] = useState(false);
  // Needed for LinkPickerField (must be at top level, not inside if blocks)
  const { portfolioId } = useParams<{ portfolioId: string }>();
  const storePages = usePageStore((s) => s.pages);

  const handleChange = useCallback(
    (v: unknown) => onChange(fieldKey, v),
    [fieldKey, onChange],
  );

  // STRING
  if (schema.type === 'string') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <Input
          type="text"
          value={(value as string) ?? ''}
          placeholder={schema.placeholder}
          onChange={(e) => handleChange(e.target.value)}
        />
      </div>
    );
  }

  // TEXTAREA
  if (schema.type === 'textarea') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <Textarea
          value={(value as string) ?? ''}
          placeholder={schema.placeholder}
          rows={schema.rows ?? 3}
          onChange={(e) => handleChange(e.target.value)}
        />
      </div>
    );
  }

  // NUMBER
  if (schema.type === 'number') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={(value as number) ?? 0}
            min={schema.min}
            max={schema.max}
            onChange={(e) => handleChange(Number(e.target.value))}
            className="flex-1"
          />
          {schema.min !== undefined && schema.max !== undefined && (
            <input
              type="range"
              min={schema.min}
              max={schema.max}
              value={(value as number) ?? schema.min}
              onChange={(e) => handleChange(Number(e.target.value))}
              className="flex-1 accent-[var(--color-accent)]"
            />
          )}
        </div>
      </div>
    );
  }

  // BOOLEAN
  if (schema.type === 'boolean') {
    return (
      <div className="flex items-center justify-between">
        <Label description={schema.description}>{schema.label}</Label>
        <Toggle checked={Boolean(value)} onChange={handleChange} />
      </div>
    );
  }

  // SPACING
  if (schema.type === 'spacing') {
    return (
      <SpacingInput
        value={(value as string) ?? ''}
        onChange={handleChange}
        label={schema.label}
      />
    );
  }

  // SELECT
  if (schema.type === 'select') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <select
          value={(value as string) ?? schema.options?.[0] ?? ''}
          onChange={(e) => handleChange(e.target.value)}
          className="w-full px-3 py-2 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] text-sm
            focus:outline-none focus:border-[var(--color-border)] transition-colors"
        >
          {schema.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  // ICON
  if (schema.type === 'icon') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <IconPicker
          value={(value as string) ?? ''}
          onChange={handleChange}
          hasPosition={schema.hasPosition}
          positionValue={(allProps?.iconPosition as string) ?? 'right'}
          onPositionChange={
            schema.hasPosition
              ? (val) => onChange('iconPosition', val)
              : undefined
          }
        />
      </div>
    );
  }

  // COLOR
  if (schema.type === 'color') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <ColorPicker
          value={(value as string) ?? ''}
          onChange={handleChange}
          placeholder={tr.colorPlaceholder}
        />
      </div>
    );
  }

  // IMAGE — drag-and-drop upload widget
  if (schema.type === 'image') {
    return (
      <div>
        <Label description={schema.description}>
          <span className="flex items-center gap-1.5">
            <ImageIcon size={12} />
            {schema.label}
          </span>
        </Label>
        <ImageUploadField
          value={(value as string) ?? ''}
          onChange={handleChange}
          sectionId={sectionId}
          fieldKey={fieldKey}
        />
      </div>
    );
  }

  // LINK — smart picker with URL / Page / Inner tabs
  if (schema.type === 'link') {
    return (
      <div>
        <Label description={schema.description}>
          <span className="flex items-center gap-1.5">
            <Link size={12} />
            {schema.label}
          </span>
        </Label>
        <LinkPickerField
          value={(value as string) ?? ''}
          onChange={handleChange}
          placeholder={schema.placeholder ?? tr.linkPlaceholder}
          portfolioId={portfolioId}
          pages={storePages}
        />
      </div>
    );
  }

  // ARRAY
  if (schema.type === 'array') {
    const items = (value as Record<string, unknown>[]) ?? [];
    const itemSchema = schema.itemSchema ?? {};
    const isSimpleString =
      Object.keys(itemSchema).length === 1 &&
      Object.values(itemSchema)[0]?.type === 'string';
    const simpleKey = isSimpleString ? Object.keys(itemSchema)[0] : null;

    const addItem = () => {
      const newItem: Record<string, unknown> = {};
      if (simpleKey) {
        newItem[simpleKey] = '';
      } else {
        Object.entries(itemSchema).forEach(([k, s]) => {
          newItem[k] =
            s.type === 'boolean'
              ? false
              : s.type === 'number'
                ? 0
                : s.type === 'array'
                  ? []
                  : '';
        });
      }
      handleChange([...items, newItem]);
    };

    const updateItem = (idx: number, itemKey: string, val: unknown) => {
      const next = items.map((item, i) =>
        i === idx ? { ...item, [itemKey]: val } : item,
      );
      handleChange(next);
    };

    const removeItem = (idx: number) => {
      handleChange(items.filter((_, i) => i !== idx));
    };

    const moveItem = (idx: number, dir: -1 | 1) => {
      const next = [...items];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return;
      [next[idx], next[target]] = [next[target], next[idx]];
      handleChange(next);
    };

    return (
      <div
        className={`${depth > 0 ? 'pl-3 border-l border-[var(--color-border)]' : ''}`}
      >
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="flex items-center gap-2 w-full text-left mb-2"
        >
          <Label>{schema.label}</Label>
          <span className="ml-auto text-[var(--color-text-faint)]">
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
          <span className="text-xs text-[var(--color-text-faint)] font-mono">
            {items.length}
          </span>
        </button>

        {expanded && (
          <div className="space-y-3">
            {items.map((item, idx) => {
              // Simple string array (e.g. highlights = [{value: '...'}])
              if (simpleKey) {
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <GripVertical
                      size={14}
                      className="text-slate-700 shrink-0"
                    />
                    <Input
                      type="text"
                      value={(item[simpleKey] as string) ?? ''}
                      placeholder={itemSchema[simpleKey]?.placeholder}
                      onChange={(e) =>
                        updateItem(idx, simpleKey, e.target.value)
                      }
                    />
                    <button
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30 p-1"
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30 p-1"
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      onClick={() => removeItem(idx)}
                      className="text-[var(--color-text-faint)] hover:text-red-400 p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              }

              // Complex object array
              return (
                <ArrayItemCard
                  key={idx}
                  idx={idx}
                  total={items.length}
                  item={item}
                  itemSchema={itemSchema}
                  itemLabel={schema.itemLabel ?? 'Item'}
                  depth={depth + 1}
                  sectionId={sectionId}
                  onUpdate={(key, val) => updateItem(idx, key, val)}
                  onRemove={() => removeItem(idx)}
                  onMoveUp={() => moveItem(idx, -1)}
                  onMoveDown={() => moveItem(idx, 1)}
                />
              );
            })}

            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-sm border border-dashed border-[var(--color-border)]
                text-[var(--color-text-faint)] hover:text-[var(--color-text)] hover:border-[var(--color-border)] hover:bg-[var(--color-text)]/5 text-xs transition-all"
            >
              <Plus size={13} />{' '}
              {tr.addItem.replace('{item}', schema.itemLabel ?? 'Item')}
            </button>
          </div>
        )}
      </div>
    );
  }

  // TABLE
  if (schema.type === 'table') {
    return (
      <div className="space-y-2">
        <Label>{schema.label}</Label>
        <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-sm">
          <p className="text-xs text-blue-400 font-medium">{tr.tableHint}</p>
        </div>
      </div>
    );
  }

  // Fallback JSON
  return (
    <div>
      <Label>{schema.label}</Label>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-[var(--color-text-faint)]">
          {tr.rawJson}
        </span>
        <button
          onClick={() => setShowRaw((p) => !p)}
          className="text-xs text-[var(--color-text-faint)] hover:text-[var(--color-text)] font-semibold"
        >
          {showRaw ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {showRaw && (
        <Textarea
          value={JSON.stringify(value, null, 2)}
          rows={4}
          onChange={(e) => {
            try {
              handleChange(JSON.parse(e.target.value));
            } catch {
              /* ignore */
            }
          }}
          className="font-mono text-xs"
        />
      )}
    </div>
  );
};

// ─── ArrayItemCard ─────────────────────────────────────────────────────────────

interface ArrayItemCardProps {
  idx: number;
  total: number;
  item: Record<string, unknown>;
  itemSchema: Record<string, FieldSchema>;
  itemLabel: string;
  depth: number;
  sectionId?: string;
  onUpdate: (key: string, value: unknown) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const ArrayItemCard: React.FC<ArrayItemCardProps> = ({
  idx,
  total,
  item,
  itemSchema,
  itemLabel,
  depth,
  sectionId,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  // First string field as preview label
  const previewKey = Object.entries(itemSchema).find(
    ([, s]) => s.type === 'string',
  )?.[0];
  const previewValue = previewKey
    ? (item[previewKey] as string) || `${itemLabel} ${idx + 1}`
    : `${itemLabel} ${idx + 1}`;

  return (
    <div className="border border-white/8 rounded-sm overflow-hidden bg-white/2">
      {/* Card header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-white/3">
        <GripVertical size={14} className="text-slate-700 shrink-0" />
        <button
          type="button"
          onClick={() => setCollapsed((p) => !p)}
          className="flex-1 text-left text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] truncate"
        >
          {collapsed ? '▶' : '▼'} {previewValue}
        </button>
        <button
          onClick={onMoveUp}
          disabled={idx === 0}
          className="p-1 text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30"
        >
          <ChevronUp size={12} />
        </button>
        <button
          onClick={onMoveDown}
          disabled={idx === total - 1}
          className="p-1 text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30"
        >
          <ChevronDown size={12} />
        </button>
        <button
          onClick={onRemove}
          className="p-1 text-[var(--color-text-faint)] hover:text-red-400"
        >
          <Trash2 size={12} />
        </button>
      </div>

      {/* Card body */}
      {!collapsed && (
        <div className="p-3 space-y-3">
          {Object.entries(itemSchema).map(([key, fieldSchema]) => (
            <FieldRenderer
              key={key}
              fieldKey={key}
              schema={fieldSchema}
              value={item[key]}
              allProps={item}
              onChange={(k, v) => onUpdate(k, v)}
              depth={depth}
              sectionId={sectionId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── SmartPropEditor ───────────────────────────────────────────────────────────

const propertyGroups = [
  { id: 'content', vi: 'Nội dung', en: 'Content', keys: ['text', 'url', 'alt', 'label', 'href', 'external', 'icon', 'iconPosition', 'name', 'showIcon', 'tableData'] },
  { id: 'layout', vi: 'Bố cục', en: 'Layout', keys: ['rows', 'columns', 'direction', 'wrap', 'justify', 'align', 'alignX', 'alignY', 'sticky'] },
  { id: 'spacing', vi: 'Khoảng cách', en: 'Spacing', keys: ['gap', 'margin', 'padding'] },
  { id: 'size', vi: 'Kích thước', en: 'Size', keys: ['maxWidth', 'fullWidth', 'aspectRatio', 'objectFit'] },
  { id: 'type', vi: 'Kiểu chữ', en: 'Typography', keys: ['level', 'textAlign', 'letterSpacing', 'gradient'] },
  { id: 'style', vi: 'Kiểu hiển thị', en: 'Appearance', keys: ['style', 'variant', 'shape', 'borderRadius', 'filter', 'striped', 'bordered', 'transparent'] },
  { id: 'colors', vi: 'Màu sắc và nền', en: 'Colors and background', keys: ['color', 'textColor', 'backgroundColor', 'background', 'headerBackgroundColor', 'borderColor'] },
  { id: 'other', vi: 'Thuộc tính khác', en: 'Other properties', keys: [] },
];

function groupId(key: string, type: string) {
  if (key === 'size') return ['heading', 'description', 'link'].includes(type) ? 'type' : 'size';
  return propertyGroups.find((group) => group.keys.includes(key))?.id ?? 'other';
}

interface SmartPropEditorProps {
  sectionId: string;
  sectionName: string | undefined;
  sectionType: string;
  props?: Record<string, unknown>;
  bindings?: Record<string, string>;
  focusFieldKey?: string | null;
  onChange: (newProps: Record<string, unknown>) => void;
  onNameChange: (name: string) => void;
}

export const SmartPropEditor: React.FC<SmartPropEditorProps> = ({
  sectionId,
  sectionName,
  sectionType,
  props = {},
  bindings,
  focusFieldKey,
  onChange,
  onNameChange,
}) => {
  const language = useUIStore((state) => state.language);
  const vi = language === 'vi';
  const translations = t(language);
  const baseSchema = componentRegistry.getSchema(sectionType);
  const schema: ReturnType<typeof localizeSchema> = baseSchema ? localizeSchema(baseSchema, sectionType, translations) : {};
  const [activeTab, setActiveTab] = useState<'form' | 'json'>(baseSchema ? 'form' : 'json');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(props, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const fieldRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const matches = panelSearch(search);
  const groups = propertyGroups.map((group) => ({
    ...group,
    fields: Object.entries(schema).filter(([key, field]) =>
      groupId(key, sectionType) === group.id &&
      matches(key, field.label, baseSchema?.[key]?.label, group.vi, group.en)),
  })).filter((group) => group.fields.length);
  const filtering = !!search.trim();
  const hasOpen = groups.some((group) => !collapsed.includes(group.id));

  // A field picked on the canvas takes precedence over the current filter or closed group.
  React.useEffect(() => {
    if (!focusFieldKey || !baseSchema?.[focusFieldKey]) return;
    setActiveTab('form');
    setSearch('');
    setCollapsed((prev) => prev.filter((id) => id !== groupId(focusFieldKey, sectionType)));
    const frame = requestAnimationFrame(() => {
      const el = fieldRefs.current[focusFieldKey];
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.animate([{ boxShadow: '0 0 0 2px var(--color-text-muted)' }, { boxShadow: 'none' }], 1200);
    });
    return () => cancelAnimationFrame(frame);
  }, [baseSchema, focusFieldKey, sectionType]);

  const handleFieldChange = useCallback(
    (key: string, value: unknown) => onChange(set(props, key, value)),
    [props, onChange],
  );

  const applyJson = () => {
    try {
      const parsed: unknown = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setJsonError(vi ? 'Thuộc tính phải là một đối tượng JSON.' : 'Properties must be a JSON object.');
        return;
      }
      onChange(parsed as Record<string, unknown>);
      setJsonError(null);
      if (baseSchema) setActiveTab('form');
    } catch (error) {
      setJsonError((error as SyntaxError).message);
    }
  };

  return (
    <div className="min-w-0 space-y-3 text-[var(--color-text)]">
      <label className="flex items-center gap-2 text-xs">
        <span className="shrink-0 text-[var(--color-text-muted)]">
          {translations.components.common.anchorName}
        </span>
        <span className="flex items-center gap-1 min-w-0 flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 focus-within:border-[var(--color-text-muted)]">
          <span className="text-[var(--color-text-faint)]">#</span>
          <input
            type="text"
            value={sectionName ?? ''}
            placeholder="hero"
            onChange={(event) => onNameChange(event.target.value.toLowerCase().replace(/\s+/g, '-'))}
            className="w-full min-w-0 bg-transparent py-1.5 font-mono outline-none"
          />
        </span>
      </label>

      {baseSchema && (
        <div className="flex gap-1 rounded-md bg-[var(--color-surface-2)] p-1">
          {(['form', 'json'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => {
                if (tab === activeTab) return;
                if (tab === 'json') {
                  setJsonText(JSON.stringify(props, null, 2));
                  setJsonError(null);
                }
                setActiveTab(tab);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium text-[var(--color-text-muted)] aria-pressed:bg-[var(--color-surface)] aria-pressed:text-[var(--color-text)] aria-pressed:shadow-sm"
            >
              {tab === 'form' ? <><SlidersHorizontal size={13} />{vi ? 'Thuộc tính' : 'Properties'}</> : <><Braces size={13} /> JSON</>}
            </button>
          ))}
        </div>
      )}
      {activeTab === 'form' && (
        <>
          <div className="flex items-center gap-2">
            <div className="flex items-center min-w-0 flex-1 gap-2 rounded-md px-2 border border-[var(--color-border)] focus-within:border-[var(--color-text-muted)]">
              <Search size={13} className="shrink-0 text-[var(--color-text-faint)]" />
              <input
                aria-label={vi ? 'Tìm thuộc tính' : 'Find properties'}
                placeholder={vi ? 'Tìm thuộc tính…' : 'Find properties…'}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && search) { event.stopPropagation(); setSearch(''); }
                }}
                className="flex-1 min-w-0 bg-transparent py-1.5 text-xs outline-none"
              />
              {search && (
                <button type="button" aria-label={vi ? 'Xóa tìm kiếm' : 'Clear search'} onClick={() => setSearch('')}>
                  <X size={13} />
                </button>
              )}
            </div>
            {!filtering && (
              <button
                type="button"
                title={hasOpen ? (vi ? 'Thu gọn tất cả' : 'Collapse all') : (vi ? 'Mở rộng tất cả' : 'Expand all')}
                onClick={() => setCollapsed(hasOpen ? groups.map(({ id }) => id) : [])}
                className="p-1.5 rounded text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]"
              >
                {hasOpen ? <ChevronsDownUp size={15} /> : <ChevronsUpDown size={15} />}
              </button>
            )}
          </div>

          {!groups.length && (
            <p className="py-4 text-center text-xs text-[var(--color-text-muted)]">
              {vi ? 'Không tìm thấy thuộc tính.' : 'No matching properties.'}
            </p>
          )}
          {groups.map(({ id, fields, vi: labelVi, en: labelEn }) => {
            const expanded = filtering || !collapsed.includes(id);
            return (
              <section key={id} className="border-t border-[var(--color-border)]">
                <button
                  type="button"
                  aria-expanded={expanded}
                  disabled={filtering}
                  onClick={() => setCollapsed((state) => expanded ? [...state, id] : state.filter((key) => key !== id))}
                  className="flex w-full gap-2 items-center pt-3 text-xs font-semibold text-left"
                >
                  <ChevronDown size={13} className={expanded ? '' : '-rotate-90'} />
                  {vi ? labelVi : labelEn}
                  <span className="ml-auto font-normal text-[var(--color-text-faint)]">{fields.length}</span>
                </button>
                <div hidden={!expanded} className="space-y-3 pt-3 pb-1">
                  {fields.map(([key, field]) => (
                    <div
                      key={key}
                      ref={(el) => { fieldRefs.current[key] = el; }}
                      className="min-w-0 rounded"
                    >
                      {bindings?.[key] && (
                        <p className="flex gap-1.5 items-center text-[11px] text-[var(--color-text-muted)] mb-1">
                          <Database size={12} />
                          {vi ? 'Trang dùng dữ liệu động cho trường này.' : 'This field uses dynamic data on the page.'}
                        </p>
                      )}
                      <FieldRenderer
                        fieldKey={key}
                        schema={field}
                        value={get(props, key)}
                        allProps={props}
                        onChange={handleFieldChange}
                        sectionId={sectionId}
                      />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}

      {activeTab === 'json' && (
        <div className="space-y-3">
          <textarea
            aria-label="JSON"
            value={jsonText}
            rows={16}
            spellCheck={false}
            onChange={(event) => { setJsonText(event.target.value); setJsonError(null); }}
            className="w-full px-3 py-3 rounded-md bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] font-mono text-xs leading-relaxed focus:outline-none focus:border-[var(--color-text-muted)] resize-y"
          />
          {jsonError && (
            <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2 break-words">
              {jsonError}
            </p>
          )}
          <button type="button" onClick={applyJson}
            className="w-full py-2 rounded-md bg-[var(--color-text)] text-[var(--color-bg)] text-xs font-medium">
            {vi ? 'Áp dụng JSON' : 'Apply JSON'}
          </button>
        </div>
      )}
    </div>
  );
};
