import { useEffect, useRef, type ReactNode } from 'react';
import { ListFilter, RotateCcw, Search } from 'lucide-react';
import type { ListState, ListValue } from '@cms/layout-core/query';
import type { LayoutSection } from '../../core/types/layout.types';
import { Checkbox, Combobox, Input, Popover, ScrollArea, Select } from '../../components/ui';
import { ListPager } from './ListPager';
import { useList } from './useList';
import './visitorList.css';

function SearchField({
  value,
  placeholder,
  onSearch,
}: {
  value: string;
  placeholder: string;
  onSearch: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const submit = useRef(onSearch);
  useEffect(() => {
    submit.current = onSearch;
  }, [onSearch]);
  useEffect(() => {
    if (input.current && input.current.value !== value) input.current.value = value;
    return () => window.clearTimeout(timer.current);
  }, [value]);
  return (
    <label className="relative block flex-1 min-w-0">
      <Search size={17} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2" />
      <Input
        type="search"
        className="pl-10!"
        aria-label={placeholder}
        placeholder={placeholder}
        ref={input}
        defaultValue={value}
        maxLength={120}
        onChange={(e) => {
          const text = e.currentTarget.value;
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => submit.current(text), 300);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            window.clearTimeout(timer.current);
            onSearch(e.currentTarget.value);
          }
        }}
      />
    </label>
  );
}

