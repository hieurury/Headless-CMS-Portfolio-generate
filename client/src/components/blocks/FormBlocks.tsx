import { useState, type ReactNode } from 'react';
import { blockCatalog } from '@cms/layout-core/catalog';
import type { FieldError } from '@cms/layout-core/forms';
import { fieldMessage, formStyle, submitStyle } from '../../features/forms/runtime';
import { Checkbox, RadioGroup, Select, Slider, Switch } from 'radix-ui';
import {
  AlignLeft,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDot,
  ClipboardList,
  ListCollapse,
  SlidersHorizontal,
  SquareCheck,
  Tag,
  TextCursorInput,
  ToggleRight,
} from 'lucide-react';
import { Input, Textarea } from '../ui/fields';
import { Button } from '../ui/primitives';
import { useUIStore } from '../../store/uiStore';

interface FieldProps {
  fieldError?: FieldError;
  sectionId: string;
  isEditing?: boolean;
  onLogicChange?: (value: string | number | boolean) => void;
  name?: string;
  label: string;
  required?: boolean;
  disabled?: boolean;
  size: 'small' | 'medium' | 'large';
}

interface TextProps extends FieldProps {
  placeholder?: string;
  defaultValue?: string;
}

const sizes = { small: 'text-sm', medium: 'text-base', large: 'text-lg' };
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';
const inputStyle = `w-full min-w-0 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] ${focus}`;
const controlId = (layer: string) => `cms-control-${layer}`;

function accessibility(field: FieldProps) {
  return field.fieldError
    ? {
        'aria-invalid': true,
        'aria-describedby': controlId(field.sectionId) + '-error',
      }
    : {};
}

function fieldAttributes(field: FieldProps) {
  const { name, disabled, required } = field;
  return {
    name: name || undefined,
    disabled,
    required,
    ...accessibility(field),
  };
}

function emitChange({ isEditing, disabled, onLogicChange }: FieldProps, value: string | number | boolean) {
  if (!isEditing && !disabled && typeof onLogicChange === 'function') onLogicChange(value);
}

function caption({ label, required }: FieldProps) {
  return (
    <>
      <span data-cms-field="label">{label}</span>
      {required && <span aria-hidden> *</span>}
    </>
  );
}

function Field({
  field,
  children,
  inline,
  group,
}: {
  field: FieldProps;
  children: ReactNode;
  inline?: boolean;
  group?: boolean;
}) {
  const id = controlId(field.sectionId);
  const vi = useUIStore((s) => s.language === 'vi');
  // Keep the canvas selectable while editing. Preview and live fields accept input locally.
  return (
    <div
      inert={field.isEditing}
      className={`min-w-0 ${sizes[field.size]} ${field.disabled ? 'opacity-60' : ''} ${inline ? 'flex flex-wrap items-center gap-2' : 'grid gap-1.5'}`}
    >
      {group ? (
        <span className="font-medium" id={id + '-caption'}>
          {caption(field)}
        </span>
      ) : (
        <label className={inline ? 'order-last' : 'font-medium'} htmlFor={id}>
          {caption(field)}
        </label>
      )}
      {children}
      {field.fieldError && (
        <p id={id + '-error'} className="order-last w-full text-sm font-medium text-[var(--color-error)]">
          {fieldMessage(field.fieldError, vi)}
        </p>
      )}
    </div>
  );
}

function TextInputBlock(props: TextProps & { inputType: string }) {
  if (!blockCatalog['text-input'].schema.inputType.options.includes(props.inputType)) {
    return props.isEditing && <SetupMessage vi="Chọn kiểu nhập liệu." en="Select the input type." />;
  }
  return (
    <Field field={props}>
      <Input
        bare
        id={controlId(props.sectionId)}
        {...fieldAttributes(props)}
        type={props.inputType}
        onChange={({ currentTarget }) => {
          if (currentTarget.type !== 'password') emitChange(props, currentTarget.value);
        }}
        className={inputStyle}
        placeholder={props.placeholder}
        key={props.defaultValue}
        defaultValue={props.defaultValue}
      />
    </Field>
  );
}

function TextareaBlock(props: TextProps & { rows: number }) {
  return (
    <Field field={props}>
      <Textarea
        bare
        id={controlId(props.sectionId)}
        {...fieldAttributes(props)}
        rows={props.rows}
        onChange={({ currentTarget }) => emitChange(props, currentTarget.value)}
        className={`${inputStyle} resize-y`}
        placeholder={props.placeholder}
        key={props.defaultValue}
        defaultValue={props.defaultValue}
      />
    </Field>
  );
}

