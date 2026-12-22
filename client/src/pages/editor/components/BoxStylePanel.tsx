import { ColorPicker, Input, NumberInput, Select, Slider, Switch } from '../../../components/ui/fields';
import { panelSearch } from './panelSearch';
import { useId, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { resolveStyle, validStyle } from '@cms/layout-core/responsive';
import type { Breakpoint, LayoutSection } from '../../../core/types/layout.types';
import { useUIStore } from '../../../store/uiStore';
import './boxStylePanel.css';

type Value = string | number | boolean;
interface BoxStyleProps {
  section: LayoutSection;
  mode: Breakpoint;
  search: string;
  onSet: (key: string, value: Value | undefined) => void;
}

const labels = {
  visible: ['Hiển thị', 'Visibility'],
  gridColumns: ['Số cột', 'Columns'],
  width: ['Rộng', 'Width'],
  height: ['Cao', 'Height'],
  minWidth: ['Rộng tối thiểu', 'Min width'],
  maxWidthCss: ['Rộng tối đa', 'Max width'],
  minHeight: ['Cao tối thiểu', 'Min height'],
  maxHeight: ['Cao tối đa', 'Max height'],
  borderWidth: ['Độ dày', 'Thickness'],
  borderStyle: ['Kiểu viền', 'Border style'],
  borderColorCss: ['Màu viền', 'Border color'],
  borderRadiusCss: ['Bo góc', 'Radius'],
  opacity: ['Độ đậm', 'Opacity'],
  shadow: ['Đổ bóng', 'Shadow'],
  hoverEffect: ['Khi rê chuột', 'Hover'],
  transitionMs: ['Thời gian', 'Duration'],
} as const;
type Key = keyof typeof labels;
type Option = [string, string];

const groups: { title: [string, string]; keys: Key[] }[] = [
  { title: ['Bố cục', 'Layout'], keys: ['visible', 'gridColumns', 'width', 'height'] },
  {
    title: ['Giới hạn kích thước', 'Size limits'],
    keys: ['minWidth', 'maxWidthCss', 'minHeight', 'maxHeight'],
  },
  {
    title: ['Đường viền', 'Border'],
    keys: ['borderStyle', 'borderWidth', 'borderColorCss', 'borderRadiusCss'],
  },
  { title: ['Hiệu ứng', 'Effects'], keys: ['opacity', 'shadow', 'hoverEffect', 'transitionMs'] },
];

export function BoxStylePanel({ section, mode, onSet, search }: BoxStyleProps) {
  const vi = useUIStore((state) => state.language === 'vi');
  const lang = vi ? 0 : 1;
  const matches = panelSearch(search);
  const devices = {
    desktop: vi ? 'Máy tính' : 'Desktop',
    tablet: vi ? 'Máy tính bảng' : 'Tablet',
    mobile: vi ? 'Điện thoại' : 'Mobile',
  };

  return (
    <div className="cms-box-style">
      {groups.map(({ title, keys }) => {
        const fields = keys.filter(
          (key) =>
            (key !== 'gridColumns' || section.type === 'columns') && matches(...title, key, ...labels[key]),
        );
        if (!fields.length) return null;
        const count = fields.filter((key) => section.responsive?.[mode]?.[key] !== undefined).length;
        return (
          <details key={title[1]} open>
            <summary>
              <ChevronDown size={13} aria-hidden />
              {title[lang]}
              {count > 0 && (
                <span title={vi ? 'Số thuộc tính đặt riêng tại đây' : 'Values set at this breakpoint'}>
                  {count}
                </span>
              )}
            </summary>
            {fields.map((key) => {
              const { value, source } = resolveStyle(section.responsive, mode, key);
              const local = source === mode;
              const name = labels[key][lang];
              const reset = (vi ? 'Đặt lại ' : 'Reset ') + name;
              const origin =
                source && (local ? (vi ? 'Đặt riêng' : 'Local') : (vi ? 'Từ ' : 'From ') + devices[source]);
              return (
                <div className="cms-box-row" data-local={local} key={key}>
                  <div className="cms-box-label">
                    {name}
                    {origin && <small>{origin}</small>}
                  </div>
                  <Control
                    key={section.id + mode}
                    field={key}
                    label={name}
                    vi={vi}
                    value={value}
                    block={section.type}
                    change={(next) => onSet(key, next)}
                  />
                  <button
                    type="button"
                    disabled={!local}
                    title={reset}
                    aria-label={reset}
                    className="cms-box-reset"
                    onClick={() => onSet(key, undefined)}
                  >
                    <RotateCcw size={12} aria-hidden />
                  </button>
                </div>
              );
            })}
          </details>
        );
      })}
    </div>
  );
}

interface ControlProps {
  field: Key;
  label: string;
  block: string;
  value: Value | undefined;
  vi: boolean;
  change: (value: Value | undefined) => void;
}

function Control({ field, label, block, value, vi, change }: ControlProps) {
  const errorId = useId();
  const [error, setError] = useState(false);
  const [pendingUnit, setPendingUnit] = useState<string>();
  const none: Option = ['none', vi ? 'Không' : 'None'];
  const auto: Option = ['auto', vi ? 'Tự động' : 'Auto'];
  function set(next: Value | undefined) {
    const valid = next === undefined || validStyle(block, field, next);
    setError(!valid);
    if (valid) change(next);
    return valid;
  }

  if (field === 'visible') {
    return <Switch label={label} checked={value !== false} onCheckedChange={set} />;
  }

  const options: Partial<Record<Key, Option[]>> = {
    gridColumns: [auto, ...Array.from({ length: 12 }, (_, i): Option => [String(i + 1), String(i + 1)])],
    borderStyle: [
      none,
      ['solid', vi ? 'Liền' : 'Solid'],
      ['dashed', vi ? 'Nét đứt' : 'Dashed'],
      ['dotted', vi ? 'Chấm' : 'Dotted'],
    ],
    shadow: [none, ['sm', vi ? 'Nhỏ' : 'Small'], ['md', vi ? 'Vừa' : 'Medium'], ['lg', vi ? 'Lớn' : 'Large']],
    hoverEffect: [
      none,
      ['lift', vi ? 'Nâng lên' : 'Lift'],
      ['grow', vi ? 'Phóng to' : 'Grow'],
      ['fade', vi ? 'Mờ đi' : 'Fade'],
    ],
  };
  const choices = options[field];
  if (choices) {
    return (
      <Select
        label={label}
        value={String(value ?? '')}
        placeholder={vi ? 'Mặc định' : 'Default'}
        options={choices.map(([value, label]) => ({ value, label }))}
        onValueChange={(next) => set(field === 'gridColumns' && next !== 'auto' ? Number(next) : next)}
      />
    );
  }

  if (field === 'opacity' || field === 'transitionMs') {
    const max = field === 'opacity' ? 100 : 2000;
    const unit = field === 'opacity' ? '%' : 'ms';
    const initial = field === 'opacity' ? 100 : 180;
    return (
      <div className="cms-box-control">
        <Slider
          label={label + ' (' + unit + ')'}
          min={0}
          max={max}
          value={Number(value ?? initial)}
          onValueChange={set}
        />
        <NumberInput
          label={label}
          min={0}
          max={max}
          placeholder={String(initial)}
          value={typeof value === 'number' ? value : undefined}
          onValueChange={set}
          onClear={() => set(undefined)}
        />
        <span>{unit}</span>
      </div>
    );
  }

  if (field === 'borderColorCss') {
    return (
      <ColorPicker
        label={label}
        value={String(value ?? '')}
        allowTransparent={false}
        placeholder="#RRGGBB"
        compact
        onValueChange={(next) => set(next || undefined)}
      />
    );
  }

  // Keep incomplete input local until blur so entering decimals never clears the inherited value.
  const text = String(value ?? '');
  const size = field === 'width' || field === 'height';
  const limit = field === 'maxWidthCss' || field === 'maxHeight';
  const units = ['px', 'rem', 'em', 'vw', 'vh'];
  if (field !== 'borderWidth') units.push('%');
  const presets: Option[] = size
    ? [auto, ['fit-content', vi ? 'Vừa đủ' : 'Fit'], ['100%', vi ? 'Lấp đầy' : 'Fill']]
    : limit
      ? [none]
      : [];
  const length = text.match(/^([0-9.]+)([a-z%]+)$/);
  const currentUnit =
    length?.[2] ??
    pendingUnit ??
    (presets.some(([key]) => key === text) ? text : field === 'width' ? '%' : 'px');
  const defaultNumber = length?.[1] ?? (text === '0' ? text : '');
  const hint = field === 'width' && currentUnit === '%' ? '100' : '—';
  const message = vi ? 'Nhập kích thước hợp lệ, ví dụ 16px.' : 'Enter a valid size, e.g. 16px.';
  return (
    <div className="cms-box-value">
      <div className="cms-box-control">
        <Input
          bare
          key={text}
          type="text"
          aria-label={label}
          defaultValue={defaultNumber}
          placeholder={hint}
          aria-invalid={error}
          aria-describedby={error ? errorId : undefined}
          onBlur={(e) => {
            const input = e.currentTarget;
            const raw = input.value.trim();
            if (raw === defaultNumber) return;
            const unit = units.includes(currentUnit) ? currentUnit : 'px';
            const next = /^(?:\d+\.?\d*|\.\d+)$/.test(raw) ? raw + unit : raw;
            setPendingUnit(undefined);
            if (!set(next || undefined) || next === text) input.value = defaultNumber;
          }}
          onFocus={(e) => {
            setError(false);
            e.currentTarget.select();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.value = defaultNumber;
            if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
          }}
        />
        <Select
          className="cms-box-unit"
          label={(vi ? 'Đơn vị ' : 'Unit for ') + label}
          value={currentUnit}
          onValueChange={(unit) => {
            if (units.includes(unit) && !defaultNumber) {
              setPendingUnit(unit);
              return;
            }
            setPendingUnit(undefined);
            set(units.includes(unit) ? defaultNumber + unit : unit);
          }}
          options={[
            ...presets.map(([value, label]) => ({ value, label })),
            ...units.map((unit) => ({ value: unit, label: unit })),
          ]}
        />
      </div>
      {error && (
        <small id={errorId} role="alert">
          {message}
        </small>
      )}
    </div>
  );
}
