import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Checkbox as Checks,
  Popover,
  RadioGroup as Radios,
  Select as Choices,
  Slider as Range,
  Switch as Toggle,
} from 'radix-ui';
import { Check, ChevronDown, Copy, Search } from 'lucide-react';
import clsx from 'clsx';
import { cn } from '@/lib/utils';
import { useUIStore } from '../../store/uiStore';
import { ScrollArea } from './scroll';
import './fields.css';

export function Input({ bare, className, ...props }: ComponentProps<'input'> & { bare?: boolean }) {
  return <input {...props} data-slot="input" className={cn(!bare && 'ui-field', className)} />;
}

export function Textarea({ bare, className, ...props }: ComponentProps<'textarea'> & { bare?: boolean }) {
  return (
    <textarea
      {...props}
      data-slot="textarea"
      className={cn(!bare && 'ui-field leading-relaxed', className)}
    />
  );
}

interface ChoiceProps {
  label: string;
  value: string;
  options: readonly { value: string; label: string; disabled?: boolean; icon?: ReactNode }[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  autoFocus?: boolean;
  maxResults?: number;
}

export function Select({
  value,
  options,
  label,
  onValueChange,
  disabled,
  className,
  placeholder,
  autoFocus,
}: ChoiceProps) {
  // Radix reserves "" for clearing the selection. Some CMS fields legitimately contain "".
  const selected = options.findIndex((option) => option.value === value);
  return (
    <Choices.Root
      value={selected < 0 ? '' : String(selected)}
      disabled={disabled}
      onValueChange={(index) => {
        const choice = index === '' ? undefined : options[Number(index)];
        if (choice && !choice.disabled) onValueChange(choice.value);
      }}
    >
      <Choices.Trigger
        data-slot="select-trigger"
        autoFocus={autoFocus}
        aria-label={label}
        className={cn('ui-field ui-select flex items-center justify-between gap-1', className)}
      >
        <Choices.Value placeholder={placeholder ?? value} />
        <Choices.Icon>
          <ChevronDown size={13} />
        </Choices.Icon>
      </Choices.Trigger>
      <Choices.Portal>
        <Choices.Content
          data-slot="select-content"
          position="popper"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          data-editor-chrome
          className="ui-floating ui-choices"
        >
          <Choices.Viewport>
            {options.map((option, index) => (
              <Choices.Item
                className="ui-option"
                key={option.value}
                value={String(index)}
                textValue={option.label}
                disabled={option.disabled}
              >
                <span className="w-4 shrink-0">
                  <Choices.ItemIndicator>
                    <Check size={13} />
                  </Choices.ItemIndicator>
                </span>
                <Choices.ItemText>{option.label}</Choices.ItemText>
              </Choices.Item>
            ))}
          </Choices.Viewport>
        </Choices.Content>
      </Choices.Portal>
    </Choices.Root>
  );
}

export function Combobox({
  value,
  options,
  label,
  onValueChange,
  disabled,
  placeholder,
  className,
  maxResults,
}: ChoiceProps) {
  const vi = useUIStore((state) => state.language === 'vi');
  const id = useId();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [index, setIndex] = useState(0);
  const selected = options.find((option) => option.value === value);
  const matches = open
    ? options.filter((option) => option.label.toLowerCase().includes(filter.trim().toLowerCase()))
    : [];
  const items = matches.slice(0, maxResults);
  const choose = (option: ChoiceProps['options'][number]) => {
    if (!option || option.disabled) return;
    onValueChange(option.value);
    setOpen(false);
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setFilter('');
        setIndex(0);
      }}
    >
      <Popover.Trigger
        disabled={disabled}
        aria-label={label}
        className={clsx('ui-field flex items-center gap-2', className)}
      >
        {selected?.icon}
        <span className="flex-1 text-left truncate">{selected?.label ?? (value || placeholder)}</span>
        <ChevronDown size={13} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-editor-chrome
          className="ui-floating ui-combo"
          aria-label={label}
          sideOffset={4}
          align="start"
          collisionPadding={8}
        >
          <div className="flex items-center gap-2 px-2 mb-1 border-b border-[var(--color-border)]">
            <Search size={13} />
            <Input
              bare
              role="combobox"
              aria-label={label}
              aria-controls={id}
              aria-expanded={open}
              aria-autocomplete="list"
              aria-activedescendant={items[index] ? id + '-' + index : undefined}
              placeholder={vi ? 'Tìm kiếm…' : 'Search…'}
              className="w-full min-w-0 py-2 outline-none"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setIndex(0);
                document.getElementById(id + '-0')?.scrollIntoView({ block: 'nearest' });
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || !items.length) return;
                if (event.key === 'Enter') {
                  event.preventDefault();
                  choose(items[index]);
                }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const next = (index + items.length + (event.key === 'ArrowDown' ? 1 : -1)) % items.length;
                  setIndex(next);
                  document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
                }
              }}
            />
          </div>
          <ScrollArea className="ui-combo-results">
            <div id={id} role="listbox" aria-label={label}>
              {items.map((item, i) => (
                <div
                  key={item.value}
                  id={id + '-' + i}
                  role="option"
                  aria-selected={item.value === value}
                  data-disabled={item.disabled || undefined}
                  aria-disabled={item.disabled}
                  data-highlighted={index === i || undefined}
                  className="ui-option"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => choose(item)}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                  {item.value === value && <Check size={13} className="ml-auto" />}
                </div>
              ))}
              {matches.length > items.length && (
                <div className="px-2 py-1 text-[var(--color-text-muted)]">
                  {vi ? 'Nhập thêm để thu hẹp kết quả' : 'Type to narrow results'}
                </div>
              )}
              {!items.length && <div className="p-2">{vi ? 'Không tìm thấy' : 'No results'}</div>}
            </div>
          </ScrollArea>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function RadioGroup({
  value,
  options,
  label,
  onValueChange,
  disabled,
  className,
  segmented,
}: ChoiceProps & { segmented?: boolean }) {
  return (
    <Radios.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      aria-label={label}
      orientation="horizontal"
      className={clsx('ui-radios', segmented && 'ui-segments', className)}
    >
      {options.map((option) => (
        <Radios.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          aria-label={option.label}
          title={option.label}
        >
          {!segmented && (
            <span className="size-3 rounded-full border grid place-items-center">
              <Radios.Indicator className="size-1.5 rounded-full bg-current" />
            </span>
          )}
          {option.icon ?? option.label}
        </Radios.Item>
      ))}
    </Radios.Root>
  );
}

