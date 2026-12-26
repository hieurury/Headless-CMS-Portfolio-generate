import { useMemo } from 'react';
import type { ProjectTheme } from '@cms/layout-core/design';
import { AVAILABLE_FONTS } from '../../core/types/layout.types';
import { Select, ColorPicker, NumberInput } from '../../components/ui/fields';

type ColorFieldKey = 'primary' | 'secondary' | 'background' | 'text';
type FontFieldKey = 'font' | 'headingFont';
type NumberFieldKey = 'bodySize' | 'radius';
type ThemeFieldKey = ColorFieldKey | FontFieldKey | NumberFieldKey;

const BODY_SIZE_MIN = 12;
const BODY_SIZE_MAX = 32;
const RADIUS_MIN = 0;
const RADIUS_MAX = 40;

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

const COLOR_FIELDS: ReadonlyArray<{
  key: ColorFieldKey;
  labelVi: string;
  labelEn: string;
  shortVi: string;
  shortEn: string;
}> = [
  { key: 'primary', labelVi: 'Màu chính', labelEn: 'Primary', shortVi: 'Chính', shortEn: 'Primary' },
  { key: 'secondary', labelVi: 'Màu phụ', labelEn: 'Secondary', shortVi: 'Phụ', shortEn: 'Second' },
  { key: 'background', labelVi: 'Màu nền', labelEn: 'Background', shortVi: 'Nền', shortEn: 'Bg' },
  { key: 'text', labelVi: 'Màu chữ', labelEn: 'Text', shortVi: 'Chữ', shortEn: 'Text' },
];

function isValidHex(value: string | undefined): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

