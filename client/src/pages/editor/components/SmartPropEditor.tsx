import { DesignContext } from '../../../features/design/DesignContext';
import { colorTokens, themeColors } from '@cms/layout-core/responsive';
import { fieldGroup } from '@cms/layout-core/catalog';
import {
  Checkbox,
  ColorPicker,
  Combobox,
  Input,
  NumberInput,
  SegmentedControl,
  Select,
  Slider,
  Textarea,
} from '../../../components/ui/fields';
import { resolveStyle, styleField, validStyle, validSpacing } from '@cms/layout-core/responsive';
import { useBreakpoint, responsiveSection } from '../../../core/renderer/responsive';
import type { LayoutSection, StyleValue } from '../../../core/types/layout.types';
import { BoxStylePanel } from './BoxStylePanel';
import React, { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Paintbrush,
  RotateCcw,
  icons as iconLibrary,
  type LucideIcon,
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
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  AlignLeft,
  AlignRight,
  AlignCenter,
} from 'lucide-react';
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

// ─── Sub-components ───────────────────────────────────────────────────────────

const Label: React.FC<{ children: React.ReactNode; description?: string }> = ({ children, description }) => (
  <div className="mb-1.5" title={description}>
    <label className="text-xs font-medium text-[var(--color-text)]">{children}</label>
  </div>
);

function SpacingInput({
  value,
  onChange,
  label,
  fieldKey,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  fieldKey: string;
}) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [draft, setDraft] = useState<{ index: number; text: string } | null>(null);
  const [t = '', r = t, b = t, l = r] = value.trim().split(/\s+/);
  const sides = [t, r, b, l];
  const labels = vi ? ['Trên', 'Phải', 'Dưới', 'Trái'] : ['Top', 'Right', 'Bottom', 'Left'];
  function changed(index: number, text: string) {
    const next = [...sides];
    next[index] = text.trim();
    if (next.every((v) => !v)) return '';
    return next.map((v) => (!v ? '0' : /^-?(?:\d+|\d*\.\d+)$/.test(v) && v !== '0' ? v + 'px' : v)).join(' ');
  }
  const invalid = draft !== null && !validSpacing(fieldKey, changed(draft.index, draft.text));
  return (
    <div>
      <Label>{label}</Label>
      <div className="grid grid-cols-2 gap-2">
        {sides.map((side, i) => (
          <label key={i} className="text-[10px] text-[var(--color-text-muted)]">
            {labels[i]}
            <Input
              value={draft?.index === i ? draft.text : side}
              aria-label={label + ' ' + labels[i]}
              placeholder="0"
              aria-invalid={draft?.index === i && invalid}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const text = e.target.value;
                setDraft({ index: i, text });
                const next = changed(i, text);
                if (validSpacing(fieldKey, next)) onChange(next);
              }}
              onBlur={() => setDraft(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="text-center px-1 text-[var(--color-text)]"
            />
          </label>
        ))}
      </div>
      {invalid && (
        <div role="alert" className="text-xs text-red-500">
          {vi ? 'Dùng số, px, rem, em, %, vw hoặc vh.' : 'Use numbers, px, rem, em, %, vw or vh.'}
        </div>
      )}
    </div>
  );
}
// ─── IconPicker ───────────────────────────────────────────────────────────────

const IconPicker: React.FC<{
  value: string;
  onChange: (val: string) => void;
  hasPosition?: boolean;
  positionValue?: string;
  onPositionChange?: (val: string) => void;
}> = ({ value, onChange, hasPosition, positionValue, onPositionChange }) => {
  const vi = useUIStore((state) => state.language === 'vi');
  const icons = React.useMemo(
    () =>
      Object.entries(iconLibrary).map(([name, Icon]) => ({
        value: name,
        label: name,
        icon: <Icon size={14} />,
      })),
    [],
  );
  return (
    <div className="flex flex-col gap-2">
      <Combobox
        label={vi ? 'Biểu tượng' : 'Icon'}
        value={value}
        placeholder={vi ? 'Chọn biểu tượng' : 'Choose icon'}
        onValueChange={onChange}
        options={icons}
        maxResults={80}
      />
      {hasPosition && onPositionChange && (
        <SegmentedControl
          label={vi ? 'Vị trí biểu tượng' : 'Icon position'}
          value={positionValue === 'left' ? 'left' : 'right'}
          onValueChange={onPositionChange}
          options={[
            { value: 'left', label: vi ? 'Trái' : 'Left' },
            { value: 'right', label: vi ? 'Phải' : 'Right' },
          ]}
        />
      )}
    </div>
  );
};

