import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { collections, formError, type CustomCollection } from './collection.service';
import { blankField, schemaPayload, type Translate, type FormError } from './formValues';
import type { CollectionDefinition, FieldDefinition, ValueSchema } from './types';

type Context = {
  t: Translate;
  targets: CollectionDefinition[];
  error?: FormError;
  depth: number;
  path: string;
};

const kinds = ['text', 'number', 'boolean', 'object', 'array', 'json', 'relation'] as const;
function newSchema(type: ValueSchema['type']): ValueSchema {
  switch (type) {
    case 'array':
      return { type, items: { type: 'text' } };
    case 'object':
      return { type, fields: [blankField()] };
    case 'relation':
      return { type, targetCollectionId: '', multiple: false };
    default:
      return { type };
  }
}

function Schema({
  schema,
  onChange,
  ...ctx
}: Context & { schema: ValueSchema; onChange: (s: ValueSchema) => void }) {
  const { t, depth, path, targets } = ctx;
  const labels = {
    text: t('Văn bản', 'Text'),
    number: t('Số', 'Number'),
    boolean: t('Đúng / Sai', 'Boolean'),
    object: t('Nhóm trường', 'Object'),
    array: t('Danh sách', 'Array'),
    json: 'JSON',
    relation: t('Liên kết', 'Relation'),
  };
  return (
    <>
      <div className="cf-row">
        <label>
          {path.endsWith('.items')
            ? t('Kiểu phần tử', 'Item type')
            : t('Kiểu dữ liệu', 'Field type')}
          <select
            value={schema.type}
            onChange={(e) => onChange(newSchema(e.target.value as ValueSchema['type']))}
          >
            {kinds.map((type) => (
              <option
                key={type}
                value={type}
                disabled={
                  (depth >= 8 && (type === 'array' || type === 'object')) ||
                  (type === 'relation' && !targets.length)
                }
              >
                {labels[type]}
              </option>
            ))}
          </select>
        </label>
        {schema.type === 'text' && (
          <label>
            {t('Độ dài tối đa', 'Maximum length')}
            <input
              type="number"
              min="0"
              placeholder="—"
              value={schema.maxLength ?? ''}
              onChange={(e) =>
                onChange({
                  ...schema,
                  maxLength: e.target.value === '' ? undefined : e.target.valueAsNumber,
                })
              }
            />
          </label>
        )}
        {schema.type === 'number' &&
          (['min', 'max'] as const).map((key) => (
            <label key={key}>
              {key === 'min' ? t('Tối thiểu', 'Minimum') : t('Tối đa', 'Maximum')}
              <input
                type="number"
                step="any"
                placeholder="—"
                value={schema[key] ?? ''}
                onChange={(e) =>
                  onChange({
                    ...schema,
                    [key]: e.target.value === '' ? undefined : e.target.valueAsNumber,
                  })
                }
              />
            </label>
          ))}
        {schema.type === 'relation' && (
          <>
            <label>
              {t('Collection đích', 'Target collection')}
              <select
                required
                value={schema.targetCollectionId}
                onChange={(e) => onChange({ ...schema, targetCollectionId: e.target.value })}
              >
                <option value="">{t('Chọn nguồn', 'Select source')}</option>
                {targets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.name} · {target.kind}
                  </option>
                ))}
              </select>
            </label>
            <label className="cf-check">
              <input
                type="checkbox"
                checked={schema.multiple}
                onChange={(e) => onChange({ ...schema, multiple: e.target.checked })}
              />
              {t('Chọn nhiều', 'Multiple')}
            </label>
          </>
        )}
      </div>
      {schema.type === 'object' && (
        <Fields
          {...ctx}
          path={path + '.fields'}
          depth={depth + 1}
          fields={schema.fields}
          onChange={(fields) => onChange({ ...schema, fields })}
        />
      )}
      {schema.type === 'array' && (
        <div className="cf-nest">
          <Schema
            {...ctx}
            path={path + '.items'}
            depth={depth + 1}
            schema={schema.items}
            onChange={(items) => onChange({ ...schema, items })}
          />
        </div>
      )}
    </>
  );
}

function Fields({
  fields,
  onChange,
  ...ctx
}: Context & { fields: FieldDefinition[]; onChange: (fields: FieldDefinition[]) => void }) {
  const { t } = ctx;
  return (
    <div className="cf-stack">
      {fields.map((field, i) => {
        const path = ctx.path + '[' + i + ']';
        const update = (changes: Partial<FieldDefinition>) =>
          onChange(fields.map((f) => (f.id === field.id ? { ...f, ...changes } : f)));
        return (
          <fieldset
            key={field.id}
            className="cf-nest"
            aria-invalid={ctx.error?.fieldPath?.startsWith(path)}
          >
            <div className="cf-row">
              <label>
                {t('Nhãn hiển thị', 'Label')}
                <input
                  required
                  value={field.label}
                  onChange={(e) => update({ label: e.target.value })}
                />
              </label>
              <label>
                {t('Khóa dữ liệu', 'Key')}
                <input
                  required
                  spellCheck={false}
                  placeholder="skillName"
                  value={field.key}
                  onChange={(e) => update({ key: e.target.value })}
                />
              </label>
              <label className="cf-check">
                <input
                  type="checkbox"
                  checked={!!field.required}
                  onChange={(e) => update({ required: e.target.checked })}
                />
                {t('Bắt buộc', 'Required')}
              </label>
              <button
                className="cf-icon"
                type="button"
                aria-label={t('Xóa trường', 'Remove field') + ' ' + (i + 1)}
                onClick={() => onChange(fields.filter((f) => f.id !== field.id))}
              >
                <Trash2 size={15} />
              </button>
            </div>
            <Schema
              {...ctx}
              path={path + '.schema'}
              schema={field.schema}
              onChange={(schema) => update({ schema })}
            />
          </fieldset>
        );
      })}
      <button type="button" className="cf-link" onClick={() => onChange([...fields, blankField()])}>
        <Plus size={15} />
        {t('Thêm trường', 'Add field')}
      </button>
    </div>
  );
}

export function SchemaBuilder({
  targets,
  t,
  onDone,
  cancel,
}: {
  targets: CollectionDefinition[];
  t: Translate;
  onDone: (type: CustomCollection) => void;
  cancel: () => void;
}) {
  const [name, setName] = useState('');
  const [fields, setFields] = useState<FieldDefinition[]>(() => [blankField()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError>();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          onDone(await collections.create(name.trim(), schemaPayload(fields)));
        } catch (err) {
          setError(formError(err));
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="cf-stack">
        <h2>{t('Tạo Collection', 'New collection')}</h2>
        <label>
          {t('Tên Collection', 'Collection name')}
          <input
            autoFocus
            required
            placeholder="Employees"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <p>
          {t(
            'Mỗi khóa phải duy nhất trong nhóm. Sau khi tạo, cấu trúc trường được giữ cố định.',
            'Keys must be unique within each group. The field structure is fixed after creation.',
          )}
        </p>
        <Fields
          fields={fields}
          path="fields"
          depth={1}
          onChange={setFields}
          targets={targets}
          t={t}
          error={error}
        />
        {error && <p role="alert">{error.message}</p>}
        <div className="cf-actions">
          <button type="button" onClick={cancel}>
            {t('Hủy', 'Cancel')}
          </button>
          <button className="cf-primary" type="submit">
            {t('Tạo Collection', 'Create collection')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
