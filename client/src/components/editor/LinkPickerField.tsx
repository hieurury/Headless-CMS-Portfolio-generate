import { useState } from 'react';
import { useEditorContext } from '../../core/context/EditorContext';
import type { LayoutSection, Page } from '../../core/types/layout.types';
import { mediaService } from '../../features/media/media.service';
import { getEditablePage, pageService } from '../../features/pages/page.service';
import { useUIStore } from '../../store/uiStore';
import { Combobox, Input, Select } from '../ui';

export interface LinkPickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  portfolioId?: string;
  pages?: Page[];
}

const types = {
  url: ['External URL', 'URL bên ngoài'],
  page: ['Page', 'Trang'],
  section: ['Section', 'Khối trong trang'],
  email: ['Email', 'Email'],
  phone: ['Phone', 'Điện thoại'],
  file: ['File', 'Tệp'],
};

type Kind = keyof typeof types;
type Option = { value: string; label: string };

function detectKind(value: string): Kind {
  if (value.startsWith('#') && value !== '#') return 'section';
  if (value.startsWith('/') && !value.startsWith('//')) return 'page';
  if (/^mailto:/i.test(value)) return 'email';
  if (/^tel:/i.test(value)) return 'phone';
  if (/\.(pdf|docx?|xlsx?|zip|png|jpg|jpeg|gif|webp|mp4|mp3)(?:[?#]|$)/i.test(value)) return 'file';
  return 'url';
}

function sectionOptions(sections: LayoutSection[]): Option[] {
  const result = new Map<string, string>();
  function visit(nodes: LayoutSection[]) {
    for (const node of nodes) {
      if (!node) continue;
      if (!node.type.startsWith('_')) {
        const anchor = node.name || node.id;
        result.set('#' + anchor, node.type + ' · #' + anchor);
      }
      if (node.children) visit(node.children);
    }
  }
  visit(sections);
  return Array.from(result, ([value, label]) => ({ value, label }));
}

function pageOptions(pages: Page[], vi: boolean): Option[] {
  return pages.map((page) => {
    // Published links must use the live slug even while a rename is being drafted.
    const { title, slug } = page.isPublished ? page : getEditablePage(page);
    const value = slug.startsWith('/') ? slug : '/' + slug;
    const status = page.isPublished ? '' : vi ? ' (bản nháp)' : ' (draft)';
    return { value, label: title + ' · ' + value + status };
  });
}

// Start requests on focus, not once per link when a menu with many items mounts.
function RemoteOptions({
  kind,
  portfolioId,
  pages,
  value,
  onChange,
}: LinkPickerFieldProps & { kind: 'page' | 'file' }) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [options, setOptions] = useState<Option[]>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const cached =
    kind === 'page' && portfolioId ? pages?.filter((p) => p.portfolio === portfolioId) : undefined;
  const label =
    kind === 'page' ? (vi ? 'Chọn trang' : 'Choose page') : vi ? 'Chọn từ thư viện' : 'Choose from library';

  async function load() {
    if (cached?.length || options || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      if (kind === 'page' && portfolioId) {
        setOptions(pageOptions(await pageService.getAll(portfolioId), vi));
      } else if (kind === 'file') {
        const files = await mediaService.getMedia();
        setOptions(files.map((file) => ({ value: file.url, label: file.filename })));
      }
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div onFocusCapture={() => void load()}>
      <Combobox
        label={label}
        value={value}
        placeholder={label}
        options={cached?.length ? pageOptions(cached, vi) : (options ?? [])}
        onValueChange={onChange}
        disabled={kind === 'page' && !portfolioId}
        maxResults={100}
      />
      {loading && (
        <p role="status" className="text-xs">
          {vi ? 'Đang tải…' : 'Loading…'}
        </p>
      )}
      {failed && (
        <button type="button" className="text-xs underline" onClick={() => void load()}>
          {vi ? 'Không tải được danh sách. Thử lại' : 'Could not load options. Retry'}
        </button>
      )}
    </div>
  );
}

export function LinkPickerField(props: LinkPickerFieldProps) {
  const vi = useUIStore((state) => state.language === 'vi');
  const { sections } = useEditorContext();
  const value = typeof props.value === 'string' ? props.value : '';
  // Keep the saved href intact while browsing destination types.
  const [selection, setSelection] = useState(() => ({ value, kind: detectKind(value), pending: false }));
  const detected = detectKind(value);
  const kind = selection.value === value ? selection.kind : detected;
  const label = types[kind][vi ? 1 : 0];
  const prefix = kind === 'phone' ? 'tel:' : kind === 'email' ? 'mailto:' : '';
  const textKind = (type: Kind) => type === 'url' || type === 'file';
  const matches = !selection.pending || kind === detected || (textKind(kind) && textKind(detected));
  const target = matches && value !== '#' ? value : '';
  const placeholder = kind === 'phone' ? '+84…' : kind === 'email' ? 'name@example.com' : 'https://…';
  const commit = (next: string) => {
    setSelection({ value: next, kind, pending: false });
    props.onChange(next);
  };

  return (
    <div className="space-y-1.5">
      <Select
        label={vi ? 'Loại liên kết' : 'Link type'}
        options={Object.entries(types).map(([key, names]) => ({ value: key, label: names[vi ? 1 : 0] }))}
        value={kind}
        onValueChange={(key) => setSelection({ value, kind: key as Kind, pending: true })}
      />
      {kind === 'section' ? (
        <Combobox
          label={label}
          value={target}
          placeholder={vi ? 'Chọn khối' : 'Choose section'}
          options={sectionOptions(sections)}
          onValueChange={commit}
        />
      ) : (
        kind !== 'page' && (
          <Input
            aria-label={label}
            type={kind === 'phone' ? 'tel' : kind === 'email' ? 'email' : 'url'}
            value={target.slice(prefix.length)}
            placeholder={placeholder}
            onChange={(event) => {
              const text = event.target.value;
              commit(text && !text.toLowerCase().startsWith(prefix) ? prefix + text : text);
            }}
          />
        )
      )}
      {(kind === 'page' || kind === 'file') && (
        <RemoteOptions
          key={kind + props.portfolioId}
          kind={kind}
          portfolioId={props.portfolioId}
          pages={props.pages}
          value={target}
          onChange={commit}
        />
      )}
      {value && value !== '#' && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {!matches && (
            <span className="truncate" title={value}>
              {vi ? 'Hiện tại' : 'Current'} · {value}
            </span>
          )}
          <button type="button" className="ml-auto shrink-0 underline" onClick={() => commit('')}>
            {vi ? 'Xóa liên kết' : 'Clear link'}
          </button>
        </div>
      )}
    </div>
  );
}

export default LinkPickerField;