function PageColorPicker({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  placeholder?: string;
}) {
  const design = React.useContext(DesignContext);
  const vi = useUIStore((state) => state.language === 'vi');
  const page = usePageStore((state) => state.current?.draft ?? state.current);
  const palette = page?.meta?.colors?.light;
  const colors = palette
    ? [palette.primary, palette.secondary, ...(palette.accents ?? [])].filter(
        (color): color is string => typeof color === 'string',
      )
    : [];
  const tokenIndex = colorTokens.indexOf(value);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {themeColors.map((key, i) => {
          const color = design?.theme[key];
          if (!color && i !== tokenIndex) return null;
          const name = vi ? ['Chính', 'Phụ', 'Chữ', 'Nền'][i] : key;
          return (
            <button
              type="button"
              key={key}
              aria-pressed={i === tokenIndex}
              title={color ? name : vi ? 'Chưa đặt màu chung' : 'Unset project color'}
              className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] px-1 py-1 text-[11px] aria-pressed:border-current"
              onClick={() => onChange(i === tokenIndex ? '' : colorTokens[i])}
            >
              <span
                className="size-3 rounded-full border border-current/20"
                style={{ backgroundColor: color }}
              />
              {name}
              {!color ? ' !' : ''}
            </button>
          );
        })}
      </div>
      <ColorPicker
        label={label}
        value={tokenIndex < 0 ? value : (design?.theme[themeColors[tokenIndex]] ?? '')}
        onValueChange={onChange}
        colors={colors}
        placeholder={placeholder}
      />
    </div>
  );
}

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

  const handleChange = useCallback((v: unknown) => onChange(fieldKey, v), [fieldKey, onChange]);

  // STRING
  if (schema.type === 'string') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <Input
          aria-label={schema.label}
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
          aria-label={schema.label}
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
      <div className="flex items-end gap-2" title={schema.description}>
        <NumberInput
          label={schema.label}
          scrubLabel={schema.label}
          value={Number(value ?? schema.min ?? 0)}
          min={schema.min}
          max={schema.max}
          step={schema.step}
          onValueChange={handleChange}
          commitOnBlur
        />
        {schema.min !== undefined && schema.max !== undefined && (
          <Slider
            label={schema.label}
            min={schema.min}
            max={schema.max}
            step={schema.step}
            value={Number(value ?? schema.min)}
            onValueChange={handleChange}
            className="mb-1"
          />
        )}
      </div>
    );
  }

  if (schema.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-xs" title={schema.description}>
        <Checkbox label={schema.label} checked={Boolean(value)} onCheckedChange={handleChange} />
        {schema.label}
      </label>
    );
  }

  // SPACING
  if (schema.type === 'spacing') {
    return (
      <SpacingInput
        fieldKey={fieldKey}
        value={(value as string) ?? ''}
        onChange={handleChange}
        label={schema.label}
      />
    );
  }

  // SELECT
  if (schema.type === 'select') {
    const icons: Record<string, LucideIcon> = {
      left: AlignLeft,
      right: AlignRight,
      center: AlignCenter,
      row: ArrowRight,
      column: ArrowDown,
      'row-reverse': ArrowLeft,
      'column-reverse': ArrowUp,
    };
    const options = (schema.options ?? []).map((opt) => {
      const Icon = icons[opt];
      return { value: opt, label: opt, icon: Icon && <Icon size={15} /> };
    });
    const Control =
      options.length > 1 &&
      (options.every((option) => option.icon) ||
        (options.length <= 3 && options.every((option) => option.label.length <= 7)))
        ? SegmentedControl
        : Select;
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <Control
          label={schema.label}
          value={String(value ?? options[0]?.value ?? '')}
          onValueChange={handleChange}
          options={options}
        />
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
          onPositionChange={schema.hasPosition ? (val) => onChange('iconPosition', val) : undefined}
        />
      </div>
    );
  }

  // COLOR
  if (schema.type === 'color') {
    return (
      <div>
        <Label description={schema.description}>{schema.label}</Label>
        <PageColorPicker
          label={schema.label}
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
    const items: Record<string, unknown>[] = Array.isArray(value)
      ? value.filter((item) => item && typeof item === 'object' && !Array.isArray(item))
      : [];
    const itemSchema = schema.itemSchema ?? {};
    const isSimpleString =
      Object.keys(itemSchema).length === 1 && Object.values(itemSchema)[0]?.type === 'string';
    const simpleKey = isSimpleString ? Object.keys(itemSchema)[0] : null;

    const addItem = () => {
      const newItem: Record<string, unknown> = {};
      if (simpleKey) {
        newItem[simpleKey] = '';
      } else {
        Object.entries(itemSchema).forEach(([k, s]) => {
          newItem[k] = s.type === 'boolean' ? false : s.type === 'number' ? 0 : s.type === 'array' ? [] : '';
        });
      }
      handleChange([...items, newItem]);
    };

    const updateItem = (idx: number, itemKey: string, val: unknown) => {
      const next = items.map((item, i) => (i === idx ? { ...item, [itemKey]: val } : item));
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
      <div className={`${depth > 0 ? 'pl-3 border-l border-[var(--color-border)]' : ''}`}>
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="flex items-center gap-2 w-full text-left mb-2"
        >
          <Label>{schema.label}</Label>
          <span className="ml-auto text-[var(--color-text-faint)]">
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
          <span className="text-xs text-[var(--color-text-faint)] font-mono">{items.length}</span>
        </button>

        {expanded && (
          <div className="space-y-3">
            {items.map((item, idx) => {
              // Simple string array (e.g. highlights = [{value: '...'}])
              if (simpleKey) {
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <GripVertical size={14} className="text-[var(--color-text-faint)] shrink-0" />
                    <Input
                      type="text"
                      value={(item[simpleKey] as string) ?? ''}
                      placeholder={itemSchema[simpleKey]?.placeholder}
                      onChange={(e) => updateItem(idx, simpleKey, e.target.value)}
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
              <Plus size={13} /> {tr.addItem.replace('{item}', schema.itemLabel ?? 'Item')}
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
        <span className="text-xs text-[var(--color-text-faint)]">{tr.rawJson}</span>
        <button
          onClick={() => setShowRaw((p) => !p)}
          className="text-xs text-[var(--color-text-faint)] hover:text-[var(--color-text)] font-semibold"
        >
          {showRaw ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
      {showRaw && (
        <Textarea
          aria-label={schema.label}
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
  const vi = useUIStore((state) => state.language === 'vi');
  const [collapsed, setCollapsed] = useState(false);

  // First string field as preview label
  const previewKey = Object.entries(itemSchema).find(([, s]) => s.type === 'string')?.[0];
  const previewValue = previewKey
    ? (typeof item[previewKey] === 'string' ? item[previewKey] : '') || `${itemLabel} ${idx + 1}`
    : `${itemLabel} ${idx + 1}`;

  return (
    <div className="border border-[var(--color-border)] rounded-sm overflow-hidden bg-[var(--color-surface)]">
      {/* Card header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-[var(--color-surface-2)]">
        <GripVertical size={14} className="text-slate-700 shrink-0" />
        <button
          type="button"
          onClick={() => setCollapsed((p) => !p)}
          className="flex-1 text-left text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] truncate"
        >
          {collapsed ? '▶' : '▼'} {previewValue}
        </button>
        <button
          type="button"
          aria-label={(vi ? 'Di chuyển lên' : 'Move up') + ' ' + itemLabel + ' ' + (idx + 1)}
          onClick={onMoveUp}
          disabled={idx === 0}
          className="p-1 text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30"
        >
          <ChevronUp size={12} />
        </button>
        <button
          type="button"
          aria-label={(vi ? 'Di chuyển xuống' : 'Move down') + ' ' + itemLabel + ' ' + (idx + 1)}
          onClick={onMoveDown}
          disabled={idx === total - 1}
          className="p-1 text-[var(--color-text-faint)] hover:text-[var(--color-text)] disabled:opacity-30"
        >
          <ChevronDown size={12} />
        </button>
        <button
          type="button"
          aria-label={(vi ? 'Xóa' : 'Remove') + ' ' + itemLabel + ' ' + (idx + 1)}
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
  { id: 'content', vi: 'Nội dung', en: 'Content' },
  { id: 'layout', vi: 'Bố cục', en: 'Layout' },
  { id: 'spacing', vi: 'Khoảng cách', en: 'Spacing' },
  { id: 'size', vi: 'Kích thước', en: 'Size' },
  { id: 'type', vi: 'Kiểu chữ', en: 'Typography' },
  { id: 'style', vi: 'Kiểu hiển thị', en: 'Appearance' },
  { id: 'colors', vi: 'Màu sắc và nền', en: 'Colors and background' },
  { id: 'other', vi: 'Thuộc tính khác', en: 'Other properties' },
];

interface SmartPropEditorProps {
  section: LayoutSection;
  onStyleChange: (key: string | null, value?: StyleValue) => void;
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
  section,
  onStyleChange,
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
  const schema: ReturnType<typeof localizeSchema> = baseSchema
    ? localizeSchema(baseSchema, sectionType, translations, vi)
    : {};
  const mode = useBreakpoint();
  const devices = vi
    ? { desktop: 'Máy tính', tablet: 'Máy tính bảng', mobile: 'Điện thoại' }
    : { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };
  const count = Object.keys(section.responsive?.[mode] ?? {}).length;
  const { section: effective, hidden } = responsiveSection(section, mode);
  const formControl = componentRegistry.getEntry(sectionType)?.category === 'forms';
  const [activeTab, setActiveTab] = useState<'form' | 'style' | 'json'>(!baseSchema ? 'json' : formControl ? 'form' : 'style');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(props, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const fieldRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const matches = panelSearch(search);
  const groups = propertyGroups
    .map((group) => ({
      ...group,
      fields: Object.entries(schema).filter(
        ([key, field]) =>
          (activeTab === 'style') === Boolean(styleField(sectionType, key)) &&
          fieldGroup(sectionType, key, field) === group.id &&
          matches(key, field.label, baseSchema?.[key]?.label, group.vi, group.en),
      ),
    }))
    .filter((group) => group.fields.length);
  const filtering = !!search.trim();
  const hasOpen = groups.some((group) => !collapsed.includes(group.id));

  // A field picked on the canvas takes precedence over the current filter or closed group.
  React.useEffect(() => {
    if (!focusFieldKey || !baseSchema?.[focusFieldKey]) return;
    setActiveTab(styleField(sectionType, focusFieldKey) ? 'style' : 'form');
    setSearch('');
    setCollapsed((prev) =>
      prev.filter((id) => id !== fieldGroup(sectionType, focusFieldKey, baseSchema?.[focusFieldKey])),
    );
    const frame = requestAnimationFrame(() => {
      const el = fieldRefs.current[focusFieldKey];
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.animate([{ boxShadow: '0 0 0 2px var(--color-text-muted)' }, { boxShadow: 'none' }], 1200);
    });
    return () => cancelAnimationFrame(frame);
  }, [baseSchema, focusFieldKey, sectionType]);

  const handleFieldChange = useCallback(
    (key: string, value: unknown) => {
      if (styleField(sectionType, key)) {
        if (validStyle(sectionType, key, value)) onStyleChange(key, value);
      } else onChange({ [key]: value });
    },
    [sectionType, onChange, onStyleChange],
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
          <Input
            bare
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
          {(['form', 'style', 'json'] as const).map((tab) => (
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
                setSearch('');
                setActiveTab(tab);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium text-[var(--color-text-muted)] aria-pressed:bg-[var(--color-surface)] aria-pressed:text-[var(--color-text)] aria-pressed:shadow-sm"
            >
              {tab === 'form' ? (
                <>
                  <SlidersHorizontal size={13} />
                  {vi ? 'Chung' : 'General'}
                </>
              ) : tab === 'style' ? (
                <>
                  <Paintbrush size={13} />
                  {vi ? 'Kiểu' : 'Style'}
                </>
              ) : (
                <>
                  <Braces size={13} /> JSON
                </>
              )}
            </button>
          ))}
        </div>
      )}
      {activeTab === 'form' && sectionType === 'form' && (
        <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
          {vi
            ? 'Chọn Thêm để chèn trường. Sau khi xuất bản, mở Phản hồi trong dự án để xem lời nhắn.'
            : 'Use Add to insert fields. After publishing, open Submissions in the project to read messages.'}
        </p>
      )}
      {activeTab === 'style' ? (
        <div className="text-xs space-y-1 text-[var(--color-text-muted)]">
          <div className="flex items-center gap-1">
            <strong className="text-[var(--color-text)]">{devices[mode]}</strong>
            {count > 0 && (
              <button
                type="button"
                className="ml-auto flex items-center gap-1 hover:underline"
                onClick={() => onStyleChange(null)}
              >
                <RotateCcw size={12} />
                {vi ? 'Xóa ghi đè' : 'Reset overrides'} ({count})
              </button>
            )}
          </div>
          <p>
            {mode === 'desktop'
              ? vi
                ? 'Kiểu gốc cho cả ba màn hình.'
                : 'Base styles for all screens.'
              : mode === 'tablet'
                ? vi
                  ? 'Thay đổi áp dụng cho tablet và điện thoại.'
                  : 'Changes affect tablets and phones.'
                : vi
                  ? 'Thay đổi chỉ áp dụng cho điện thoại.'
                  : 'Changes affect phones only.'}
          </p>
          {hidden && (
            <p className="font-medium text-amber-600">
              {vi
                ? 'Đã ẩn ở kích thước này. Chọn lại từ bảng Lớp.'
                : 'Hidden at this width. Select again in Layers.'}
            </p>
          )}
        </div>
      ) : (
        <p className="text-xs text-[var(--color-text-muted)]">
          {vi ? 'Chỉnh sửa ở đây áp dụng cho tất cả màn hình.' : 'Edits here apply to all screen sizes.'}
        </p>
      )}
      {activeTab !== 'json' && (
        <>
          <div className="flex items-center gap-2">
            <div className="flex items-center min-w-0 flex-1 gap-2 rounded-md px-2 border border-[var(--color-border)] focus-within:border-[var(--color-text-muted)]">
              <Search size={13} className="shrink-0 text-[var(--color-text-faint)]" />
              <Input
                bare
                aria-label={vi ? 'Tìm thuộc tính' : 'Find properties'}
                placeholder={vi ? 'Tìm thuộc tính…' : 'Find properties…'}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && search) {
                    event.stopPropagation();
                    setSearch('');
                  }
                }}
                className="flex-1 min-w-0 bg-transparent py-1.5 text-xs outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label={vi ? 'Xóa tìm kiếm' : 'Clear search'}
                  onClick={() => setSearch('')}
                >
                  <X size={13} />
                </button>
              )}
            </div>
            {!filtering && (
              <button
                type="button"
                title={
                  hasOpen ? (vi ? 'Thu gọn tất cả' : 'Collapse all') : vi ? 'Mở rộng tất cả' : 'Expand all'
                }
                onClick={() => setCollapsed(hasOpen ? groups.map(({ id }) => id) : [])}
                className="p-1.5 rounded text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]"
              >
                {hasOpen ? <ChevronsDownUp size={15} /> : <ChevronsUpDown size={15} />}
              </button>
            )}
          </div>

          {activeTab === 'style' && (
            <BoxStylePanel mode={mode} section={section} onSet={onStyleChange} search={search} />
          )}
          {!groups.length && activeTab === 'form' && (
            <p className="py-4 text-center text-xs text-[var(--color-text-muted)]">
              {filtering
                ? vi
                  ? 'Không tìm thấy thuộc tính.'
                  : 'No matching properties.'
                : vi
                  ? 'Chọn tab Kiểu để chỉnh giao diện của lớp này.'
                  : 'Choose Style to customize this layer.'}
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
                  onClick={() =>
                    setCollapsed((state) => (expanded ? [...state, id] : state.filter((key) => key !== id)))
                  }
                  className="flex w-full gap-2 items-center pt-3 text-xs font-semibold text-left"
                >
                  <ChevronDown size={13} className={expanded ? '' : '-rotate-90'} />
                  {vi ? labelVi : labelEn}
                  <span className="ml-auto font-normal text-[var(--color-text-faint)]">{fields.length}</span>
                </button>
                <div hidden={!expanded} className="space-y-3 pt-3 pb-1">
                  {fields.map(([key, field]) => (
                    <div
                      key={activeTab === 'style' ? mode + key : key}
                      ref={(el) => {
                        fieldRefs.current[key] = el;
                      }}
                      className="min-w-0 rounded"
                    >
                      {activeTab === 'style' &&
                        mode !== 'desktop' &&
                        (() => {
                          const source = resolveStyle(section.responsive, mode, key).source ?? 'desktop';
                          return source === mode ? (
                            <button
                              type="button"
                              className="mb-1 flex items-center gap-1 text-[11px] text-blue-500 hover:underline"
                              aria-label={(vi ? 'Đặt lại ' : 'Reset ') + field.label}
                              onClick={() => onStyleChange(key)}
                            >
                              <RotateCcw size={11} />
                              {vi ? 'Đặt riêng · Đặt lại' : 'Override · Reset'}
                            </button>
                          ) : (
                            <p className="mb-1 text-[11px] text-[var(--color-text-muted)]">
                              {vi ? 'Từ ' : 'From '}
                              {devices[source]}
                            </p>
                          );
                        })()}
                      {bindings?.[key] && (
                        <p className="flex gap-1.5 items-center text-[11px] text-[var(--color-text-muted)] mb-1">
                          <Database size={12} />
                          {vi
                            ? 'Trang dùng dữ liệu động cho trường này.'
                            : 'This field uses dynamic data on the page.'}
                        </p>
                      )}
                      <FieldRenderer
                        fieldKey={key}
                        schema={field}
                        value={get(effective.props, key)}
                        allProps={effective.props}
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
          <Textarea
            aria-label="JSON"
            value={jsonText}
            rows={16}
            spellCheck={false}
            onChange={(event) => {
              setJsonText(event.target.value);
              setJsonError(null);
            }}
            className="w-full px-3 py-3 rounded-md bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] font-mono text-xs leading-relaxed focus:outline-none focus:border-[var(--color-text-muted)] resize-y"
          />
          {jsonError && (
            <p
              role="alert"
              className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2 break-words"
            >
              {jsonError}
            </p>
          )}
          <button
            type="button"
            onClick={applyJson}
            className="w-full py-2 rounded-md bg-[var(--color-text)] text-[var(--color-bg)] text-xs font-medium"
          >
            {vi ? 'Áp dụng JSON' : 'Apply JSON'}
          </button>
        </div>
      )}
    </div>
  );
};