export function SegmentedControl(props: ChoiceProps) {
  return <RadioGroup {...props} segmented />;
}

interface BinaryProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

export function Checkbox({ label, checked, disabled, onCheckedChange }: BinaryProps) {
  return (
    <Checks.Root
      aria-label={label}
      disabled={disabled}
      checked={checked}
      className="ui-check"
      onCheckedChange={(next) => onCheckedChange(next === true)}
    >
      <Checks.Indicator>
        <Check size={13} />
      </Checks.Indicator>
    </Checks.Root>
  );
}

export function Switch({ label, checked, disabled, onCheckedChange }: BinaryProps) {
  return (
    <Toggle.Root
      aria-label={label}
      className="ui-switch"
      disabled={disabled}
      checked={checked}
      onCheckedChange={onCheckedChange}
    >
      <Toggle.Thumb />
    </Toggle.Root>
  );
}

interface NumericProps {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onValueChange: (value: number) => void;
  className?: string;
}

export function Slider({
  label,
  min,
  max,
  step,
  disabled,
  onValueChange,
  value,
  className,
}: NumericProps & { value: number }) {
  return (
    <Range.Root
      className={clsx('ui-range', className)}
      min={min}
      max={max}
      value={[value]}
      step={step}
      disabled={disabled}
      onValueChange={([next]) => onValueChange(next)}
    >
      <Range.Track className="relative h-1 w-full rounded-full bg-[var(--color-border)]">
        <Range.Range className="absolute h-full rounded-full bg-[var(--color-text-muted)]" />
      </Range.Track>
      <Range.Thumb aria-label={label} className="block size-3 rounded-full bg-[var(--color-text)]" />
    </Range.Root>
  );
}

interface NumberInputProps extends NumericProps {
  value: number | undefined;
  scrubLabel?: string;
  placeholder?: string;
  autoFocus?: boolean;
  commitOnBlur?: boolean;
  onClear?: () => void;
}

