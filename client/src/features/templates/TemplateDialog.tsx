import { useEffect, useRef, useState } from 'react';
import { FrameContext } from '../../core/renderer/responsive';
import { FileText, Layers, Library, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { LayoutSection, PageLayout, PageMeta } from '../../core/types/layout.types';
import { PageRenderer } from '../../core/renderer/PageRenderer';
import { PageSurface } from '../../core/renderer/PageSurface';
import { Button, Dialog, IconButton, Input, ScrollArea } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { formError } from '../collections/collection.service';
import { TemplateNameForm } from './TemplateNameForm';
import { selectedLayout } from './selection';
import {
  deleteTemplate,
  listTemplates,
  readTemplate,
  renameTemplate,
  saveTemplate,
  type SavedTemplate,
  type TemplateKind,
  type TemplateSummary,
} from './service';

type Props = {
  projectId: string;
  layout: PageLayout;
  selected: LayoutSection[];
  meta?: PageMeta;
  saveBlocked?: string;
  onInsert: (layout: PageLayout) => void;
  onClose: () => void;
};
const primary =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-3 bg-[var(--color-text)] text-[var(--color-bg)] font-medium disabled:opacity-50';
const minor = 'min-h-10 px-3 rounded-md hover:bg-[var(--color-surface-2)]';
type Mode = 'save' | 'browse' | 'rename' | 'remove';

function TemplatePreview({ item }: { item: SavedTemplate }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} inert className="overflow-hidden" style={{ container: 'cms-page / inline-size' }}>
      {width !== undefined && (
        <FrameContext.Provider value={width}>
          <PageSurface meta={item.meta} projectTheme={item.theme}>
            <PageRenderer layout={item.layout} />
          </PageSurface>
        </FrameContext.Provider>
      )}
    </div>
  );
}

