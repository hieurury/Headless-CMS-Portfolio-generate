import { Dialog } from 'radix-ui';
import { Input, Select } from '../../../components/ui/fields';
import { ScrollArea } from '../../../components/ui/scroll';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, CornerDownLeft, ImageIcon, Plus, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { componentRegistry } from '../../../core/registry/ComponentRegistry';
import { templateLibrary, TEMPLATE_CATEGORIES } from '../../../core/registry/templateLibrary';
import { RuntimeSection } from '../../../core/renderer/PageRenderer';
import { gridLayout, flexLayout } from '../../../core/renderer/geometry';
import { buildSection } from '../../../features/editor/sections';
import type { LayoutSection } from '../../../core/types/layout.types';
import { panelSearch } from './panelSearch';

interface AddSectionPanelProps {
  onAdd: (type: string) => void;
  onAddTemplate: (tree: LayoutSection) => void;
  onClose: () => void;
  addingToContainer?: boolean;
}

type Group = 'blocks' | 'layout' | 'templates';
type Label = { name: string; description?: string };
type InsertItem = Label & {
  id: string;
  group: Group;
  category?: string;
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
  navigation: 'Điều hướng',
  hero: 'Mở đầu',
  layout: 'Bố cục',
  components: 'Thành phần',
};

export function AddSectionPanel({ onAdd, onAddTemplate, onClose, addingToContainer }: AddSectionPanelProps) {
  const [tab, setTab] = useState<Group | 'all'>('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const language = useUIStore((state) => state.language);
  const vi = language === 'vi';
  const tr = t(language).editor.addSectionPanel;
  const groupNames = { blocks: tr.blocks, layout: tr.layout, templates: tr.templates };
  const groups = Object.keys(groupNames) as Group[];
  const blockLabels: Record<string, Label> = tr.componentEntries;
  const matches = panelSearch(search);

  const results: InsertItem[] = [];
  for (const entry of componentRegistry.getAll()) {
    if (entry.isInternal) continue;
    const group = entry.isContainer ? 'layout' : 'blocks';
    const { name, description } = blockLabels[entry.type] ?? {
      name: entry.displayName,
      description: entry.description,
    };
    if (!matches(entry.type, name, description, entry.displayName, entry.description, groupNames[group]))
      continue;
    results.push({
      id: entry.type,
      name,
      description,
      group,
      icon: entry.icon,
      build: () => buildSection(entry.type),
    });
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

  const sections = groups
    .filter((group) => tab === 'all' || tab === group)
    .map((group) => ({
      group,
      items: results.filter(
        (item) => item.group === group && (category === 'all' || item.category === category),
      ),
    }));
  const items = sections.flatMap((section) => section.items);
  const current = items[active];
  const select = (index: number) => {
    setActive(index);
    list.current?.querySelectorAll('[role="option"]')[index]?.scrollIntoView({ block: 'nearest' });
  };
  const insert = (item: InsertItem) => {
    if (item.group === 'templates') onAddTemplate(item.build());
    else onAdd(item.id);
    onClose();
  };

  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [search, tab, category]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay data-editor-chrome className="fixed inset-0 z-[1000] bg-black/45" />
        <Dialog.Content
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
                  ({ group, items: grouped }) =>
                    grouped.length > 0 && (
                      <div key={group} role="group" aria-label={groupNames[group]}>
                        <div className="px-3 pt-3 pb-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                          {groupNames[group]}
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
        style={{ width: item.group === 'templates' ? 960 : 400 }}
      >
        {item.group === 'layout' ? (
          <div
            style={
              grid
                ? {
                    display: 'grid',
                    gap: grid.gap,
                    [section.type === 'columns' ? 'gridTemplateColumns' : 'gridTemplateRows']: grid.template,
                  }
                : section.type === 'flex'
                  ? flexLayout(section)
                  : undefined
            }
          >
            {section.children?.map((slot) => (
              <div
                key={slot.id}
                className="flex flex-1 items-center justify-center rounded border border-dashed border-[var(--color-text-faint)] bg-[var(--color-surface-2)] h-24"
              >
                <Plus size={18} className="text-[var(--color-text-muted)]" />
              </div>
            ))}
          </div>
        ) : section.type === 'image' && !section.props.url ? (
          <div className="flex flex-col items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <ImageIcon size={42} strokeWidth={1.25} />
            {vi ? 'Chọn ảnh sau khi chèn' : 'Choose an image after inserting'}
          </div>
        ) : (
          <RuntimeSection section={section} />
        )}
      </div>
    </div>
  );
}