export function NumberInput({
  label,
  value,
  onValueChange,
  className,
  min,
  max,
  step = 1,
  disabled,
  scrubLabel,
  placeholder,
  autoFocus,
  commitOnBlur,
  onClear,
}: NumberInputProps) {
  const id = useId();
  const drag = useRef<{ x: number; origin: number; pointerId: number } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const bounded = (next: number) => Math.max(min ?? -Infinity, Math.min(max ?? Infinity, next));
  return (
    <div className="ui-number">
      {scrubLabel && (
        <label
          htmlFor={id}
          className="ui-scrub"
          onPointerDown={(event) => {
            if (disabled || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, origin: value ?? min ?? 0, pointerId: event.pointerId };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start || start.pointerId !== event.pointerId) return;
            const next = bounded(start.origin + Math.trunc((event.clientX - start.x) / 3) * step);
            if (next !== value) {
              setDraft(null);
              onValueChange(next);
            }
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        >
          {scrubLabel}
        </label>
      )}
      <Input
        id={id}
        type="number"
        aria-label={label}
        value={draft ?? value ?? ''}
        className={className}
        disabled={disabled}
        autoFocus={autoFocus}
        step={step}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={({ currentTarget }) => {
          setDraft(currentTarget.value);
          if (!commitOnBlur && currentTarget.value && currentTarget.validity.valid)
            onValueChange(currentTarget.valueAsNumber);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.currentTarget.value = String(value ?? '');
          }
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
        onBlur={({ currentTarget }) => {
          setDraft(null);
          if (!currentTarget.value) return onClear?.();
          if (currentTarget.validity.stepMismatch) return;
          const next = bounded(currentTarget.valueAsNumber);
          if (Number.isFinite(next) && next !== value) onValueChange(next);
        }}
      />
    </div>
  );
}

interface ColorProps {
  label: string;
  value: string;
  onValueChange: (color: string) => void;
  placeholder?: string;
  colors?: readonly string[];
  allowTransparent?: boolean;
  compact?: boolean;
}

const hexColor = /^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i;

export function ColorPicker({
  label,
  value,
  onValueChange,
  placeholder,
  colors = [],
  allowTransparent = true,
  compact,
}: ColorProps) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const palette = [
    ...new Set([
      ...(allowTransparent ? ['transparent'] : []),
      '#ffffff',
      '#000000',
      ...colors.filter((c) => hexColor.test(c)),
      '#64748b',
      '#ef4444',
      '#f59e0b',
      '#10b981',
      '#3b82f6',
      '#8b5cf6',
      '#ec4899',
      '#e2e8f0',
    ]),
  ].slice(0, 10);
  const hex = hexColor.test(value) ? value.slice(1) : '000000';
  const full = hex.length < 6 ? Array.from(hex, (c) => c + c).join('') : hex;
  const bytes = full
    .padEnd(8, 'f')
    .match(/../g)!
    .map((pair) => parseInt(pair, 16));
  const valid = (text: string) =>
    !text || (allowTransparent && text === 'transparent') || hexColor.test(text);
  return (
    <div className="ui-field ui-color">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger aria-label={label} className="ui-swatch" style={{ backgroundColor: value }} />
        <Popover.Portal>
          <Popover.Content
            data-editor-chrome
            aria-label={label}
            align="start"
            sideOffset={5}
            collisionPadding={8}
            className="ui-floating w-52"
          >
            <div className="p-2 space-y-2">
              <div className="flex items-center justify-between">
                <span>{label}</span>
                <button
                  type="button"
                  title={vi ? 'Sao chép màu' : 'Copy color'}
                  disabled={!value}
                  className="p-1"
                  onClick={() => navigator.clipboard.writeText(value)}
                >
                  <Copy size={14} />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {palette.map((color) => (
                  <button
                    type="button"
                    className="ui-swatch"
                    title={color}
                    key={color}
                    aria-label={color}
                    aria-pressed={value === color}
                    style={{ backgroundColor: color }}
                    onClick={() => {
                      onValueChange(color);
                      setOpen(false);
                    }}
                  />
                ))}
              </div>
              {['R', 'G', 'B', 'A'].map((channel, i) => (
                <div key={channel} className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="w-3">{channel}</span>
                  <Slider
                    label={label + ' ' + channel}
                    min={0}
                    max={255}
                    value={bytes[i]}
                    onValueChange={(next) => {
                      const channels = [...bytes];
                      channels[i] = next;
                      if (channels[3] === 255) channels.pop();
                      onValueChange('#' + channels.map((c) => c.toString(16).padStart(2, '0')).join(''));
                    }}
                  />
                  <span className="w-6 text-right">{bytes[i]}</span>
                </div>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <Input
        bare
        className="w-0 min-w-0 flex-1 outline-none"
        aria-label={label + ' HEX'}
        value={draft ?? value}
        placeholder={placeholder}
        aria-invalid={draft !== null && !valid(draft)}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
        onChange={(event) => {
          const raw = event.target.value.trim();
          const next = /^[a-f\d]+$/i.test(raw) ? '#' + raw : raw;
          setDraft(next);
          if (valid(next)) onValueChange(next);
        }}
      />
      {!compact && (
        <button
          type="button"
          title={vi ? 'Sao chép màu' : 'Copy color'}
          className="p-1"
          disabled={!value}
          onClick={() => navigator.clipboard.writeText(value)}
        >
          <Copy size={14} />
        </button>
      )}
    </div>
  );
}
