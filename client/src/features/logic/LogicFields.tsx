import type { ReactNode } from 'react';
import type { LogicVariable, Scalar } from '@cms/layout-core/logic';
import { Combobox, Input, NumberInput, SegmentedControl } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';

import type { ValueType } from './variables';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1">
      <span className="text-[var(--color-text-muted)]">{label}</span>
      {children}
    </div>
  );
}

export function ScalarField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Scalar;
  onChange: (next: Scalar) => void;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  return (
    <Field label={label}>
      {typeof value === 'number' ? (
        <NumberInput label={label} value={value} step={0.000001} onValueChange={onChange} />
      ) : typeof value === 'boolean' ? (
        <SegmentedControl
          label={label}
          value={String(value)}
          onValueChange={(v) => onChange(v === 'true')}
          options={[
            { value: 'true', label: vi ? 'Đúng' : 'True' },
            { value: 'false', label: vi ? 'Sai' : 'False' },
          ]}
        />
      ) : (
        <Input aria-label={label} value={value} maxLength={500} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function Reference({
  label,
  value,
  items,
  onChange,
  empty,
}: {
  label: string;
  value: string;
  items: { id: string; label: string }[];
  onChange: (id: string) => void;
  empty?: string;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const missing = !!value && !items.some((item) => item.id === value);
  const issue = vi ? 'Chọn lại mục không còn hợp lệ' : 'Replace unavailable selection';
  return (
    <Field label={label}>
      <Combobox
        label={label}
        value={value}
        onValueChange={onChange}
        disabled={!items.length}
        placeholder={vi ? 'Chọn…' : 'Select…'}
        options={[
          ...(missing ? [{ value, label: issue, disabled: true }] : []),
          ...items.map((item) => ({ value: item.id, label: item.label })),
        ]}
      />
      {!items.length ? (
        <span className="text-[var(--color-text-muted)]">
          {empty ?? (vi ? 'Không có khối phù hợp trên trang.' : 'No eligible blocks on this page.')}
        </span>
      ) : (
        missing && <span className="break-all text-[var(--color-error)]">{value}</span>
      )}
    </Field>
  );
}

export function VariableRef({
  variables,
  value,
  onChange,
  type,
}: {
  variables: LogicVariable[];
  value: string;
  onChange: (variable: LogicVariable) => void;
  type?: ValueType;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const types = vi
    ? { string: 'văn bản', number: 'số', boolean: 'đúng/sai' }
    : { string: 'text', number: 'number', boolean: 'boolean' };
  return (
    <Reference
      label={vi ? 'Biến' : 'Variable'}
      value={value}
      items={variables
        .filter((item) => !type || type === typeof item.initial)
        .map((item) => ({
          id: item.id,
          label: item.name + ' · ' + types[typeof item.initial as ValueType],
        }))}
      empty={
        vi
          ? 'Thêm biến' + (type ? ' kiểu ' + types[type] : '') + ' trong mục Biến.'
          : 'Add a ' + (type ? types[type] + ' ' : '') + 'variable under Variables.'
      }
      onChange={(id) => onChange(variables.find((item) => item.id === id)!)}
    />
  );
}
