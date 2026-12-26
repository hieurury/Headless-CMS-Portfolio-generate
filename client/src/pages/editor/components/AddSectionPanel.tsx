import { nodesOf } from '../../../features/dynamic/model';
import { instance } from '@cms/layout-core/design';
import { DesignContext } from '../../../features/design/DesignContext';
import { sectionLibrary, stackPreset } from '../../../core/registry/sectionLibrary';
import { useLibraryDrag, useLibraryIds, type Destination } from './insertLibrary';
import { blockLabelsVi } from './libraryLabels';
import { Dialog } from 'radix-ui';
import { Input, Select } from '../../../components/ui/fields';
import { ScrollArea } from '../../../components/ui/scroll';
import { useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  GripVertical,
  Star,
  Layers,
  ImageIcon,
  Plus,
  Search,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import { templateLibrary, TEMPLATE_CATEGORIES } from '../../../core/registry/templateLibrary';
import { PageRenderer, RuntimeSection } from '../../../core/renderer/PageRenderer';
import { gridLayout, flexLayout } from '../../../core/renderer/geometry';
import { buildSection } from '../../../features/editor/sections';
import type { LayoutSection, PageLayout } from '../../../core/types/layout.types';
import { panelSearch } from './panelSearch';

interface AddSectionPanelProps {
  layout: PageLayout;
  onAddTemplate: (tree: LayoutSection, target?: Destination) => boolean;
  onClose: () => void;
  addingToContainer?: boolean;
}

type Group = 'blocks' | 'layout' | 'sections' | 'templates';
type Label = { name: string; description?: string };
type InsertItem = Label & {
  id: string;
  group: Group;
  category: string;
  icon: ReactNode;
  build: () => LayoutSection;
};

const vietnameseTemplates: Record<string, Label> = {
  'navbar-modern': { name: 'Thanh điều hướng', description: 'Thanh menu cố định với logo, liên kết và nút.' },
  'hero-minimal': { name: 'Mở đầu tối giản', description: 'Phần giới thiệu nổi bật với tiêu đề lớn.' },
  'bento-grid': { name: 'Lưới Bento', description: 'Lưới bất đối xứng để giới thiệu hình ảnh và tính năng.' },
  'cta-section': { name: 'Kêu gọi hành động', description: 'Khối lời mời liên hệ và nút hành động.' },
};

const categoryNames: Record<string, string> = {
  shared: 'Dùng chung',
  dynamic: 'Danh sách động',
  navigation: 'Điều hướng',
  hero: 'Mở đầu',
  layout: 'Bố cục',
  components: 'Thành phần',
  media: 'Đa phương tiện',
  content: 'Nội dung',
  forms: 'Biểu mẫu',
};

export function AddSectionPanel({ layout, onAddTemplate, onClose, addingToContainer }: AddSectionPanelProps) {
  const [recent, remember] = useLibraryIds('recent');
  const [favorites, toggle] = useLibraryIds('favorites');
  const [collection, setCollection] = useState('all');
  const [invalid, setInvalid] = useState(false);
  const [tab, setTab] = useState<Group | 'all'>('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const language = useUIStore((state) => state.language);
  const vi = language === 'vi';
  const tr = t(language).editor.addSectionPanel;
  const groupNames = {
    blocks: tr.blocks,
    layout: tr.layout,
    sections: vi ? 'Khu vực' : 'Sections',
    templates: tr.templates,
  };
  const groups = Object.keys(groupNames) as Group[];
  const blockLabels: Record<string, Label> = vi
    ? { ...tr.componentEntries, ...blockLabelsVi }
    : tr.componentEntries;
  const matches = panelSearch(search);

  const design = useContext(DesignContext);
  const results: InsertItem[] = [];
  const nodes = nodesOf(layout.sections);
  for (const { node } of nodes) {
    const c = node.query?.controls;
    if (!c) continue;
    const slots: [string, string][] = [['empty', vi ? 'Trạng thái trống' : 'Empty state']];
    if (c.search?.length) slots.push(['search', vi ? 'Ô tìm kiếm' : 'Search field']);
    c.filters?.forEach((f, i) =>
      slots.push(['filter:' + f.fieldId, f.label || (vi ? 'Bộ lọc ' : 'Filter ') + (i + 1)]),
    );
    if (c.sort) slots.push(['sort', vi ? 'Sắp xếp' : 'Sort order']);
    if (c.pagination)
      slots.push([
        'pager',
        c.pagination === 'more' ? (vi ? 'Tải thêm' : 'Load more') : vi ? 'Phân trang' : 'Pagination',
      ]);
    if (slots.length > 1) slots.push(['reset', vi ? 'Đặt lại' : 'Reset filters']);
    for (const [slot, caption] of slots) {
      const description =
        (vi ? 'Danh sách · ' : 'List · ') + (node.name || node.type + ' ' + node.id.slice(-6));
      if (
        !matches(caption, description, 'dynamic search filter pagination danh sách động') ||
        nodes.some(
          ({ node: n }) => n.type === 'list-control' && n.props.listId === node.id && n.props.slot === slot,
        )
      )
        continue;
      results.push({
        id: 'list-' + node.id + '-' + slot,
        group: 'blocks',
        category: 'dynamic',
        name: caption,
        description,
        icon: <Layers size={16} />,
        build: () => ({ ...buildSection('list-control'), props: { listId: node.id, slot, caption } }),
      });
    }
  }
  for (const item of design?.components ?? []) {
    if (item.archived || !matches(item.name, 'shared global component dùng chung', item.root.type)) continue;
    results.push({
      id: 'shared-' + item.id,
      group: 'blocks',
      category: 'shared',
      name: item.name,
      description: vi ? 'Liên kết với bản gốc trong dự án.' : 'Linked to the main component in this project.',
      icon: componentRegistry.getEntry('global-component')?.icon,
      build: () => instance(crypto.randomUUID(), item.id),
    });
  }
  for (const entry of componentRegistry.getAll()) {
    if (entry.isInternal) continue;
    const group = entry.category === 'layout' ? 'layout' : 'blocks';
    const { name, description } = blockLabels[entry.type] ?? {
      name: entry.displayName,
      description: entry.description,
    };
    if (
      !matches(
        entry.type,
        name,
        description,
        entry.displayName,
        entry.description,
        groupNames[group],
        entry.category,
        categoryNames[entry.category],
        ...(entry.keywords ?? []),
      )
    )
      continue;
    results.push({
      id: entry.type,
      name,
      description,
      group,
      category: entry.category,
      icon: entry.icon,
      build: () => buildSection(entry.type),
    });
  }
  if (matches('Stack flex column vertical bố cục xếp dọc'))
    results.push({
      id: 'stack',
      name: vi ? 'Xếp dọc' : 'Stack',
      description: vi ? 'Flex xếp các phần tử theo chiều dọc.' : 'A vertical Flex preset.',
      group: 'layout',
      category: 'layout',
      icon: <Layers size={16} />,
      build: stackPreset,
    });
  for (const section of sectionLibrary(vi)) {
    if (matches(section.id, section.name, section.description, groupNames.sections))
      results.push({ ...section, group: 'sections', category: 'sections' });
  }
  for (const template of templateLibrary) {
    const { name, description } =
      vi && vietnameseTemplates[template.id] ? vietnameseTemplates[template.id] : template;
    if (
      !matches(
        template.id,
        name,
        description,
        template.name,
        template.description,
        template.category,
        categoryNames[template.category],
        tr.templates,
      )
    )
      continue;
    results.push({ ...template, name, description, group: 'templates' });
  }

  const filtered = results.filter(
    (item) => (tab === 'all' || item.group === tab) && (category === 'all' || item.category === category),
  );
  const groupsByCategory = Array.from(
    new Set(filtered.map((item) => (item.group === 'templates' ? 'templates' : item.category))),
  );
  const chosen = collection === 'favorites' ? favorites : recent;
  const sections =
    collection === 'all'
      ? groupsByCategory.map((group) => ({
          group,
          title:
            group === 'templates'
              ? tr.templates
              : group === 'sections'
                ? groupNames.sections
                : vi
                  ? categoryNames[group]
                  : group[0].toUpperCase() + group.slice(1),
          items: filtered.filter(
            (item) => (item.group === 'templates' ? 'templates' : item.category) === group,
          ),
        }))
      : [
          {
            group: collection,
            title: collection === 'favorites' ? (vi ? 'Yêu thích' : 'Favorites') : vi ? 'Gần đây' : 'Recent',
            items: chosen.flatMap((id) => filtered.filter((item) => item.id === id)),
          },
        ];
  const items = sections.flatMap((section) => section.items);
  const current = items[active] ?? items[0];
  const select = (index: number) => {
    setActive(index);
    list.current?.querySelectorAll('[role="option"]')[index]?.scrollIntoView({ block: 'nearest' });
  };
  const insert = (item: InsertItem, target?: Destination) => {
    if (!onAddTemplate(item.build(), target)) {
      setInvalid(true);
      return;
    }
    remember(item.id);
    onClose();
  };
  const { handlers, overlay, dragging } = useLibraryDrag(layout, insert, vi);

  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
    setInvalid(false);
  }, [search, tab, category, collection]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {overlay}
      <Dialog.Portal>
        <Dialog.Overlay
          style={dragging ? { opacity: 0 } : undefined}
          data-editor-chrome
          className="fixed inset-0 z-[1000] bg-black/45"
        />
        <Dialog.Content
          data-library-drag={dragging || undefined}
          style={dragging ? { opacity: 0 } : undefined}
          aria-modal="true"
          data-editor-chrome
          aria-describedby={undefined}
          className="ui-dialog w-[min(890px,95vw)] h-[min(590px,92dvh)] overflow-hidden"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing || !items.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              if (
                event.target instanceof Element &&
                event.target.closest('.ui-floating,button[role=combobox]')
              )
                return;
              event.preventDefault();
              input.current?.focus();
              select((active + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
            } else if (event.target === input.current && event.key === 'Enter' && current) {
              event.preventDefault();
              insert(current);
            }
          }}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-3 px-4 py-3">
              <Dialog.Title className="shrink-0 text-sm font-semibold max-sm:sr-only">
                {addingToContainer ? tr.addBlockToContainer : tr.addToPage}
              </Dialog.Title>
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-3 focus-within:border-[var(--color-text-muted)]">
                <Search size={15} className="shrink-0 text-[var(--color-text-faint)]" />
                <Input
                  bare
                  ref={input}
                  role="combobox"
                  aria-expanded="true"
                  aria-label={vi ? 'Tìm thành phần' : 'Find an element'}
                  aria-autocomplete="list"
                  aria-controls="insert-options"
                  aria-activedescendant={current ? 'option-' + current.id : undefined}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setActive(0);
                  }}
                  placeholder={vi ? 'Tìm block, bố cục, mẫu…' : 'Find blocks, layouts, templates…'}
                  className="min-w-0 flex-1 py-2 text-sm outline-none bg-transparent"
                />
                {search && (
                  <button
                    aria-label={vi ? 'Xóa tìm kiếm' : 'Clear search'}
                    onClick={() => {
                      setSearch('');
                      setActive(0);
                      input.current?.focus();
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <button aria-label={vi ? 'Đóng' : 'Close'} onClick={onClose} className="p-1">
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-1 px-4 pb-3 [scrollbar-width:none] overflow-x-auto border-b border-[var(--color-border)]">
              {(['all', ...groups] as const).map((key) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  className={clsx(
                    'flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs whitespace-nowrap',
                    tab === key
                      ? 'bg-[var(--color-text)] text-[var(--color-bg)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]',
                  )}
                  onClick={() => {
                    setTab(key);
                    setCategory('all');
                    setActive(0);
                    input.current?.focus();
                  }}
                >
                  {key === 'all' ? tr.all : groupNames[key]}
                  <span className="tabular-nums opacity-75">
                    {results.filter((item) => key === 'all' || item.group === key).length}
                  </span>
                </button>
              ))}
              <Select
                label={vi ? 'Danh sách' : 'Library'}
                className="ml-auto shrink-0 w-auto"
                value={collection}
                onValueChange={(value) => {
                  setCollection(value);
                  setActive(0);
                }}
                options={[
                  { value: 'all', label: vi ? 'Thư viện' : 'Library' },
                  { value: 'favorites', label: vi ? 'Yêu thích' : 'Favorites' },
                  { value: 'recent', label: vi ? 'Gần đây' : 'Recent' },
                ]}
              />
              {tab === 'templates' && (
                <Select
                  value={category}
                  label={vi ? 'Danh mục' : 'Category'}
                  onValueChange={(next) => {
                    setCategory(next);
                    setActive(0);
                  }}
                  className="ml-auto w-auto shrink-0"
                  options={[
                    { value: 'all', label: vi ? 'Tất cả danh mục' : 'All categories' },
                    ...TEMPLATE_CATEGORIES.map(({ id, label }) => ({
                      value: id,
                      label: vi ? categoryNames[id] : label,
                    })),
                  ]}
                />
              )}
            </div>

            <div className="flex min-h-0 flex-1 max-sm:flex-col">
              <ScrollArea
                viewportRef={list}
                id="insert-options"
                role="listbox"
                aria-label={addingToContainer ? tr.addBlockToContainer : tr.addToPage}
                className="min-h-0 w-[42%] max-sm:w-full max-sm:flex-1"
                viewportClassName="p-2"
              >
                {sections.map(
                  ({ group, title, items: grouped }) =>
                    grouped.length > 0 && (
                      <div key={group} role="group" aria-label={title}>
                        <div className="px-3 pt-3 pb-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                          {title}
                        </div>
                        {grouped.map((item) => (
                          <button
                            key={item.id}
                            role="option"
                            aria-selected={current === item}
                            tabIndex={-1}
                            id={'option-' + item.id}
                            onMouseMove={() => setActive(items.indexOf(item))}
                            onClick={() => insert(item)}
                            className={clsx(
                              'w-full flex gap-3 items-center text-left rounded-md py-2.5 px-3 text-[13px]',
                              current === item &&
                                'bg-[var(--color-surface-2)] ring-1 ring-inset ring-[var(--color-border)]',
                            )}
                          >
                            <span className="shrink-0 [&>svg]:size-4 text-[var(--color-text-muted)]">
                              {item.icon}
                            </span>
                            <span className="truncate">{item.name}</span>
                            {current === item && <CornerDownLeft size={14} className="ml-auto shrink-0" />}
                          </button>
                        ))}
                      </div>
                    ),
                )}
                {!items.length && (
                  <p className="p-4 text-sm break-words">{tr.noResults.replace('{query}', search)}</p>
                )}
              </ScrollArea>
              <div className="flex min-w-0 flex-1 flex-col gap-3 bg-[var(--color-bg)] border-l max-sm:border-t border-[var(--color-border)] p-5 max-sm:p-3">
                {current ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        className="flex items-center gap-1.5 py-1.5"
                        aria-pressed={favorites.includes(current.id)}
                        onClick={() => {
                          toggle(current.id);
                          if (collection === 'favorites') setActive(0);
                        }}
                      >
                        <Star size={15} fill={favorites.includes(current.id) ? 'currentColor' : 'none'} />
                        {vi ? 'Yêu thích' : 'Favorite'}
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-1 cursor-grab touch-none select-none py-1.5"
                        {...handlers(current)}
                        onClick={(event) => {
                          if (event.detail === 0) insert(current);
                        }}
                      >
                        <GripVertical size={15} />
                        {vi ? 'Kéo vào trang' : 'Drag to canvas'}
                      </button>
                    </div>
                    {invalid && (
                      <div role="alert" className="text-xs">
                        {vi ? 'Không thể chèn vào vị trí này.' : 'Cannot insert at this position.'}
                      </div>
                    )}
                    <InsertPreview key={current.id} item={current} vi={vi} />
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold truncate">{current.name}</h3>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)] line-clamp-3">
                          {current.description}
                        </p>
                      </div>
                      <button
                        onClick={() => insert(current)}
                        className="flex shrink-0 items-center gap-1 rounded-md px-3 py-2 text-xs font-medium bg-[var(--color-text)] text-[var(--color-bg)]"
                      >
                        <Plus size={14} />
                        {vi ? 'Chèn' : 'Insert'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="m-auto text-center text-sm text-[var(--color-text-muted)]">
                    {tr.tryDifferentKeyword}
                    <button
                      className="block underline mt-3 mx-auto"
                      onClick={() => {
                        setTab('all');
                        setCollection('all');
                        setCategory('all');
                        setSearch('');
                        setActive(0);
                        input.current?.focus();
                      }}
                    >
                      {vi ? 'Xóa bộ lọc' : 'Clear filters'}
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)] py-2 px-4 border-t border-[var(--color-border)] max-sm:hidden">
              <ArrowUp size={12} />
              <ArrowDown size={12} /> {vi ? 'Chọn' : 'Select'}
              <CornerDownLeft size={12} className="ml-3" /> {vi ? 'Chèn' : 'Insert'}
              <kbd className="ml-auto">Esc</kbd> {vi ? 'Đóng' : 'Close'}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Each preview owns its IDs. Template anchor names must not shadow those on the edited page.
function withoutAnchors(section: LayoutSection): LayoutSection {
  return { ...section, name: '', children: section.children?.map(withoutAnchors) };
}

function InsertPreview({ item, vi }: { item: InsertItem; vi: boolean }) {
  const [section] = useState(() => withoutAnchors(item.build()));
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = frame.current!;
    const block = content.current!;
    const fit = () => {
      const factor = Math.min(
        1,
        area.clientWidth / block.offsetWidth,
        area.clientHeight / block.offsetHeight,
      );
      block.style.transform = 'scale(' + factor + ')';
    };
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    observer.observe(block);
    fit();
    return () => observer.disconnect();
  }, []);

  const grid = section.type === 'columns' || section.type === 'rows' ? gridLayout(section) : null;
  return (
    <div
      ref={frame}
      className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div
        ref={content}
        inert
        className="page-renderer pointer-events-none shrink-0 p-4"
        style={{ width: item.group === 'templates' || item.group === 'sections' ? 960 : 400 }}
      >
        {item.group === 'layout' && componentRegistry.getEntry(section.type)?.isContainer ? (
          <div
            style={
              grid
                ? {
                    display: 'grid',
                    gap: grid.gap,
                    [section.type === 'columns' ? 'gridTemplateColumns' : 'gridTemplateRows']: grid.template,
                  }
                : section.type === 'grid'
                  ? { display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 16 }
                  : section.type === 'flex'
                    ? flexLayout(section)
                    : undefined
            }
          >
            {(section.type === 'grid' ? [{ id: 'a' }, { id: 'b' }, { id: 'c' }] : section.children)?.map(
              (slot) => (
                <div
                  key={slot.id}
                  className="flex flex-1 items-center justify-center rounded border border-dashed border-[var(--color-text-faint)] bg-[var(--color-surface-2)] h-24"
                >
                  <Plus size={18} className="text-[var(--color-text-muted)]" />
                </div>
              ),
            )}
          </div>
        ) : (item.category === 'media' && section.type !== 'icon' && !section.props.url) ||
          ['code', 'avatar'].includes(section.type) ? (
          <div className="flex flex-col items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <span className="[&>svg]:size-9">{item.icon ?? <ImageIcon size={42} />}</span>
            {vi ? 'Thêm nội dung sau khi chèn' : 'Add content after inserting'}
          </div>
        ) : item.group === 'sections' ? (
          <PageRenderer detached layout={{ sections: [section] }} />
        ) : (
          <RuntimeSection section={section} />
        )}
      </div>
    </div>
  );
}
