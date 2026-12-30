import {
  Button,
  Checkbox,
  Combobox,
  Input,
  Select,
  SegmentedControl,
  Textarea,
  ScrollArea,
} from '../../components/ui';
import { PageHeader } from '../../components/layout/PageHeader';
import { useFormDirty, useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { toggle } from './projectSources';
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { collections, formError, type CustomCollection } from './collection.service';
import {
  convertForm,
  entryCaption,
  initial,
  initialFields,
  relationTargets,
  type Data,
  type FormError,
  type Translate,
} from './formValues';
import type { Entry, EntryStatus, FieldDefinition, ValueSchema } from './types';

type Context = { t: Translate; options: Record<string, Entry[]>; error?: FormError };
type Control = {
  path: string;
  label: string;
  schema: ValueSchema;
  value: unknown;
  change: (value: unknown) => void;
};

function Group({
  fields,
  path,
  data,
  change,
  ...ctx
}: Context & {
  fields: FieldDefinition[];
  path: string;
  data: Data;
  change: (data: Data) => void;
}) {
  return (
    <div className="grid min-w-0 gap-5">
      {fields.map((field) => {
        const key = field.key;
        const at = path ? path + '.' + key : key;
        const enabled = Object.hasOwn(data, key);
        const set = (value: unknown) => change({ ...data, [key]: value });
        return (
          <div className="grid min-w-0 gap-2" key={field.id}>
            <div className="flex flex-wrap items-center justify-between gap-2 wrap-anywhere">
              <span>
                {field.label}
                {field.required && ' *'} <code>{key}</code>
              </span>
              {!field.required && (
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[13px]">
                  <Checkbox
                    label={ctx.t('Dùng trường', 'Include') + ' ' + field.label}
                    checked={enabled}
                    onCheckedChange={(checked) => {
                      if (checked) set(initial(field.schema));
                      else {
                        const next = { ...data };
                        delete next[key];
                        change(next);
                      }
                    }}
                  />
                  {ctx.t('Dùng trường', 'Include')}
                </label>
              )}
            </div>
            {(enabled || field.required) && (
              <Value
                {...ctx}
                schema={field.schema}
                value={data[key]}
                change={set}
                path={at}
                label={field.label}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Value(props: Context & Control) {
  const { error, path, schema } = props;
  const invalid =
    error?.fieldPath === path || (schema.type === 'relation' && error?.fieldPath?.startsWith(path + '['));
  return (
    <div data-field={path} aria-invalid={!!invalid}>
      <ControlView {...props} />
      {invalid && <p role="alert">{error?.message}</p>}
    </div>
  );
}

function ControlView({ path, label, schema, value, change, ...ctx }: Context & Control) {
  const { t, options } = ctx;
  const attrs = { 'aria-label': label, name: path };
  switch (schema.type) {
    case 'text':
      return (
        <Input
          {...attrs}
          value={String(value ?? '')}
          onChange={(e) => change(e.target.value)}
          maxLength={schema.maxLength}
        />
      );
    case 'number':
      return (
        <Input
          {...attrs}
          type="number"
          step="any"
          min={schema.min}
          max={schema.max}
          value={typeof value === 'number' ? value : ''}
          onChange={(e) => change(e.target.value === '' ? undefined : e.target.valueAsNumber)}
        />
      );
    case 'boolean':
      return (
        <SegmentedControl
          label={label}
          value={String(value)}
          onValueChange={(v) => change(v === 'true')}
          className="max-w-64 [&_button]:min-h-9"
          options={[
            { value: 'false', label: t('Sai', 'False') },
            { value: 'true', label: t('Đúng', 'True') },
          ]}
        />
      );
    case 'json':
      return (
        <Textarea
          {...attrs}
          spellCheck={false}
          rows={5}
          placeholder="JSON"
          value={String(value ?? '')}
          onChange={(e) => change(e.target.value)}
        />
      );
    case 'object':
      return (
        <div className="grid min-w-0 gap-4 border-l-2 border-[var(--color-border-hover)] pl-2 aria-invalid:border-[var(--color-error)] sm:pl-4">
          <Group {...ctx} fields={schema.fields} path={path} data={value as Data} change={change} />
        </div>
      );
    case 'array': {
      const items = value as unknown[];
      return (
        <div className="grid min-w-0 gap-5">
          {items.map((item, index) => {
            const itemPath = path + '[' + index + ']';
            return (
              <div
                key={itemPath}
                className="grid min-w-0 gap-2 border-l border-[var(--color-border-hover)] pl-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 wrap-anywhere">
                  <code>
                    {label} · {index + 1}
                  </code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('Xóa phần tử', 'Remove item') + ' ' + (index + 1)}
                    onClick={() => change(items.filter((_, i) => i !== index))}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
                <Value
                  {...ctx}
                  label={label + ' ' + (index + 1)}
                  schema={schema.items}
                  value={item}
                  path={itemPath}
                  change={(next) => change(items.map((v, i) => (i === index ? next : v)))}
                />
              </div>
            );
          })}
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            disabled={items.length >= 200}
            onClick={() => change([...items, initial(schema.items)])}
          >
            <Plus size={15} />
            {t('Thêm phần tử', 'Add item')}
          </Button>
        </div>
      );
    }
    case 'relation': {
      const entries = options[schema.targetCollectionId];
      if (!entries) return <p role="status">{t('Đang tải…', 'Loading…')}</p>;
      const selected = (schema.multiple ? value : [value]) as string[];
      const missing = selected.filter((id) => id && !entries.some((row) => row.id === id));
      return (
        <>
          {schema.multiple ? (
            <ScrollArea className="max-h-60" viewportClassName="max-h-60">
              {[
                ...missing.map((id) => ({ id, label: t('Không còn khả dụng', 'Unavailable') + ' · ' + id })),
                ...entries.map((row) => ({
                  id: row.id,
                  label: entryCaption(row, true),
                })),
              ].map((option) => (
                <label
                  key={option.id}
                  className="flex min-h-10 cursor-pointer items-center gap-3 wrap-anywhere"
                >
                  <Checkbox
                    label={option.label}
                    checked={selected.includes(option.id)}
                    onCheckedChange={() => change(toggle(selected, option.id))}
                  />
                  {option.label}
                </label>
              ))}
            </ScrollArea>
          ) : (
            <Combobox
              label={label}
              value={selected[0] ?? ''}
              className="min-h-10"
              onValueChange={change}
              options={[
                { value: '', label: t('Chọn bản ghi', 'Select entry') },
                ...missing.map((id) => ({
                  value: id,
                  label: t('Không còn khả dụng', 'Unavailable') + ' · ' + id,
                })),
                ...entries.map((row) => ({
                  value: row.id,
                  label: entryCaption(row, true),
                })),
              ]}
            />
          )}

          {entries.length === 0 && (
            <p>{t('Collection đích chưa có bản ghi.', 'The target collection has no entries.')}</p>
          )}
        </>
      );
    }
  }
}

export function EntryForm({
  type,
  row,
  t,
  onDone,
  cancel,
}: {
  type: CustomCollection;
  row?: Entry;
  t: Translate;
  onDone: (row: Entry) => void;
  cancel: () => void;
}) {
  const [data, setData] = useState<Data>(() =>
    row ? convertForm(type.fields, row.data, 'load', t) : initialFields(type.fields),
  );
  const [status, setStatus] = useState<EntryStatus>(row?.status ?? 'draft');
  const [options, setOptions] = useState<Record<string, Entry[]>>();
  const [error, setError] = useState<FormError>();
  const [busy, setBusy] = useState(false);
  const dirty = useFormDirty({ data, status });
  const guard = useUnsavedChanges({ dirty, busy, onClose: cancel });
  useEffect(() => {
    let active = true;
    Promise.all(relationTargets(type.fields).map(async (id) => [id, await collections.entries(id)] as const))
      .then((pairs) => {
        if (active) setOptions(Object.fromEntries(pairs));
      })
      .catch((err) => {
        if (active) setError(formError(err));
      });
    return () => {
      active = false;
    };
  }, [type]);
  useEffect(() => {
    if (error?.fieldPath) {
      document.querySelector('[data-entry-form] [aria-invalid="true"]')?.scrollIntoView({ block: 'center' });
    }
  }, [error]);
  return (
    <form
      data-entry-form
      className="space-y-3"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          const payload = convertForm(type.fields, data, 'save', t);
          onDone(await collections.save(type.id, row, payload, status));
        } catch (err) {
          setError(formError(err));
          setBusy(false);
        }
      }}
    >
      <PageHeader title={row ? t('Sửa bản ghi', 'Edit entry') : t('Thêm bản ghi', 'New entry')} />
      <p>
        {type.name} · {t('Dấu * chỉ trường bắt buộc.', '* indicates a required field.')}
      </p>
      {options && (
        <fieldset disabled={busy} className="mt-6 grid min-w-0 gap-5 [&_input]:min-h-10">
          <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
            {t('Trạng thái', 'Status')}
            <Select
              label={t('Trạng thái', 'Status')}
              value={status}
              onValueChange={(v) => setStatus(v as EntryStatus)}
              className="min-h-10"
              options={[
                { value: 'draft', label: t('Bản nháp', 'Draft') },
                { value: 'published', label: t('Đã xuất bản', 'Published') },
                { value: 'archived', label: t('Lưu trữ', 'Archived') },
                ...(row?.status === 'scheduled'
                  ? [{ value: 'scheduled', label: t('Đã lên lịch', 'Scheduled') }]
                  : []),
              ]}
            />
          </label>
          {status === 'published' && (
            <p>
              {t(
                'Dự án đã được cấp quyền có thể đọc bản ghi này sau khi lưu.',
                'Authorized projects can read this entry after saving.',
              )}
            </p>
          )}
          <Group
            data={data}
            change={(next) => {
              setData(next);
              setError(undefined);
            }}
            fields={type.fields}
            options={options}
            path=""
            t={t}
            error={error}
          />
        </fieldset>
      )}
      {error && <p role="alert">{error.message}</p>}
      <div className="mt-5 flex justify-end gap-2 border-t border-[var(--color-border)] pt-5">
        <Button type="button" variant="outline" disabled={busy} onClick={guard.requestClose}>
          {t('Hủy', 'Cancel')}
        </Button>
        <Button type="submit" disabled={busy || !options} variant="default">
          {busy ? t('Đang lưu…', 'Saving…') : t('Lưu bản ghi', 'Save entry')}
        </Button>
      </div>
      {guard.dialog}
    </form>
  );
}
