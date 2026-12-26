import { Select, Combobox, Input, NumberInput } from '../../components/ui';
import { useState } from 'react';
import type { ListControls } from '@cms/layout-core/query';
import type { BlockQuery, LayoutSection, Page } from '../../core/types/layout.types';
import { useUIStore } from '../../store/uiStore';
import { VisitorSettings } from './VisitorSettings';
import {
  assignmentsOf,
  propertiesFor,
  configure,
  filterValue,
  nodesOf,
  type DynamicSource,
  type SourceField,
} from './model';

interface Props {
  root: LayoutSection;
  isNew: boolean;
  sources: DynamicSource[];
  pages: Page[];
  allowDetail: boolean;
  onApply: (next: LayoutSection) => void;
}

function textOnly(prop: string) {
  return prop === 'url' || prop === 'href';
}
function fieldOption(field: SourceField) {
  return { value: field.id, label: field.label + ' · ' + field.key };
}

export function QueryForm({ root, isNew, sources, pages, allowDetail, onApply }: Props) {
  const vi = useUIStore((s) => s.language) === 'vi';
  const removed = (value: string) => ({
    value,
    disabled: true,
    label: vi ? 'Trường đã bị gỡ' : 'Removed field',
  });
  const initial = root.query;
  const [collectionId, setCollection] = useState(initial?.collectionId ?? '');
  const [mode, setMode] = useState<BlockQuery['mode']>(initial?.mode ?? 'list');
  const [limit, setLimit] = useState(String(initial?.limit ?? 20));
  const [sort, setSort] = useState(initial?.sort ?? 'newest');
  const [filterId, setFilter] = useState(initial?.filter?.fieldId ?? '');
  const [raw, setRaw] = useState(String(initial?.filter?.equals ?? ''));
  const [slugId, setSlugId] = useState(initial?.slugFieldId ?? '$id');
  const [detailPage, setDetailPage] = useState(initial?.detailPageId ?? '');
  const [assignments, setAssignments] = useState(() => assignmentsOf(root));
  const [interactive, setInteractive] = useState(!!initial?.controls);
  const [settings, setSettings] = useState<ListControls | undefined>(initial?.controls);
  const controls = interactive ? settings : undefined;
  const limitLabel = controls?.pagination
    ? vi
      ? 'Số mục mỗi trang'
      : 'Items per page'
    : vi
      ? 'Giới hạn'
      : 'Limit';
  const source = sources.find((s) => s.collectionId === collectionId);
  const fields = source?.fields ?? [];
  const visitorFields = fields.filter((field) => field.id !== '$id');
  const eligible = {
    filter: visitorFields,
    search: visitorFields.filter((field) => field.type === 'text'),
    sort: visitorFields.filter((field) => field.type !== 'boolean'),
  };
  const validControls =
    (!controls?.sortField || eligible.sort.some((field) => field.id === controls.sortField)) &&
    !controls?.search?.some((id) => !eligible.search.some((field) => field.id === id)) &&
    !controls?.filters?.some(({ fieldId }) => !eligible.filter.some((field) => field.id === fieldId));
  const filterField = fields.find((f) => f.id === filterId);
  const equals = filterField && filterValue(filterField, raw);
  const details = pages.filter(
    (p) =>
      p.isPublished &&
      nodesOf(p.layout.sections).some(
        ({ node }) => node.query?.mode === 'detail' && node.query.collectionId === collectionId,
      ),
  );
  const hasDetail = !!detailPage && details.some((p) => p._id === detailPage);
  const slots = nodesOf([root]).flatMap(({ node }) =>
    propertiesFor(node.type).map((prop) => ({ node, prop })),
  );
  const validBindings = assignments.every(({ prop, fieldId }) =>
    fieldId === '$detail'
      ? prop === 'href' && mode === 'list' && hasDetail
      : fields.some((f) => f.id === fieldId && (!textOnly(prop) || f.type === 'text')),
  );
  const needsLabel =
    isNew && assignments.some((a) => a.prop === 'href') && !assignments.some((a) => a.prop === 'label');
  const valid =
    source &&
    assignments.length > 0 &&
    validBindings &&
    !needsLabel &&
    (mode === 'detail'
      ? allowDetail && fields.some((f) => f.id === slugId && f.type === 'text')
      : Number.isInteger(+limit) &&
        +limit >= 1 &&
        +limit <= 50 &&
        validControls &&
        (!detailPage || hasDetail) &&
        (!filterId || equals !== undefined));
  function selectDetail(id: string) {
    setDetailPage(id);
    if (!id) setAssignments((current) => current.filter((a) => a.fieldId !== '$detail'));
  }
  function changeSource(id: string) {
    setCollection(id);
    setFilter('');
    setRaw('');
    setSlugId('$id');
    setDetailPage('');
    setAssignments([]);
    setInteractive(false);
    setSettings(undefined);
  }
  function apply() {
    if (!valid) return;
    const query: BlockQuery =
      mode === 'detail'
        ? { collectionId, mode, slugFieldId: slugId }
        : {
            collectionId,
            mode,
            limit: +limit,
            sort,
            ...(controls && { controls }),
            ...(filterId && equals !== undefined && { filter: { fieldId: filterId, equals } }),
            ...(detailPage && { detailPageId: detailPage }),
          };
    const finished = configure(root, query, assignments);
    if (isNew) finished.children = finished.children?.filter((child) => child.bindings);
    onApply(finished);
  }
  if (!sources.length)
    return (
      <p>
        {vi
          ? 'Chưa có nguồn công khai. Cấp quyền trong Collections → Nguồn dữ liệu Project hoặc tạo Collection từ thẻ tĩnh.'
          : 'No public sources. Grant access under Collections → Project sources, or create a collection from a static card.'}
      </p>
    );
  if (!slots.length)
    return (
      <p>
        {vi
          ? 'Chọn thẻ có tiêu đề, mô tả, nhãn, ảnh, liên kết hoặc nút.'
          : 'Choose a card containing a heading, description, badge, image, link or button.'}
      </p>
    );
  return (
    <div className="dynamic-stack">
      <div className="dynamic-grid">
        <label>
          {vi ? 'Nguồn dữ liệu' : 'Source'}
          <Combobox
            label={vi ? 'Nguồn dữ liệu' : 'Source'}
            value={collectionId}
            onValueChange={changeSource}
            options={[
              { value: '', label: vi ? 'Chọn Collection' : 'Select collection' },
              ...(collectionId && !source
                ? [{ value: collectionId, disabled: true, label: vi ? 'Nguồn đã bị gỡ' : 'Source removed' }]
                : []),
              ...sources.map((s) => ({
                value: s.collectionId,
                label: s.name + ' (' + s.entries.length + ')',
              })),
            ]}
          />
        </label>
        <label>
          {vi ? 'Hiển thị' : 'Display'}
          <Select
            label={vi ? 'Hiển thị' : 'Display'}
            value={mode}
            onValueChange={(v) => {
              setMode(v as BlockQuery['mode']);
              selectDetail('');
            }}
            options={[
              { value: 'list', label: vi ? 'Danh sách lặp' : 'Repeating list' },
              { value: 'detail', disabled: !allowDetail, label: vi ? 'Trang chi tiết' : 'Detail page' },
            ]}
          />
        </label>
      </div>
      {!allowDetail && (
        <p>
          {vi
            ? 'Chỉ một mẫu chi tiết mỗi trang. Đường dẫn post dành cho Blog.'
            : 'Only one detail template per page. The post path is reserved for Blog.'}
        </p>
      )}
      {source && (
        <>
          {mode === 'list' ? (
            <>
              <div className="dynamic-grid">
                <label>
                  {limitLabel} (1–50)
                  <NumberInput
                    label={limitLabel}
                    min={1}
                    max={50}
                    value={limit ? Number(limit) : undefined}
                    onClear={() => setLimit('')}
                    onValueChange={(v) => setLimit(String(v))}
                  />
                </label>
                <label>
                  {vi ? 'Thứ tự' : 'Sort'}
                  <Select
                    label={vi ? 'Thứ tự' : 'Order'}
                    value={sort}
                    onValueChange={(v) => setSort(v as typeof sort)}
                    options={[
                      { value: 'newest', label: vi ? 'Mới nhất' : 'Newest' },
                      { value: 'oldest', label: vi ? 'Cũ nhất' : 'Oldest' },
                    ]}
                  />
                </label>
                <label>
                  {vi ? 'Bộ lọc cố định' : 'Fixed filter'}
                  <Select
                    label={vi ? 'Bộ lọc cố định' : 'Fixed filter'}
                    value={filterId}
                    onValueChange={(id) => {
                      setFilter(id);
                      setRaw('');
                    }}
                    options={[
                      { value: '', label: vi ? 'Không lọc' : 'No filter' },
                      ...fields.map(fieldOption),
                      ...(filterId && !filterField ? [removed(filterId)] : []),
                    ]}
                  />
                </label>
                {filterField && (
                  <label>
                    {vi ? 'Bằng' : 'Equals'}
                    {filterField.type === 'boolean' ? (
                      <Select
                        label={vi ? 'Bằng' : 'Equals'}
                        value={raw}
                        onValueChange={setRaw}
                        options={['', 'true', 'false'].map((value) => ({
                          value,
                          label: value || (vi ? 'Chọn' : 'Select'),
                        }))}
                      />
                    ) : (
                      <Input type={filterField.type} value={raw} onChange={(e) => setRaw(e.target.value)} />
                    )}
                  </label>
                )}
              </div>
              <VisitorSettings
                eligible={eligible}
                validControls={validControls}
                controls={controls}
                onChange={setSettings}
                onToggle={(enabled) => {
                  if (enabled && !settings)
                    setSettings({
                      language: vi ? 'vi' : 'en',
                      pagination: 'pages',
                    });
                  setInteractive(enabled);
                }}
              />
              {slots.some((s) => s.prop === 'href') && (
                <label>
                  {vi ? 'Trang chi tiết đã xuất bản' : 'Published detail page'}
                  <Combobox
                    label={vi ? 'Trang chi tiết đã xuất bản' : 'Published detail page'}
                    value={detailPage}
                    onValueChange={selectDetail}
                    options={[
                      { value: '', label: vi ? 'Không liên kết' : 'No linked page' },
                      ...details.map((p) => ({ value: p._id, label: p.title + ' · ' + p.slug })),
                      ...(detailPage && !hasDetail
                        ? [
                            {
                              value: detailPage,
                              disabled: true,
                              label: vi ? 'Trang không còn khả dụng' : 'Page unavailable',
                            },
                          ]
                        : []),
                    ]}
                  />
                  <small>
                    {vi
                      ? 'Chọn trang cùng nguồn, sau đó chọn “Đường dẫn chi tiết” cho href. Bộ lọc danh sách không giới hạn quyền đọc chi tiết.'
                      : 'Choose a page using this source, then bind href to “Detail URL”. The list filter does not restrict detail access.'}
                  </small>
                </label>
              )}
            </>
          ) : (
            <label>
              {vi ? 'Trường làm slug cho từng bản ghi' : 'Entry slug field'}
              <Select
                label={vi ? 'Trường làm slug' : 'Entry slug field'}
                value={slugId}
                onValueChange={setSlugId}
                options={[
                  ...fields.filter((f) => f.type === 'text').map(fieldOption),
                  ...(!fields.some((f) => f.id === slugId && f.type === 'text') ? [removed(slugId)] : []),
                ]}
              />
            </label>
          )}
          <h3>{vi ? 'Nối trường vào block' : 'Bind fields to blocks'}</h3>
          {slots.map(({ node, prop }) => {
            const value = assignments.find((a) => a.nodeId === node.id && a.prop === prop)?.fieldId ?? '';
            const options = fields.filter((f) => !textOnly(prop) || f.type === 'text');
            const canLink = mode === 'list' && hasDetail && prop === 'href';
            return (
              <label key={node.id + '-' + prop} className="dynamic-binding">
                <span>
                  {node.name || node.type} · {prop}
                  <small>{String(node.props[prop] ?? '').slice(0, 70)}</small>
                </span>
                <Combobox
                  label={(node.name || node.type) + ' · ' + prop}
                  value={value}
                  onValueChange={(fieldId) => {
                    const next = assignments.filter((a) => a.nodeId !== node.id || a.prop !== prop);
                    if (fieldId) next.push({ nodeId: node.id, prop, fieldId });
                    setAssignments(next);
                  }}
                  options={[
                    {
                      value: '',
                      label: isNew
                        ? vi
                          ? 'Bỏ qua'
                          : 'Skip'
                        : vi
                          ? 'Giữ nội dung tĩnh'
                          : 'Keep static content',
                    },
                    ...(canLink
                      ? [{ value: '$detail', label: vi ? 'Đường dẫn chi tiết' : 'Detail URL' }]
                      : []),
                    ...(value && !(canLink && value === '$detail') && !options.some((f) => f.id === value)
                      ? [removed(value)]
                      : []),
                    ...options.map(fieldOption),
                  ]}
                />
              </label>
            );
          })}
          {!assignments.length && <p>{vi ? 'Chọn ít nhất một trường.' : 'Bind at least one field.'}</p>}
          {needsLabel && (
            <p role="alert">{vi ? 'Chọn trường cho nhãn liên kết.' : 'Choose a label field for the link.'}</p>
          )}
          <button className="dynamic-primary" type="button" disabled={!valid} onClick={apply}>
            {vi ? 'Áp dụng vào mẫu' : 'Apply to template'}
          </button>
        </>
      )}
    </div>
  );
}