function clampInteger(value: number, min: number, max: number): number | null {
  if (!Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function ThemeFields({
  theme,
  onChange,
  vi,
}: {
  theme: ProjectTheme;
  onChange: (theme: ProjectTheme) => void;
  vi: boolean;
}) {
  const fontOptions = useMemo(
    () => [
      { label: vi ? 'Mặc định' : 'Default', value: '' },
      ...AVAILABLE_FONTS.filter((font) => font.trim().length > 0).map((font) => ({
        label: font,
        value: font,
      })),
    ],
    [vi],
  );

  const hasThemeValues =
    theme.primary !== undefined ||
    theme.secondary !== undefined ||
    theme.background !== undefined ||
    theme.text !== undefined ||
    theme.font !== undefined ||
    theme.headingFont !== undefined ||
    theme.bodySize !== undefined ||
    theme.radius !== undefined;

  const clearField = (key: ThemeFieldKey) => {
    if (theme[key] === undefined) return;
    const next: ProjectTheme = { ...theme };
    delete next[key];
    onChange(next);
  };

  const handleColorChange = (key: ColorFieldKey, color: string) => {
    const trimmed = color.trim();
    const next: ProjectTheme = { ...theme };
    if (!trimmed || trimmed.toLowerCase() === 'transparent') {
      delete next[key];
    } else {
      next[key] = trimmed;
    }
    onChange(next);
  };

  const handleFontChange = (key: FontFieldKey, value: string) => {
    const trimmed = value.trim();
    const next: ProjectTheme = { ...theme };
    if (!trimmed) {
      delete next[key];
    } else {
      next[key] = trimmed;
    }
    onChange(next);
  };

  const handleNumberChange = (key: NumberFieldKey, value: number, min: number, max: number) => {
    const clamped = clampInteger(value, min, max);
    const next: ProjectTheme = { ...theme };
    if (clamped === null) {
      delete next[key];
    } else {
      next[key] = clamped;
    }
    onChange(next);
  };

  const handleReset = () => {
    if (!hasThemeValues) return;
    onChange({});
  };

  return (
    <div className="w-full space-y-3 text-xs text-[var(--color-text)]">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          {vi ? 'Chủ đề dự án' : 'Project theme'}
        </span>
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasThemeValues}
          aria-label={vi ? 'Đặt lại toàn bộ chủ đề' : 'Reset entire theme'}
          className="shrink-0 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-muted)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {vi ? 'Đặt lại' : 'Reset'}
        </button>
      </div>

      <p className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
        {vi
          ? 'Áp dụng cho mọi trang sau khi xuất bản thiết kế.'
          : 'Applies to all Pages after publishing the design.'}
      </p>

      <div
        className="space-y-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5"
        aria-label={vi ? 'Tóm tắt bảng màu và thông số chủ đề' : 'Theme swatch and token summary'}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {COLOR_FIELDS.map((field) => {
            const rawValue = theme[field.key];
            const validHex = isValidHex(rawValue) ? rawValue.trim() : undefined;
            const fieldLabel = vi ? field.labelVi : field.labelEn;
            const shortLabel = vi ? field.shortVi : field.shortEn;

            return (
              <div key={field.key} className="min-w-0 space-y-1">
                <div className="relative">
                  <div
                    title={
                      validHex ? `${fieldLabel}: ${validHex}` : `${fieldLabel}: ${vi ? 'Chưa đặt' : 'Unset'}`
                    }
                    className={`h-6 w-full rounded border border-[var(--color-border)] ${
                      validHex ? '' : 'border-dashed bg-transparent'
                    }`}
                    style={validHex ? { backgroundColor: validHex } : undefined}
                  />
                  {rawValue !== undefined ? (
                    <button
                      type="button"
                      onClick={() => clearField(field.key)}
                      aria-label={vi ? `Xóa ${field.labelVi}` : `Clear ${field.labelEn}`}
                      title={vi ? `Xóa ${field.labelVi}` : `Clear ${field.labelEn}`}
                      className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[9px] leading-none text-[var(--color-text-muted)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-text-muted)]"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
                <div className="truncate text-[10px] leading-tight text-[var(--color-text-muted)]">
                  {shortLabel}
                </div>
                <div className="truncate font-mono text-[9px] leading-tight text-[var(--color-text-muted)]">
                  {rawValue ?? '—'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1 border-t border-[var(--color-border)] pt-2 text-[10px] text-[var(--color-text-muted)]">
          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0">{vi ? 'Tiêu đề' : 'Heading'}</span>
            <span
              className="truncate text-right text-[var(--color-text)]"
              style={theme.headingFont ? { fontFamily: theme.headingFont } : undefined}
              title={theme.headingFont}
            >
              {theme.headingFont ?? (vi ? 'Mặc định' : 'Default')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0">{vi ? 'Nội dung' : 'Body'}</span>
            <span
              className="truncate text-right text-[var(--color-text)]"
              style={theme.font ? { fontFamily: theme.font } : undefined}
              title={theme.font}
            >
              {theme.font ?? (vi ? 'Mặc định' : 'Default')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono">
              {vi ? 'Cỡ chữ' : 'Size'}: {theme.bodySize !== undefined ? `${theme.bodySize}px` : '—'}
            </span>
            <span className="flex items-center gap-1.5 font-mono">
              <span>
                {vi ? 'Bo góc' : 'Radius'}: {theme.radius !== undefined ? `${theme.radius}px` : '—'}
              </span>
              <span
                aria-hidden="true"
                className={`inline-block h-3.5 w-3.5 shrink-0 border border-[var(--color-border)] ${
                  theme.radius === undefined ? 'border-dashed' : ''
                }`}
                style={theme.radius !== undefined ? { borderRadius: `${theme.radius}px` } : undefined}
              />
            </span>
          </div>
        </div>
      </div>

      <section className="space-y-2 border-t border-[var(--color-border)] pt-3">
        <h3 className="text-[11px] font-medium text-[var(--color-text-muted)]">
          {vi ? 'Màu sắc (Hex)' : 'Colors (Hex)'}
        </h3>
        <div className="space-y-2">
          {COLOR_FIELDS.map((field) => (
            <ColorPicker
              key={field.key}
              label={vi ? field.labelVi : field.labelEn}
              value={theme[field.key] ?? ''}
              onValueChange={(color) => handleColorChange(field.key, color)}
              compact
              allowTransparent={false}
            />
          ))}
        </div>
      </section>

      <section className="space-y-2 border-t border-[var(--color-border)] pt-3">
        <h3 className="text-[11px] font-medium text-[var(--color-text-muted)]">
          {vi ? 'Kiểu chữ' : 'Typography'}
        </h3>
        <div className="space-y-2">
          <div>{vi ? 'Phông tiêu đề' : 'Heading font'}</div>
          <Select
            label={vi ? 'Phông tiêu đề' : 'Heading font'}
            value={theme.headingFont ?? ''}
            onValueChange={(value) => handleFontChange('headingFont', value)}
            options={fontOptions}
          />
          <div>{vi ? 'Phông nội dung' : 'Body font'}</div>
          <Select
            label={vi ? 'Phông nội dung' : 'Body font'}
            value={theme.font ?? ''}
            onValueChange={(value) => handleFontChange('font', value)}
            options={fontOptions}
          />
          <NumberInput
            scrubLabel={vi ? 'Cỡ chữ' : 'Size'}
            label={vi ? 'Cỡ chữ (12–32 px)' : 'Body size (12–32 px)'}
            value={theme.bodySize}
            onValueChange={(value) => handleNumberChange('bodySize', value, BODY_SIZE_MIN, BODY_SIZE_MAX)}
            min={BODY_SIZE_MIN}
            max={BODY_SIZE_MAX}
            onClear={() => clearField('bodySize')}
            commitOnBlur
          />
        </div>
      </section>

      <section className="space-y-2 border-t border-[var(--color-border)] pt-3">
        <h3 className="text-[11px] font-medium text-[var(--color-text-muted)]">
          {vi ? 'Hình khối' : 'Shape'}
        </h3>
        <NumberInput
          scrubLabel={vi ? 'Bo góc' : 'Radius'}
          label={vi ? 'Bo góc (0–40 px)' : 'Border radius (0–40 px)'}
          value={theme.radius}
          onValueChange={(value) => handleNumberChange('radius', value, RADIUS_MIN, RADIUS_MAX)}
          min={RADIUS_MIN}
          max={RADIUS_MAX}
          onClear={() => clearField('radius')}
          commitOnBlur
        />
      </section>
    </div>
  );
}
