import { Button, Checkbox, Combobox, Input, Select } from '../../components/ui';
import { PageHeader } from '../../components/layout/PageHeader';
import { useFormDirty, useUnsavedChanges } from '../../hooks/useUnsavedChanges';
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
      <div className="flex min-w-0 flex-wrap items-end gap-3">
        <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
          {path.endsWith('.items') ? t('Kiểu phần tử', 'Item type') : t('Kiểu dữ liệu', 'Field type')}
          <Select
            label={path.endsWith('.items') ? t('Kiểu phần tử', 'Item type') : t('Kiểu dữ liệu', 'Field type')}
            value={schema.type}
            className="min-h-10"
            onValueChange={(v) => onChange(newSchema(v as ValueSchema['type']))}
            options={kinds.map((type) => ({
              value: type,
              label: labels[type],
              disabled:
                (depth >= 8 && (type === 'array' || type === 'object')) ||
                (type === 'relation' && !targets.length),
            }))}
          />
        </label>
        {schema.type === 'text' && (
          <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
            {t('Độ dài tối đa', 'Maximum length')}
            <Input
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
            <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]" key={key}>
              {key === 'min' ? t('Tối thiểu', 'Minimum') : t('Tối đa', 'Maximum')}
              <Input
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
            <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
              {t('Collection đích', 'Target collection')}
              <Combobox
                label={t('Collection đích', 'Target collection')}
                className="min-h-10"
                value={schema.targetCollectionId}
                placeholder={t('Chọn nguồn', 'Select source')}
                options={targets.map((target) => ({
                  value: target.id,
                  label: target.name + ' · ' + target.kind,
                }))}
                onValueChange={(v) => onChange({ ...schema, targetCollectionId: v })}
              />
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[13px]">
              <Checkbox
                label={t('Chọn nhiều', 'Multiple')}
                checked={schema.multiple}
                onCheckedChange={(multiple) => onChange({ ...schema, multiple })}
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
        <div className="grid min-w-0 gap-4 border-l-2 border-[var(--color-border-hover)] pl-2 aria-invalid:border-[var(--color-error)] sm:pl-4">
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
    <div className="grid min-w-0 gap-5">
      {fields.map((field, i) => {
        const path = ctx.path + '[' + i + ']';
        const update = (changes: Partial<FieldDefinition>) =>
          onChange(fields.map((f) => (f.id === field.id ? { ...f, ...changes } : f)));
        return (
          <fieldset
            key={field.id}
            className="grid min-w-0 gap-4 border-l-2 border-[var(--color-border-hover)] pl-2 aria-invalid:border-[var(--color-error)] sm:pl-4"
            aria-invalid={ctx.error?.fieldPath?.startsWith(path)}
          >
            <div className="flex min-w-0 flex-wrap items-end gap-3">
              <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
                {t('Nhãn hiển thị', 'Label')}
                <Input required value={field.label} onChange={(e) => update({ label: e.target.value })} />
              </label>
              <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
                {t('Khóa dữ liệu', 'Key')}
                <Input
                  required
                  spellCheck={false}
                  placeholder="skillName"
                  value={field.key}
                  onChange={(e) => update({ key: e.target.value })}
                />
              </label>
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[13px]">
                <Checkbox
                  label={t('Bắt buộc', 'Required')}
                  checked={!!field.required}
                  onCheckedChange={(required) => update({ required })}
                />
                {t('Bắt buộc', 'Required')}
              </label>
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label={t('Xóa trường', 'Remove field') + ' ' + (i + 1)}
                onClick={() => onChange(fields.filter((f) => f.id !== field.id))}
              >
                <Trash2 size={15} />
              </Button>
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
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        onClick={() => onChange([...fields, blankField()])}
      >
        <Plus size={15} />
        {t('Thêm trường', 'Add field')}
      </Button>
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
  const dirty = useFormDirty({ name, fields });
  const guard = useUnsavedChanges({ dirty, busy });
  const [error, setError] = useState<FormError>();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
          function hasMissingTarget(schema: ValueSchema): boolean {
            if (schema.type === 'relation') return !schema.targetCollectionId;
            if (schema.type === 'object') return schema.fields.some((f) => hasMissingTarget(f.schema));
            return schema.type === 'array' && hasMissingTarget(schema.items);
          }
          if (fields.some((f) => hasMissingTarget(f.schema)))
            throw new Error(
              t('Chọn Collection đích cho mỗi liên kết.', 'Choose a target collection for each relation.'),
            );
          const created = await collections.create(name.trim(), schemaPayload(fields));
          guard.afterSave(() => onDone(created));
        } catch (err) {
          setError(formError(err));
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="grid min-w-0 gap-5 [&_input]:min-h-10">
        <PageHeader title={t('Tạo Collection', 'New collection')} />
        <label className="grid min-w-0 flex-[1_1_10rem] gap-2 text-[13px]">
          {t('Tên Collection', 'Collection name')}
          <Input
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
        <div className="mt-5 flex justify-end gap-2 border-t border-[var(--color-border)] pt-5">
          <Button type="button" variant="outline" onClick={cancel}>
            {t('Hủy', 'Cancel')}
          </Button>
          <Button variant="default" type="submit">
            {t('Tạo Collection', 'Create collection')}
          </Button>
        </div>
      </fieldset>
      {guard.dialog}
    </form>
  );
}
