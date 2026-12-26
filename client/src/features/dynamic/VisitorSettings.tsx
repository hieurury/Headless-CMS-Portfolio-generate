import type { ListControls } from '@cms/layout-core/query';
import { X } from 'lucide-react';
import { Combobox, IconButton, Input, SegmentedControl, Switch } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import type { SourceField } from './model';

interface Props {
  eligible: { filter: SourceField[]; search: SourceField[]; sort: SourceField[] };
  validControls: boolean;
  controls?: ListControls;
  onChange: (settings: ListControls) => void;
  onToggle: (enabled: boolean) => void;
}

function fieldOption(field: SourceField) {
  return { value: field.id, label: field.label + ' · ' + field.key };
}

export function VisitorSettings({ eligible: valid, validControls, controls, onChange, onToggle }: Props) {
  const vi = useUIStore((state) => state.language) === 'vi';
  const title = vi ? 'Tìm kiếm, lọc và phân trang cho khách' : 'Visitor search, filters and pagination';
  const search = controls?.search ?? [];
  const filters = controls?.filters ?? [];
  const remainingText = valid.search.filter((field) => !search.includes(field.id));
  const remainingFilters = valid.filter.filter((field) => !filters.some((item) => item.fieldId === field.id));
  const update = (patch: Partial<ListControls>) => onChange({ ...controls, ...patch });
  const missing = vi ? 'Trường không còn khả dụng' : 'Field no longer available';
  const sortLabel = vi ? 'Cho khách sắp xếp' : 'Allow visitor sorting';
  const publicVi = controls?.language === 'vi';
  const paginationLabel = vi ? 'Phân trang' : 'Pagination';
  const languageLabel = vi ? 'Ngôn ngữ trên trang' : 'Visitor language';
  const searchLabel = vi ? 'Tìm trong các trường' : 'Search in fields';
  const filterLabel = vi ? 'Bộ lọc cho khách' : 'Visitor filters';

  return (
    <div className="dynamic-stack border-y border-[var(--color-border)] py-3">
      <label className="dynamic-check cursor-pointer">
        <Switch label={title} checked={!!controls} onCheckedChange={onToggle} />
        <span>{title}</span>
      </label>
      {controls && (
        <>
          <div className="dynamic-grid">
            <div className="grid gap-1.5 min-w-0">
              {paginationLabel}
              <SegmentedControl
                label={paginationLabel}
                value={controls.pagination ?? 'none'}
                onValueChange={(value) =>
                  update({
                    pagination: value === 'none' ? undefined : value === 'pages' ? 'pages' : 'more',
                    moreLabel: value === 'more' ? controls.moreLabel : undefined,
                  })
                }
                options={[
                  { value: 'none', label: vi ? 'Tắt' : 'Off' },
                  { value: 'pages', label: vi ? 'Số trang' : 'Pages' },
                  { value: 'more', label: vi ? 'Tải thêm' : 'Load more' },
                ]}
              />
            </div>
            <div className="grid gap-1.5 min-w-0">
              {languageLabel}
              <SegmentedControl
                label={languageLabel}
                value={publicVi ? 'vi' : 'en'}
                onValueChange={(value) => update({ language: value === 'vi' ? 'vi' : 'en' })}
                options={[
                  { value: 'vi', label: 'Tiếng Việt' },
                  { value: 'en', label: 'English' },
                ]}
              />
            </div>
            {controls.pagination === 'more' && (
              <label>
                {vi ? 'Nhãn nút tải thêm' : 'Load more label'}
                <Input
                  maxLength={100}
                  value={controls.moreLabel ?? ''}
                  placeholder={publicVi ? 'Tải thêm' : 'Load more'}
                  onChange={(event) => update({ moreLabel: event.target.value || undefined })}
                />
              </label>
            )}
            <label>
              {vi ? 'Khi không có kết quả' : 'Empty results message'}
              <Input
                maxLength={200}
                value={controls.empty ?? ''}
                placeholder={publicVi ? 'Không có kết quả.' : 'No results.'}
                onChange={(event) => update({ empty: event.target.value || undefined })}
              />
            </label>
          </div>
          <div className="dynamic-grid">
            <label>
              {searchLabel} ({search.length}/5)
              <Combobox
                label={searchLabel}
                value=""
                placeholder={vi ? 'Thêm trường văn bản' : 'Add a text field'}
                disabled={!remainingText.length || search.length >= 5}
                options={remainingText.map(fieldOption)}
                onValueChange={(id) => update({ search: [...search, id] })}
              />
              {!valid.search.length && (
                <small>
                  {vi ? 'Nguồn chưa có trường văn bản công khai.' : 'No public text fields available.'}
                </small>
              )}
            </label>
            {search.length > 0 && (
              <label>
                {vi ? 'Gợi ý trong ô tìm kiếm' : 'Search placeholder'}
                <Input
                  maxLength={100}
                  value={controls.placeholder ?? ''}
                  placeholder={publicVi ? 'Tìm kiếm…' : 'Search…'}
                  onChange={(event) => update({ placeholder: event.target.value || undefined })}
                />
              </label>
            )}
          </div>
          {!!search.length && (
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {search.map((id) => {
                const field = valid.search.find((field) => field.id === id);
                const label = field ? fieldOption(field).label : missing;
                return (
                  <li key={id} className="inline-flex min-w-0 items-center gap-1">
                    <span className="break-all">{label}</span>
                    <IconButton
                      title={(vi ? 'Gỡ trường tìm kiếm ' : 'Remove search field ') + label}
                      onClick={() =>
                        update(
                          search.length === 1
                            ? { search: undefined, placeholder: undefined }
                            : { search: search.filter((item) => item !== id) },
                        )
                      }
                    >
                      <X size={15} />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          )}
          <label>
            {filterLabel} ({filters.length}/5)
            <Combobox
              label={filterLabel}
              value=""
              placeholder={vi ? 'Thêm trường lọc' : 'Add filter field'}
              disabled={!remainingFilters.length || filters.length >= 5}
              options={remainingFilters.map(fieldOption)}
              onValueChange={(fieldId) => update({ filters: [...filters, { fieldId, kind: 'select' }] })}
            />
            <small>
              {vi
                ? 'Giá trị của trường lọc sẽ được hiển thị công khai. Khách chỉ lọc trong kết quả của bộ lọc cố định.'
                : 'Filter values are public. Visitors can only narrow the results of the fixed filter.'}
            </small>
          </label>
          {filters.map((item) => {
            const field = valid.filter.find((field) => field.id === item.fieldId);
            const label = field ? fieldOption(field).label : missing;
            const edit = (change: Partial<typeof item>) =>
              update({
                filters: filters.map((filter) => (filter === item ? { ...filter, ...change } : filter)),
              });
            return (
              <div key={item.fieldId} className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="break-all">{label}</span>
                  <IconButton
                    title={(vi ? 'Gỡ bộ lọc ' : 'Remove filter ') + label}
                    onClick={() =>
                      update({
                        filters:
                          filters.length === 1 ? undefined : filters.filter((filter) => filter !== item),
                      })
                    }
                  >
                    <X size={15} />
                  </IconButton>
                </div>
                <div className="dynamic-grid">
                  <label>
                    {vi ? 'Nhãn bộ lọc' : 'Filter label'}
                    <Input
                      aria-label={(vi ? 'Nhãn bộ lọc · ' : 'Filter label · ') + label}
                      maxLength={100}
                      value={item.label ?? ''}
                      placeholder={field?.label}
                      onChange={(event) => edit({ label: event.target.value || undefined })}
                    />
                  </label>
                  <div className="grid gap-1.5">
                    {vi ? 'Cách chọn' : 'Selection'}
                    <SegmentedControl
                      label={(vi ? 'Cách chọn · ' : 'Selection · ') + label}
                      value={item.kind}
                      onValueChange={(value) =>
                        edit({
                          kind: value === 'checkbox' ? 'checkbox' : 'select',
                        })
                      }
                      options={[
                        {
                          value: 'select',
                          label: vi ? 'Danh sách' : 'Dropdown',
                        },
                        {
                          value: 'checkbox',
                          label: vi ? 'Nhiều lựa chọn' : 'Checkboxes',
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>
            );
          })}
          <label className="dynamic-check cursor-pointer">
            <Switch
              label={sortLabel}
              checked={!!controls.sort}
              onCheckedChange={(checked) =>
                update(checked ? { sort: true } : { sort: undefined, sortField: undefined })
              }
            />
            <span>{sortLabel}</span>
          </label>
          {controls.sort && (
            <label>
              {vi ? 'Sắp xếp theo' : 'Sort by'}
              <Combobox
                label={vi ? 'Sắp xếp theo' : 'Sort by'}
                value={controls.sortField ?? ''}
                onValueChange={(id) => update({ sortField: id || undefined })}
                options={[
                  { value: '', label: vi ? 'Ngày tạo' : 'Creation date' },
                  ...valid.sort.map((field) => ({
                    value: field.id,
                    label: (vi ? 'Ngày tạo và ' : 'Creation date and ') + fieldOption(field).label,
                  })),
                  ...(controls.sortField && !valid.sort.some((field) => field.id === controls.sortField)
                    ? [
                        {
                          value: controls.sortField,
                          disabled: true,
                          label: missing,
                        },
                      ]
                    : []),
                ]}
              />
            </label>
          )}
          {!validControls && (
            <p role="alert">
              {vi
                ? 'Gỡ hoặc thay trường không còn khả dụng để áp dụng thay đổi.'
                : 'Remove or replace unavailable fields to apply your changes.'}
            </p>
          )}
        </>
      )}
    </div>
  );
}
