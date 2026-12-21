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
    <div className="cf-stack">
      {fields.map((field) => {
        const key = field.key;
        const at = path ? path + '.' + key : key;
        const enabled = Object.hasOwn(data, key);
        const set = (value: unknown) => change({ ...data, [key]: value });
        return (
          <div className="cf-field" key={field.id}>
            <div className="cf-title">
              <span>
                {field.label}
                {field.required && ' *'} <code>{key}</code>
              </span>
              {!field.required && (
                <label className="cf-check">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => {
                      if (e.target.checked) set(initial(field.schema));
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
    error?.fieldPath === path ||
    (schema.type === 'relation' && error?.fieldPath?.startsWith(path + '['));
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
        <input
          {...attrs}
          value={String(value ?? '')}
          onChange={(e) => change(e.target.value)}
          maxLength={schema.maxLength}
        />
      );
    case 'number':
      return (
        <input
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
        <select
          {...attrs}
          value={String(value)}
          onChange={(e) => change(e.target.value === 'true')}
        >
          <option value="false">{t('Sai', 'False')}</option>
          <option value="true">{t('Đúng', 'True')}</option>
        </select>
      );
    case 'json':
      return (
        <textarea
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
        <div className="cf-nest">
          <Group {...ctx} fields={schema.fields} path={path} data={value as Data} change={change} />
        </div>
      );
    case 'array': {
      const items = value as unknown[];
      return (
        <div className="cf-stack">
          {items.map((item, index) => {
            const itemPath = path + '[' + index + ']';
            return (
              <div key={itemPath} className="cf-item">
                <div className="cf-title">
                  <code>
                    {label} · {index + 1}
                  </code>
                  <button
                    type="button"
                    className="cf-icon"
                    aria-label={t('Xóa phần tử', 'Remove item') + ' ' + (index + 1)}
                    onClick={() => change(items.filter((_, i) => i !== index))}
                  >
                    <Trash2 size={15} />
                  </button>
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
          <button
            type="button"
            className="cf-link"
            disabled={items.length >= 200}
            onClick={() => change([...items, initial(schema.items)])}
          >
            <Plus size={15} />
            {t('Thêm phần tử', 'Add item')}
          </button>
        </div>
      );
    }
    case 'relation': {
      const entries = options[schema.targetCollectionId];
      if (!entries) return <p>{t('Đang tải…', 'Loading…')}</p>;
      const selected = (schema.multiple ? value : [value]) as string[];
      const missing = selected.filter((id) => id && !entries.some((row) => row.id === id));
      return (
        <>
          <select
            {...attrs}
            multiple={schema.multiple}
            value={schema.multiple ? selected : selected[0]}
            onChange={(e) =>
              change(
                schema.multiple
                  ? Array.from(e.target.selectedOptions, (o) => o.value)
                  : e.target.value,
              )
            }
          >
            {!schema.multiple && <option value="">{t('Chọn bản ghi', 'Select entry')}</option>}
            {missing.map((id) => (
              <option key={id} value={id}>
                {t('Không còn khả dụng', 'Unavailable')} · {id}
              </option>
            ))}
            {entries.map((row) => (
              <option key={row.id} value={row.id}>
                {entryCaption(row)} · {row.id.slice(-6)}
              </option>
            ))}
          </select>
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
  useEffect(() => {
    let active = true;
    Promise.all(
      relationTargets(type.fields).map(async (id) => [id, await collections.entries(id)] as const),
    )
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
      document.querySelector('.cf-form [aria-invalid="true"]')?.scrollIntoView({ block: 'center' });
    }
  }, [error]);
  return (
    <form
      className="cf-form"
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
      <h2>{row ? t('Sửa bản ghi', 'Edit entry') : t('Thêm bản ghi', 'New entry')}</h2>
      <p>
        {type.name} · {t('Dấu * chỉ trường bắt buộc.', '* indicates a required field.')}
      </p>
      {options && (
        <fieldset disabled={busy} className="cf-controls cf-stack">
          <label>
            {t('Trạng thái', 'Status')}
            <select value={status} onChange={(e) => setStatus(e.target.value as EntryStatus)}>
              <option value="draft">{t('Bản nháp', 'Draft')}</option>
              <option value="published">{t('Đã xuất bản', 'Published')}</option>
              <option value="archived">{t('Lưu trữ', 'Archived')}</option>
              {row?.status === 'scheduled' && (
                <option value="scheduled">{t('Đã lên lịch', 'Scheduled')}</option>
              )}
            </select>
          </label>
          {status === 'published' && (
            <p>
              {t(
                'Project đã được cấp quyền có thể đọc bản ghi này sau khi lưu.',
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
      <div className="cf-actions">
        <button type="button" disabled={busy} onClick={cancel}>
          {t('Hủy', 'Cancel')}
        </button>
        <button type="submit" disabled={busy || !options} className="cf-primary">
          {busy ? t('Đang lưu…', 'Saving…') : t('Lưu bản ghi', 'Save entry')}
        </button>
      </div>
    </form>
  );
}
