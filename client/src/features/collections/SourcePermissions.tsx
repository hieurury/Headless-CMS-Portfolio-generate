import { useEffect, useState } from 'react';
import { Globe, Lock, Search, Unplug } from 'lucide-react';
import { Button, Checkbox, Combobox, Input, ScrollArea, SegmentedControl, Select } from '../../components/ui';
import { useAlertStore } from '../../store/alertStore';
import { collections, formError } from './collection.service';
import { entryCaption, type Translate } from './formValues';
import type { CollectionDefinition, Entry } from './types';
import { filterFields, sourceFields, toggle, type Source } from './projectSources';
import { LoadingState, ErrorState } from '../../components/shared/Feedback';

type Option = { id: string; label: string; detail: string };
function Checklist({
  title,
  options,
  selected,
  change,
  t,
  empty,
}: {
  title: string;
  options: Option[];
  selected: string[];
  change: (ids: string[]) => void;
  t: Translate;
  empty: string;
}) {
  const [query, setQuery] = useState('');
  const shown = options.filter((o) =>
    (o.label + ' ' + o.detail).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const available = new Set(options.map((o) => o.id));
  const missing = selected.filter((id) => !available.has(id));
  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--color-text-muted)]">
          {t('Đã chọn', 'Selected')} {selected.length - missing.length} / {options.length}
        </span>
        {options.length > 6 && (
          <div className="relative min-w-0">
            <Search
              aria-hidden
              className="absolute top-2.5 left-2.5 text-[var(--color-text-muted)]"
              size={14}
            />
            <Input
              className="h-9 pl-8"
              aria-label={t('Tìm trong ', 'Search ') + title}
              placeholder={t('Tìm kiếm…', 'Search…')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </div>
      <ScrollArea
        className="max-h-60 rounded-lg border border-[var(--color-border-hover)]"
        viewportClassName="max-h-60"
        aria-label={title}
      >
        {shown.map((o) => (
          <label
            key={o.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-[var(--color-border)] px-3 py-2 last:border-0 hover:bg-[var(--color-surface)]"
          >
            <Checkbox
              label={o.label}
              checked={selected.includes(o.id)}
              onCheckedChange={() => change(toggle(selected, o.id))}
            />
            <span className="min-w-0 flex-1 wrap-anywhere">{o.label}</span>
            <span className="max-w-[46%] text-right text-xs wrap-anywhere text-[var(--color-text-muted)]">
              {o.detail}
            </span>
          </label>
        ))}
        {!shown.length && (
          <p className="p-4 text-[var(--color-text-muted)]">
            {options.length ? t('Không tìm thấy kết quả.', 'No matches.') : empty}
          </p>
        )}
      </ScrollArea>
      {missing.length > 0 && (
        <Button
          className="mt-2 min-h-10 text-[var(--color-error)]"
          onClick={() => change(selected.filter((id) => available.has(id)))}
        >
          {t('Gỡ mục không còn khả dụng', 'Remove unavailable items')} ({missing.length})
        </Button>
      )}
    </div>
  );
}

type Props = { source: Source; update: (patch: Partial<Source>) => void; t: Translate };
function Entries({ source, update, t }: Props) {
  const [rows, setRows] = useState<Entry[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    collections
      .entries(source.collectionId)
      .then((items) => {
        if (active) setRows(items);
      })
      .catch((e) => {
        if (active) setError(formError(e).message);
      });
    return () => {
      active = false;
    };
  }, [source.collectionId]);
  if (error) return <ErrorState message={error} />;
  if (!rows) return <LoadingState label={t('Đang tải bản ghi…', 'Loading entries…')} />;
  const status = {
    draft: t('Nháp', 'Draft'),
    published: t('Đã xuất bản', 'Published'),
    scheduled: t('Đã lên lịch', 'Scheduled'),
    archived: t('Lưu trữ', 'Archived'),
  };
  return (
    <Checklist
      t={t}
      title={t('Bản ghi', 'Entries')}
      options={rows.map((row) => ({
        id: row.id,
        label: entryCaption(row),
        detail: status[row.status] + ' · ' + row.id.slice(-6),
      }))}
      empty={t('Collection này chưa có bản ghi.', 'This collection has no entries.')}
      selected={source.entryIds}
      change={(entryIds) => update({ entryIds })}
    />
  );
}

const section =
  'grid min-w-0 gap-3 border-b border-[var(--color-border)] py-6 lg:grid-cols-[minmax(150px,1fr)_minmax(0,1.75fr)] lg:gap-9';
export function SourcePermissions({
  source,
  type,
  update,
  remove,
  t,
  published,
}: Props & {
  type?: CollectionDefinition;
  remove: () => void;
  published: boolean;
}) {
  const confirm = useAlertStore((s) => s.showConfirm);
  const fields = type ? sourceFields(type) : [];
  const filters = type ? filterFields(type) : [];
  const filter = filters.find((f) => f.id === source.filterFieldId);
  const accessLabel = t('Quyền truy cập', 'Access');
  const scopeLabel = t('Phạm vi bản ghi', 'Entry scope');
  const fieldLabel = t('Trường được phép đọc', 'Readable fields');
  const privateSource = source.access === 'private';
  return (
    <>
      {type ? (
        <>
          <section className={section}>
            <div>
              <h2 className="font-semibold">{accessLabel}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                {privateSource
                  ? t('Khách truy cập không thể đọc nguồn này.', 'Visitors cannot read this source.')
                  : published
                    ? t(
                        'Khách chỉ đọc được bản ghi đã xuất bản trong phạm vi bên dưới.',
                        'Visitors can only read published entries in the scope below.',
                      )
                    : t(
                        'Dự án đang là bản nháp. Quyền công khai có hiệu lực khi dự án được xuất bản.',
                        'Public access takes effect when this project is published.',
                      )}
              </p>
            </div>
            <SegmentedControl
              label={accessLabel}
              className="w-full self-start [&_button[data-state=checked]]:bg-[var(--color-text)] [&_button[data-state=checked]]:text-[var(--color-bg)] [&_button]:min-h-9 [&_button]:text-[13px]"
              value={source.access}
              options={[
                {
                  value: 'private',
                  label: t('Riêng tư', 'Private'),
                  icon: (
                    <>
                      <Lock size={14} />
                      {t('Riêng tư', 'Private')}
                    </>
                  ),
                },
                {
                  value: 'public',
                  label: t('Công khai', 'Public'),
                  icon: (
                    <>
                      <Globe size={14} />
                      {t('Công khai', 'Public')}
                    </>
                  ),
                },
              ]}
              onValueChange={(v) => update({ access: v as Source['access'] })}
            />
          </section>
          <section className={section}>
            <div>
              <h2 className="font-semibold">{scopeLabel}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                {t('Bản nháp và bản lưu trữ luôn được ẩn.', 'Drafts and archived entries stay hidden.')}
              </p>
            </div>
            <div className="grid min-w-0 gap-4">
              <Select
                label={scopeLabel}
                value={source.scope}
                className="min-h-10 text-[13px]"
                onValueChange={(v) => update({ scope: v as Source['scope'] })}
                options={[
                  { value: 'selected', label: t('Chọn từng bản ghi', 'Selected entries') },
                  {
                    value: 'published',
                    label: t('Tất cả bản đã và sẽ xuất bản', 'All current and future published entries'),
                  },
                  ...(filters.length
                    ? [{ value: 'equals', label: t('Lọc theo giá trị trường', 'Match a field value') }]
                    : []),
                  ...(type.kind === 'blog'
                    ? [{ value: 'featured', label: t('Bài nổi bật đã xuất bản', 'Published featured posts') }]
                    : []),
                ]}
              />
              {source.scope === 'selected' && <Entries source={source} update={update} t={t} />}
              {source.scope === 'equals' && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-2 text-xs">
                      {t('Trường lọc', 'Filter field')}
                      <Combobox
                        label={t('Trường lọc', 'Filter field')}
                        placeholder={t('Chọn trường', 'Choose field')}
                        value={filter?.id ?? ''}
                        className="min-h-10"
                        options={filters.map((f) => ({ value: f.id, label: f.label + ' · ' + f.key }))}
                        onValueChange={(id) =>
                          update({
                            filterFieldId: id,
                            equals: filters.find((f) => f.id === id)?.schema.type === 'text' ? '' : undefined,
                          })
                        }
                      />
                    </div>
                    {filter && (
                      <div className="grid gap-2 text-xs">
                        {t('Bằng', 'Equals')}
                        {filter.schema.type === 'boolean' ? (
                          <Select
                            label={t('Bằng', 'Equals')}
                            className="min-h-10"
                            placeholder={t('Chọn giá trị', 'Choose value')}
                            options={[
                              { value: 'true', label: t('Đúng', 'True') },
                              { value: 'false', label: t('Sai', 'False') },
                            ]}
                            value={source.equals === undefined ? '' : String(source.equals)}
                            onValueChange={(v) => update({ equals: v === 'true' })}
                          />
                        ) : (
                          <Input
                            aria-label={t('Bằng', 'Equals')}
                            className="min-h-10"
                            type={filter.schema.type === 'number' ? 'number' : 'text'}
                            step="any"
                            value={String(source.equals ?? '')}
                            onChange={(e) =>
                              update({
                                equals:
                                  filter.schema.type === 'number'
                                    ? e.target.value === ''
                                      ? undefined
                                      : e.target.valueAsNumber
                                    : e.target.value,
                              })
                            }
                          />
                        )}
                      </div>
                    )}
                  </div>
                  {filter && !source.fieldIds.includes(filter.id) && (
                    <p role="alert">
                      {t(
                        'Cấp quyền đọc cho cả trường lọc bên dưới.',
                        'Grant read access to the filter field below.',
                      )}
                    </p>
                  )}
                </>
              )}
            </div>
          </section>
          <section className={section}>
            <div>
              <h2 className="font-semibold">{fieldLabel}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                {type.kind === 'blog'
                  ? t(
                      'Bài công khai luôn gồm tiêu đề, nội dung và thông tin Blog. Duyệt trường tùy chỉnh trong Trường công khai trước.',
                      'Public posts include title, body and Blog metadata. Approve custom fields in Public fields first.',
                    )
                  : t(
                      'Chọn từng trường con. Trường JSON chia sẻ toàn bộ giá trị. Liên kết luôn riêng tư.',
                      'Select individual fields. JSON shares its entire value. Relations stay private.',
                    )}
              </p>
            </div>
            <Checklist
              t={t}
              title={fieldLabel}
              selected={source.fieldIds}
              change={(fieldIds) => update({ fieldIds })}
              options={fields.map((f) => ({ ...f, detail: f.path }))}
              empty={t('Không có trường khả dụng.', 'No available fields.')}
            />
          </section>
        </>
      ) : (
        <p className="py-5" role="alert">
          {t('Nguồn không còn tồn tại.', 'Missing source.')}
        </p>
      )}
      <Button
        variant="ghost"
        className="my-4 text-[var(--color-text-muted)] hover:text-[var(--color-error)]"
        onClick={async () => {
          if (
            await confirm(
              t(
                'Gỡ nguồn khỏi dự án khi lưu? Dữ liệu gốc vẫn được giữ.',
                'Disconnect this source on save? Original data will be kept.',
              ),
            )
          )
            remove();
        }}
      >
        <Unplug size={15} />
        {t('Gỡ nguồn', 'Disconnect')} {type?.name}
      </Button>
    </>
  );
}