export function TemplateDialog({ projectId, layout, meta, selected, saveBlocked, onInsert, onClose }: Props) {
  const vi = useUIStore((state) => state.language === 'vi');
  const [mode, setMode] = useState<Mode>('browse');
  const [items, setItems] = useState<TemplateSummary[]>();
  const [current, setCurrent] = useState<SavedTemplate>();
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const title = vi ? 'Mẫu của tôi' : 'My templates';

  useEffect(() => {
    const controller = new AbortController();
    listTemplates(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setItems(rows);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(formError(e).message);
      });
    return () => controller.abort();
  }, [reload]);

  const visible = items?.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()));
  function open(next: Mode) {
    setMode(next);
    setError('');
    setNotice('');
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      const message = formError(e).message;
      setError(
        vi && message === 'Template name already exists'
          ? 'Bạn đã có mẫu tên này. Hãy chọn tên khác.'
          : message,
      );
    } finally {
      setBusy(false);
    }
  }

  async function save(value: string, kind: TemplateKind) {
    const item = await saveTemplate({
      projectId,
      kind,
      name: value,
      layout: kind === 'blocks' ? selectedLayout(selected) : layout,
      ...(kind === 'page' &&
        meta && { meta: { colors: meta.colors, fonts: meta.fonts, pageLayout: meta.pageLayout } }),
    });
    setItems((rows) => [item, ...(rows ?? [])]);
    setCurrent(undefined);
    setSearch('');
    open('browse');
    setNotice(vi ? 'Đã lưu mẫu “' + item.name + '”.' : 'Saved “' + item.name + '”.');
  }
  async function rename(item: SavedTemplate) {
    const next = await renameTemplate(item.id, name.trim());
    setItems((rows) => rows?.map((r) => (r.id === item.id ? next : r)));
    setCurrent({ ...item, ...next });
    setSearch('');
    open('browse');
  }
  async function remove(item: SavedTemplate) {
    await deleteTemplate(item.id);
    setItems((rows) => rows?.filter((row) => row.id !== item.id));
    setCurrent(undefined);
    open('browse');
    setNotice(vi ? 'Đã xóa mẫu.' : 'Template deleted.');
  }
  const saving = mode === 'save';
  const back = () => {
    open('browse');
    setCurrent(undefined);
  };
  return (
    <Dialog title={title} className="flex w-[39rem] flex-col" onClose={onClose} busy={busy}>
      <header className="flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-3">
        <Library size={17} aria-hidden />
        <h2 className="mr-auto text-sm font-semibold">
          {saving ? (vi ? 'Lưu thành mẫu' : 'Save as template') : title}
        </h2>
        {!saving && !current && items?.length ? (
          <Button className={primary} disabled={busy} onClick={() => open('save')}>
            <Plus size={15} />
            {vi ? 'Lưu mẫu mới' : 'Save new template'}
          </Button>
        ) : null}
        <IconButton disabled={busy} title={vi ? 'Đóng' : 'Close'} onClick={onClose}>
          <X size={16} />
        </IconButton>
      </header>
      <ScrollArea className="min-h-0" viewportClassName="max-h-[calc(92dvh-76px)]">
        <div className="grid min-w-0 gap-4 p-4">
          {notice && <p role="status">{notice}</p>}
          {error && !saving && (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {saving ? (
            <>
              <Button
                className="justify-self-start underline underline-offset-4"
                onClick={back}
                disabled={busy}
              >
                {vi ? 'Về thư viện' : 'Back to library'}
              </Button>
              {saveBlocked ? (
                <p role="status">{saveBlocked}</p>
              ) : (
                <TemplateNameForm
                  vi={vi}
                  busy={busy}
                  canSavePage={!!layout.sections.length}
                  selectionCount={selected.length}
                  error={error}
                  onSave={(label, kind) => void run(() => save(label, kind))}
                />
              )}
            </>
          ) : !items ? (
            error ? (
              <Button
                className={minor}
                onClick={() => {
                  setError('');
                  setReload((n) => n + 1);
                }}
              >
                {vi ? 'Thử lại' : 'Retry'}
              </Button>
            ) : (
              <p role="status">{vi ? 'Đang tải mẫu…' : 'Loading templates…'}</p>
            )
          ) : current ? (
            <>
              {mode === 'browse' && (
                <>
                  <div className="flex min-w-0 items-center gap-2">
                    <Button className="underline underline-offset-4" disabled={busy} onClick={back}>
                      {vi ? 'Thư viện' : 'Library'}
                    </Button>
                    <span aria-hidden>/</span>
                    <h3 className="mr-auto truncate font-medium">{current.name}</h3>
                    <IconButton
                      disabled={busy}
                      title={vi ? 'Đổi tên' : 'Rename'}
                      onClick={() => {
                        setName(current.name);
                        open('rename');
                      }}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton
                      disabled={busy}
                      title={vi ? 'Xóa mẫu' : 'Delete template'}
                      onClick={() => open('remove')}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                  <ScrollArea className="h-[min(37dvh,20rem)] border border-[var(--color-border)] rounded-md">
                    <TemplatePreview item={current} />
                  </ScrollArea>
                  <p className="leading-relaxed text-[var(--color-text-muted)]">
                    {current.kind === 'page'
                      ? vi
                        ? 'Dùng mẫu này khi tạo trang hoặc dự án mới. Chèn vào trang hiện tại chỉ thêm các khối và giữ giao diện hiện có.'
                        : 'Choose this template when creating a page or project. Inserting here adds blocks with the current page theme.'
                      : vi
                        ? 'Các khối sẽ được chèn độc lập vào cuối trang.'
                        : 'Blocks will be added to the end of this page as independent copies.'}
                    {current.disconnected > 0 &&
                      (vi
                        ? ' Cần kết nối lại dữ liệu trong mục Dữ liệu.'
                        : ' Reconnect dynamic content using Data.')}
                  </p>
                  <Button
                    className={primary + ' justify-self-end'}
                    disabled={busy}
                    onClick={() => onInsert(current.layout)}
                  >
                    <Plus size={16} />
                    {vi ? 'Chèn vào cuối trang' : 'Insert at end of page'}
                  </Button>
                </>
              )}
              {mode === 'rename' && (
                <form
                  className="grid gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) void run(() => rename(current));
                  }}
                >
                  <label className="grid gap-2">
                    {vi ? 'Tên mẫu' : 'Template name'}
                    <Input
                      value={name}
                      maxLength={80}
                      disabled={busy}
                      autoFocus
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <Button className={minor} disabled={busy} onClick={() => open('browse')}>
                      {vi ? 'Hủy' : 'Cancel'}
                    </Button>
                    <Button type="submit" className={primary} disabled={!name.trim() || busy}>
                      {vi ? 'Lưu tên' : 'Save name'}
                    </Button>
                  </div>
                </form>
              )}
              {mode === 'remove' && (
                <>
                  <p className="text-sm [overflow-wrap:anywhere]">
                    {vi
                      ? 'Xóa mẫu “' + current.name + '”? Các bản sao đã tạo vẫn được giữ nguyên.'
                      : 'Delete “' + current.name + '”? Existing copies will be kept.'}
                  </p>
                  <div className="flex justify-end gap-2">
                    <Button autoFocus className={minor} disabled={busy} onClick={() => open('browse')}>
                      {vi ? 'Hủy' : 'Cancel'}
                    </Button>
                    <Button
                      className="rounded-md bg-red-700 px-4 text-white"
                      disabled={busy}
                      onClick={() => void run(() => remove(current))}
                    >
                      {vi ? 'Xác nhận xóa' : 'Confirm delete'}
                    </Button>
                  </div>
                </>
              )}
            </>
          ) : !items.length ? (
            <div className="grid justify-items-start gap-3 py-3">
              <h3 className="text-sm font-semibold">{vi ? 'Chưa có mẫu nào' : 'No saved templates'}</h3>
              <p className="text-[var(--color-text-muted)]">
                {vi
                  ? 'Lưu trang hiện tại hoặc chọn nhiều khối để dùng lại trong dự án khác.'
                  : 'Save this page or select blocks to reuse in another project.'}
              </p>
              <Button className={primary} onClick={() => open('save')}>
                <Plus size={15} />
                {vi ? 'Lưu mẫu mới' : 'Save new template'}
              </Button>
            </div>
          ) : (
            <>
              <Input
                type="search"
                placeholder={vi ? 'Tìm theo tên mẫu' : 'Search by template name'}
                aria-label={vi ? 'Tìm mẫu' : 'Search templates'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <ul className="min-w-0 divide-y divide-[var(--color-border)]">
                {visible?.map((item) => {
                  const Icon = item.kind === 'page' ? FileText : Layers;
                  return (
                    <li key={item.id}>
                      <Button
                        disabled={busy}
                        className="flex min-h-14 w-full items-center gap-3 rounded-sm px-2 text-left hover:bg-[var(--color-surface-2)]"
                        onClick={() => void run(async () => setCurrent(await readTemplate(item.id)))}
                      >
                        <Icon size={17} aria-hidden className="shrink-0" />
                        <span className="grid min-w-0 flex-1 gap-1">
                          <strong className="truncate font-medium">{item.name}</strong>
                          <span className="text-[var(--color-text-muted)]">
                            {item.kind === 'page'
                              ? vi
                                ? 'Trang'
                                : 'Page'
                              : vi
                                ? 'Nhóm khối'
                                : 'Block group'}{' '}
                            · {item.blockCount} {vi ? 'khối' : 'blocks'}
                          </span>
                        </span>
                        <time className="text-[var(--color-text-muted)]" dateTime={item.createdAt}>
                          {new Date(item.createdAt).toLocaleDateString(vi ? 'vi-VN' : 'en-US')}
                        </time>
                      </Button>
                    </li>
                  );
                })}
              </ul>
              {!visible?.length && (
                <p role="status">{vi ? 'Không tìm thấy mẫu.' : 'No matching templates.'}</p>
              )}
              {busy && <p role="status">{vi ? 'Đang mở mẫu…' : 'Opening template…'}</p>}
            </>
          )}
        </div>
      </ScrollArea>
    </Dialog>
  );
}