function SetupMessage({ vi, en }: { vi: string; en: string }) {
  const language = useUIStore((s) => s.language);
  return <p className="text-sm text-[var(--color-text-muted)]">{language === 'vi' ? vi : en}</p>;
}

function validDate(value?: string) {
  if (!value) return true;
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000'))
    return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function DatePickerBlock(props: TextProps & { min: string; max: string }) {
  const { min, max, defaultValue } = props;
  if (
    ![min, max, defaultValue].every(validDate) ||
    (min && max && min > max) ||
    (defaultValue && ((min && defaultValue < min) || (max && defaultValue > max)))
  ) {
    return (
      props.isEditing && (
        <SetupMessage
          vi="Kiểm tra khoảng ngày và định dạng YYYY-MM-DD."
          en="Check the date range and YYYY-MM-DD format."
        />
      )
    );
  }
  return (
    <Field field={props}>
      <Input
        bare
        id={controlId(props.sectionId)}
        {...fieldAttributes(props)}
        type="date"
        onChange={({ currentTarget }) => emitChange(props, currentTarget.value)}
        className={inputStyle}
        min={min || undefined}
        max={max || undefined}
        key={defaultValue}
        defaultValue={defaultValue}
      />
    </Field>
  );
}

interface ChoiceProps extends TextProps {
  options: { label: string; value: string }[];
  direction?: 'row' | 'column';
}

function hasChoices({ options, defaultValue }: ChoiceProps) {
  if (!Array.isArray(options) || !options.length) return false;
  const values = new Set<string>();
  for (const item of options) {
    if (
      !item ||
      typeof item.label !== 'string' ||
      !item.label.trim() ||
      typeof item.value !== 'string' ||
      !item.value.trim() ||
      values.has(item.value)
    )
      return false;
    values.add(item.value);
  }
  return !defaultValue || values.has(defaultValue);
}

function ChoiceSetup() {
  return (
    <SetupMessage
      vi="Thêm tùy chọn có nhãn và giá trị riêng. Nếu đặt giá trị mặc định, hãy dùng một giá trị trong danh sách."
      en="Add options with labels and unique values. Any default must match a value in the list."
    />
  );
}

function SelectBlock(props: ChoiceProps) {
  if (!hasChoices(props)) return props.isEditing && <ChoiceSetup />;
  return (
    <Field field={props}>
      <Select.Root
        {...fieldAttributes(props)}
        key={props.defaultValue}
        defaultValue={props.defaultValue}
        onValueChange={(value) => emitChange(props, value)}
      >
        <Select.Trigger
          {...accessibility(props)}
          id={controlId(props.sectionId)}
          className={`${inputStyle} flex items-center justify-between gap-2`}
        >
          <Select.Value placeholder={props.placeholder} />
          <Select.Icon>
            <ChevronDown size={16} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            className={`z-[1000] max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-md ${sizes[props.size]}`}
          >
            <Select.Viewport className="p-1">
              {props.options.map(({ label, value }) => (
                <Select.Item
                  key={value}
                  value={value}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 wrap-anywhere outline-none data-highlighted:bg-[var(--color-surface-3)]"
                >
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check size={16} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </Field>
  );
}

function RadioGroupBlock(props: ChoiceProps) {
  if (!hasChoices(props)) return props.isEditing && <ChoiceSetup />;
  const id = controlId(props.sectionId);
  return (
    <Field field={props} group>
      <RadioGroup.Root
        {...fieldAttributes(props)}
        key={props.defaultValue}
        defaultValue={props.defaultValue}
        onValueChange={(value) => emitChange(props, value)}
        aria-labelledby={id + '-caption'}
        className={`flex gap-2 ${props.direction === 'row' ? 'flex-wrap' : 'flex-col'}`}
      >
        {props.options.map(({ label, value }, index) => {
          const itemId = index === 0 ? id : id + '-' + index;
          return (
            <div className="flex items-center gap-2" key={value}>
              <RadioGroup.Item
                id={itemId}
                value={value}
                className={`grid size-[1.125em] shrink-0 place-items-center rounded-full border border-current ${focus}`}
              >
                <RadioGroup.Indicator className="size-[0.625em] rounded-full bg-current" />
              </RadioGroup.Item>
              <label htmlFor={itemId}>{label}</label>
            </div>
          );
        })}
      </RadioGroup.Root>
    </Field>
  );
}

type ToggleProps = FieldProps & { checked: boolean };

function CheckboxBlock(props: ToggleProps) {
  return (
    <Field field={props} inline>
      <Checkbox.Root
        {...fieldAttributes(props)}
        key={String(props.checked)}
        defaultChecked={props.checked}
        onCheckedChange={(checked) => emitChange(props, checked === true)}
        id={controlId(props.sectionId)}
        className={`grid size-[1.125em] shrink-0 place-items-center rounded-sm border border-current ${focus}`}
      >
        <Checkbox.Indicator>
          <Check size="1em" />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </Field>
  );
}

function SwitchBlock(props: ToggleProps) {
  return (
    <Field field={props} inline>
      <Switch.Root
        {...fieldAttributes(props)}
        key={String(props.checked)}
        defaultChecked={props.checked}
        onCheckedChange={(checked) => emitChange(props, checked)}
        id={controlId(props.sectionId)}
        className={`w-[2.25em] shrink-0 rounded-full bg-[var(--color-text-muted)] p-[0.125em] data-[state=checked]:bg-[var(--color-text)] ${focus}`}
      >
        <Switch.Thumb className="block size-[1em] rounded-full bg-[var(--color-bg)] motion-safe:transition-transform data-[state=checked]:translate-x-full" />
      </Switch.Root>
    </Field>
  );
}

interface SliderProps extends FieldProps {
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

function RangeControl(props: SliderProps) {
  const { sectionId, min, max, step, defaultValue, disabled, name } = props;
  const [value, setValue] = useState(defaultValue);
  const id = controlId(sectionId);
  return (
    <div className="flex items-center gap-3">
      <Slider.Root
        name={name || undefined}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([next]) => {
          setValue(next);
          emitChange(props, next);
        }}
        className="relative flex h-6 min-w-8 flex-1 touch-none items-center select-none"
      >
        <Slider.Track className="relative h-1 w-full rounded-full bg-[var(--color-border-strong)]">
          <Slider.Range className="absolute h-full rounded-full bg-current" />
        </Slider.Track>
        <Slider.Thumb asChild>
          <Button
            {...accessibility(props)}
            disabled={disabled}
            id={id}
            className="block size-[1em] rounded-full bg-current"
          />
        </Slider.Thumb>
      </Slider.Root>
      <output htmlFor={id} className="tabular-nums">
        {value}
      </output>
    </div>
  );
}

function SliderBlock(props: SliderProps) {
  const { min, max, step, defaultValue } = props;
  if (
    ![min, max, step, defaultValue].every(Number.isFinite) ||
    min >= max ||
    step <= 0 ||
    step > max - min ||
    defaultValue < min ||
    defaultValue > max
  ) {
    return (
      props.isEditing && (
        <SetupMessage
          vi="Kiểm tra khoảng, bước và giá trị mặc định."
          en="Check the range, step and initial value."
        />
      )
    );
  }
  return (
    <Field field={props}>
      <RangeControl key={defaultValue} {...props} />
    </Field>
  );
}

function LabelBlock({ label, target, size, isEditing }: FieldProps & { target: string }) {
  return (
    <label
      inert={isEditing}
      htmlFor={target ? controlId(target) : undefined}
      className={`block font-medium ${sizes[size]}`}
      data-cms-field="label"
    >
      {label}
    </label>
  );
}

function FormBlock({ children, submitLabel }: { children: ReactNode; submitLabel: string }) {
  return (
    <div className={formStyle}>
      {children}
      <Button inert className={submitStyle}>
        {submitLabel}
      </Button>
    </div>
  );
}

export const formViews = {
  form: { component: FormBlock, Icon: ClipboardList },
  'text-input': { component: TextInputBlock, Icon: TextCursorInput },
  textarea: { component: TextareaBlock, Icon: AlignLeft },
  select: { component: SelectBlock, Icon: ListCollapse },
  checkbox: { component: CheckboxBlock, Icon: SquareCheck },
  'radio-group': { component: RadioGroupBlock, Icon: CircleDot },
  switch: { component: SwitchBlock, Icon: ToggleRight },
  slider: { component: SliderBlock, Icon: SlidersHorizontal },
  'date-picker': { component: DatePickerBlock, Icon: CalendarDays },
  label: { component: LabelBlock, Icon: Tag },
};
