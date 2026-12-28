import type { Action, useDraftSources } from './useDraftSources';
import { Plus, X } from 'lucide-react';
import type { LogicVariable } from '@cms/layout-core/logic';
import { Button, IconButton } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { Reference, VariableRef } from './LogicFields';

export function DraftSettings({
  action,
  variables,
  onChange,
  lookup,
}: {
  action: Action;
  variables: LogicVariable[];
  onChange: (action: Action) => void;
  lookup: ReturnType<typeof useDraftSources>;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { items, error, retry } = lookup;
  if (error)
    return (
      <div role="alert">
        {vi ? 'Không tải được nguồn dữ liệu.' : 'Could not load data sources.'}
        <Button className="ml-2 underline" onClick={retry}>
          {vi ? 'Thử lại' : 'Retry'}
        </Button>
      </div>
    );
  if (!items) return <p role="status">{vi ? 'Đang tải nguồn dữ liệu…' : 'Loading sources…'}</p>;
  const source = items.find((item) => item.collectionId === action.collectionId);
  const fields = action.fields;
  const available =
    source?.fields.filter((field) => !fields.some((mapping) => mapping.fieldId === field.id)) ?? [];
  const changeFields = (next: Action['fields']) => onChange({ ...action, fields: next });
  return (
    <div className="grid gap-3 min-w-0">
      <p className="leading-relaxed">
        {vi
          ? 'Chỉ chủ dự án có thể tạo bản nháp Entry thật khi xem trước. Hãy lưu trang trước khi chạy. Khách truy cập không được ghi dữ liệu.'
          : 'Only the project owner can create real Entry drafts in Preview. Save the page before running. Visitors cannot write data.'}
      </p>
      <Reference
        label="Collection"
        value={action.collectionId}
        items={items.map((item) => ({ id: item.collectionId, label: item.name }))}
        empty={
          vi
            ? 'Cấp quyền cho một Collection tùy chỉnh trong Nguồn dữ liệu Project.'
            : 'Allow a custom collection in Project sources.'
        }
        onChange={(collectionId) => onChange({ ...action, collectionId, fields: [] })}
      />
      {source && (
        <>
          <p className="text-[var(--color-text-muted)]">
            {vi
              ? 'Chỉ chọn trường công khai ở cấp đầu tiên. Hãy nối đủ trường bắt buộc.'
              : 'Only top-level public fields are available. Map all required fields.'}
          </p>
          {fields.map((mapping, index) => {
            const options = source.fields.filter(
              (item) => mapping.fieldId === item.id || available.includes(item),
            );
            const field = source.fields.find((item) => item.id === mapping.fieldId);
            function update(next: typeof mapping) {
              changeFields(fields.map((item, i) => (i === index ? next : item)));
            }
            const label = vi ? 'Trường' : 'Field';
            return (
              <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Reference
                    label={label}
                    value={mapping.fieldId}
                    items={options.map((item) => ({ id: item.id, label: item.label + ' · ' + item.key }))}
                    empty={vi ? 'Không còn trường phù hợp.' : 'No eligible fields left.'}
                    onChange={(fieldId) => update({ fieldId, variableId: '' })}
                  />
                  <VariableRef
                    variables={variables}
                    type={field?.type === 'text' ? 'string' : field?.type}
                    value={mapping.variableId}
                    onChange={(v) => update({ ...mapping, variableId: v.id })}
                  />
                </div>
                <IconButton
                  title={vi ? 'Gỡ liên kết trường' : 'Remove field mapping'}
                  className="mt-5"
                  onClick={() => changeFields(fields.filter((_, i) => i !== index))}
                >
                  <X size={15} />
                </IconButton>
              </div>
            );
          })}
          {source.fields.length === 0 && (
            <p role="alert">
              {vi ? 'Nguồn này không có trường phù hợp.' : 'This source has no eligible fields.'}
            </p>
          )}
          <Button
            className="inline-flex items-center gap-1.5 justify-self-start min-h-8 disabled:opacity-50"
            disabled={!available.length || fields.length >= 20 || fields.some((field) => !field.fieldId)}
            onClick={() => changeFields([...fields, { fieldId: '', variableId: '' }])}
          >
            <Plus size={14} />
            {vi ? 'Nối trường' : 'Map field'}
          </Button>
        </>
      )}
    </div>
  );
}
