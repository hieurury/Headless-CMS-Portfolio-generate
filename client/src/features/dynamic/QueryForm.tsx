import { useState } from 'react';
import type { BlockQuery, LayoutSection, Page } from '../../core/types/layout.types';
import { useUIStore } from '../../store/uiStore';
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
  return (
    <option key={field.id} value={field.id}>
      {field.label} · {field.key}
    </option>
  );
}

export function QueryForm({ root, isNew, sources, pages, allowDetail, onApply }: Props) {
  const vi = useUIStore((s) => s.language) === 'vi';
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
  const source = sources.find((s) => s.collectionId === collectionId);
  const fields = source?.fields ?? [];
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
          <select value={collectionId} onChange={(e) => changeSource(e.target.value)}>
            <option value="">{vi ? 'Chọn Collection' : 'Select collection'}</option>
            {collectionId && !source && (
              <option disabled value={collectionId}>
                {vi ? 'Nguồn đã bị gỡ' : 'Source removed'}
              </option>
            )}
            {sources.map((s) => (
              <option key={s.collectionId} value={s.collectionId}>
                {s.name} ({s.entries.length})
              </option>
            ))}
          </select>
        </label>
        <label>
          {vi ? 'Hiển thị' : 'Display'}
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as BlockQuery['mode']);
              selectDetail('');
            }}
          >
            <option value="list">{vi ? 'Danh sách lặp' : 'Repeating list'}</option>
            <option value="detail" disabled={!allowDetail}>
              {vi ? 'Trang chi tiết' : 'Detail page'}
            </option>
          </select>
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
                  {vi ? 'Giới hạn (1–50)' : 'Limit (1–50)'}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                  />
                </label>
                <label>
                  {vi ? 'Thứ tự' : 'Sort'}
                  <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                    <option value="newest">{vi ? 'Mới nhất' : 'Newest'}</option>
                    <option value="oldest">{vi ? 'Cũ nhất' : 'Oldest'}</option>
                  </select>
                </label>
                <label>
                  {vi ? 'Lọc theo trường' : 'Filter field'}
                  <select
                    value={filterId}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setRaw('');
                    }}
                  >
                    <option value="">{vi ? 'Không lọc' : 'No filter'}</option>
                    {fields.map(fieldOption)}
                    {filterId && !filterField && (
                      <option disabled value={filterId}>
                        {vi ? 'Trường đã bị gỡ' : 'Removed field'}
                      </option>
                    )}
                  </select>
                </label>
                {filterField && (
                  <label>
                    {vi ? 'Bằng' : 'Equals'}
                    {filterField.type === 'boolean' ? (
                      <select value={raw} onChange={(e) => setRaw(e.target.value)}>
                        <option value="">—</option>
                        <option value="true">true</option>
                        <option value="false">false</option>
                      </select>
                    ) : (
                      <input type={filterField.type} value={raw} onChange={(e) => setRaw(e.target.value)} />
                    )}
                  </label>
                )}
              </div>
              {slots.some((s) => s.prop === 'href') && (
                <label>
                  {vi ? 'Trang chi tiết đã xuất bản' : 'Published detail page'}
                  <select value={detailPage} onChange={(e) => selectDetail(e.target.value)}>
                    <option value="">{vi ? 'Không liên kết' : 'No linked page'}</option>
                    {details.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title} · {p.slug}
                      </option>
                    ))}
                    {detailPage && !hasDetail && (
                      <option disabled value={detailPage}>
                        {vi ? 'Trang không còn khả dụng' : 'Page unavailable'}
                      </option>
                    )}
                  </select>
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
              <select value={slugId} onChange={(e) => setSlugId(e.target.value)}>
                {fields.filter((f) => f.type === 'text').map(fieldOption)}
                {!fields.some((f) => f.id === slugId && f.type === 'text') && (
                  <option disabled value={slugId}>
                    {vi ? 'Trường đã bị gỡ' : 'Removed field'}
                  </option>
                )}
              </select>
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
                <select
                  value={value}
                  onChange={(e) => {
                    const next = assignments.filter((a) => a.nodeId !== node.id || a.prop !== prop);
                    if (e.target.value) next.push({ nodeId: node.id, prop, fieldId: e.target.value });
                    setAssignments(next);
                  }}
                >
                  <option value="">
                    {isNew ? (vi ? 'Bỏ qua' : 'Skip') : vi ? 'Giữ nội dung tĩnh' : 'Keep static content'}
                  </option>
                  {canLink && <option value="$detail">{vi ? 'Đường dẫn chi tiết' : 'Detail URL'}</option>}
                  {value && !(canLink && value === '$detail') && !options.some((f) => f.id === value) && (
                    <option disabled value={value}>
                      {vi ? 'Trường đã bị gỡ' : 'Removed field'}
                    </option>
                  )}
                  {options.map(fieldOption)}
                </select>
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