type List = NonNullable<ReturnType<typeof useList>>;
function Control({ list, slot }: { list: List; slot: string }) {
  const { state, result, change, busy, failed, rows } = list;
  const { controls: c, choices, order, total, pageSize, sortLabel } = result;
  const vi = c.language !== 'en';
  const refine = (patch: ListState) => change({ ...state, ...patch, page: undefined });
  const all = vi ? 'Tất cả' : 'All';
  const display = (v: ListValue) =>
    typeof v === 'boolean'
      ? v
        ? vi
          ? 'Có'
          : 'Yes'
        : vi
          ? 'Không'
          : 'No'
      : String(v) || (vi ? '(Trống)' : '(Empty)');
  if (slot === 'search' && c.search?.length)
    return (
      <SearchField
        value={state.search ?? ''}
        placeholder={c.placeholder || (vi ? 'Tìm kiếm' : 'Search')}
        onSearch={(search) => refine({ search })}
      />
    );
  if (slot === 'sort' && c.sort)
    return (
      <Select
        label={vi ? 'Sắp xếp' : 'Sort'}
        value={state.sort ?? order}
        onValueChange={(sort) => refine({ sort: sort as ListState['sort'] })}
        options={[
          { value: 'newest', label: vi ? 'Mới nhất' : 'Newest first' },
          { value: 'oldest', label: vi ? 'Cũ nhất' : 'Oldest first' },
          ...(c.sortField
            ? [
                { value: 'asc', label: sortLabel + (vi ? ' tăng dần' : ' ascending') },
                { value: 'desc', label: sortLabel + (vi ? ' giảm dần' : ' descending') },
              ]
            : []),
        ]}
      />
    );
  if (slot === 'reset') {
    const active = !!(
      state.search ||
      state.filters?.some((values) => values.length) ||
      state.sort ||
      state.page
    );
    return (
      <button type="button" disabled={!active && !failed} className="cms-reset" onClick={() => change({})}>
        <RotateCcw size={15} aria-hidden />
        {vi ? 'Đặt lại' : 'Reset'}
      </button>
    );
  }
  if (slot === 'pager' && c.pagination && !failed)
    return (
      <ListPager
        page={state.page ?? 1}
        pageSize={pageSize}
        total={total}
        mode={c.pagination}
        busy={!!busy}
        vi={vi}
        moreLabel={c.moreLabel}
        onPage={(page) => change({ ...state, page }, c.pagination === 'more')}
      />
    );
  if (slot === 'empty' && !failed && !busy && !rows.length)
    return (
      <p className="col-span-full py-6 text-center" role="status">
        {c.empty || (vi ? 'Không tìm thấy kết quả.' : 'No matching entries.')}
      </p>
    );
  const i = c.filters?.findIndex((f) => 'filter:' + f.fieldId === slot) ?? -1;
  const f = c.filters?.[i];
  if (!f) return null;
  const values = choices[i];
  const selected = state.filters?.[i] ?? [];
  const label = f.label || f.fieldId;
  function choose(next: ListValue[]) {
    refine({ filters: c.filters!.map((_, index) => (index === i ? next : (state.filters?.[index] ?? []))) });
  }
  if (f.kind === 'select') {
    const Picker = values.length > 10 ? Combobox : Select;
    return (
      <Picker
        label={label}
        value={selected.length ? String(values.indexOf(selected[0])) : ''}
        onValueChange={(key) => choose(key === '' ? [] : [values[Number(key)]])}
        options={[
          { value: '', label: label + ' · ' + all },
          ...values.map((v, index) => ({ value: String(index), label: label + ' · ' + display(v) })),
        ]}
      />
    );
  }
  return (
    <Popover.Root>
      <Popover.Trigger className="ui-field flex items-center gap-2" aria-label={label}>
        <ListFilter aria-hidden size={16} />
        <span className="truncate">{label}</span>
        {selected.length > 0 && <span className="ml-auto tabular-nums">{selected.length}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-editor-chrome
          className="ui-floating w-64 max-w-[90vw] p-2"
          sideOffset={5}
          collisionPadding={8}
          align="start"
          aria-label={label}
        >
          <ScrollArea className="max-h-[min(18rem,50vh)]" viewportClassName="max-h-[min(18rem,50vh)]">
            {values.map((v, index) => (
              <label key={index} className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm">
                <Checkbox
                  label={display(v)}
                  checked={selected.includes(v)}
                  disabled={selected.length >= 10 && !selected.includes(v)}
                  onCheckedChange={(on) => choose(on ? [...selected, v] : selected.filter((x) => x !== v))}
                />
                <span className="[overflow-wrap:anywhere]">{display(v)}</span>
              </label>
            ))}
            {!values.length && <p className="p-2 text-sm">{vi ? 'Không có lựa chọn' : 'No options'}</p>}
          </ScrollArea>
          <button type="button" className="w-full min-h-11 text-sm font-medium" onClick={() => choose([])}>
            {vi ? 'Bỏ chọn' : 'Clear selection'}
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function PlacedControl({ section }: { section: LayoutSection }) {
  const list = useList(String(section.props.listId));
  if (!list) return null;
  return (
    <div className="cms-list-control @container" data-cms-style={section.id} id={section.name || section.id}>
      <Control list={list} slot={String(section.props.slot)} />
    </div>
  );
}

export function VisitorList({ id, render }: { id: string; render: (row: LayoutSection) => ReactNode }) {
  const list = useList(id);
  if (!list) return null;
  const { result, placed, busy, failed, rows, change } = list;
  const { controls: c, total } = result;
  const vi = c.language !== 'en';
  const slots = [
    ...(c.search?.length ? ['search'] : []),
    ...(c.filters ?? []).map((f) => 'filter:' + f.fieldId),
    ...(c.sort ? ['sort'] : []),
  ];
  if (slots.length) slots.push('reset');
  const inline = slots.filter((slot) => !placed.has(slot));
  return (
    <>
      <div id={id} className="cms-list-header cms-list-control" aria-busy={busy}>
        {inline.map((slot) => (
          <div
            className={slot === 'search' ? 'cms-list-search' : slot === 'reset' ? 'cms-list-reset' : ''}
            key={slot}
          >
            <Control list={list} slot={slot} />
          </div>
        ))}
        <span role="status" className="text-sm tabular-nums">
          {failed
            ? ''
            : busy
              ? vi
                ? 'Đang tải…'
                : 'Loading…'
              : vi
                ? total + ' kết quả'
                : total + (total === 1 ? ' result' : ' results')}
        </span>
      </div>
      {failed && (
        <div role="alert" className="col-span-full">
          {vi ? 'Không thể tải danh sách.' : 'Could not load the list.'}
          <button className="ml-2 min-h-11 underline" type="button" onClick={() => change({})}>
            {vi ? 'Tải lại từ đầu' : 'Reload from start'}
          </button>
        </div>
      )}
      {!placed.has('empty') && <Control list={list} slot="empty" />}
      {rows.map(render)}
      {!placed.has('pager') && c.pagination && total > result.pageSize && (
        <div className="@container w-full py-3 col-span-full">
          <Control list={list} slot="pager" />
        </div>
      )}
    </>
  );
}
