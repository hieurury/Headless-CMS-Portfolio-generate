import { useState, type ReactNode } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  Database,
  Files,
  FolderOpen,
  Globe,
  LayoutDashboard,
  Menu,
  Search,
  Table2,
  X,
} from 'lucide-react';
import { Button, Dialog, Input, ScrollArea, TooltipProvider } from '../../components/ui';
import { useLibrary, collectionUrl } from './useLibrary';

export const muted = 'text-[var(--color-text-muted)]';
export const action =
  'inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] px-3.5 text-[13px] font-medium hover:bg-[var(--color-surface-2)] disabled:opacity-50';
export const primary =
  action + ' bg-[var(--color-accent)] text-[var(--color-bg)] hover:!bg-[var(--color-accent-2)]';
export const rowStyle =
  'flex w-full min-w-0 items-center gap-3 border-b border-[var(--color-border)] px-3 py-4 text-left hover:bg-[var(--color-surface)]';
export const titleStyle = 'text-[26px] leading-tight font-semibold tracking-tight wrap-anywhere';
export const headerStyle = 'mb-6 flex flex-wrap items-center justify-between gap-4';
export const iconStyle =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-[var(--color-surface-2)]';

export function Workspace({
  library,
  children,
  current,
}: {
  library: ReturnType<typeof useLibrary>;
  children: ReactNode;
  current?: string;
}) {
  const { root, t, types, projects, projectError, typeError } = library;
  const { projectId, username } = useParams();
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const selected = params.get('collectionId') ?? params.get('type');
  const sources = pathname.startsWith(root + '/projects');
  const dashboard = '/' + username + '/dashboard';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const match = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  const heading = sources ? t('Nguồn dự án', 'Project sources') : 'Collections';
  const overview = sources ? root + '/projects' : root;
  function item(url: string, label: string, icon: ReactNode, active: boolean, count?: number) {
    return (
      <Link
        key={url}
        to={url}
        onClick={() => setOpen(false)}
        aria-current={active ? 'page' : undefined}
        className={
          'flex min-h-10 items-center gap-2.5 rounded-md px-3 text-[13px] hover:bg-[var(--color-surface-2)] ' +
          (active ? 'bg-[var(--color-surface-3)] font-semibold' : muted)
        }
      >
        {icon}
        <span className="min-w-0 flex-1 truncate" title={label}>
          {label}
        </span>
        {count !== undefined && <span className="text-xs tabular-nums">{count}</span>}
      </Link>
    );
  }
  const nav = (
    <nav aria-label={t('Quản lý dữ liệu', 'Manage data')} className="space-y-6 px-3 pb-6">
      <div className="relative mx-1">
        <Search aria-hidden size={15} className={'absolute left-3 top-3 ' + muted} />
        <Input
          aria-label={t('Tìm Collection hoặc dự án', 'Find a collection or project')}
          placeholder={t('Tìm kiếm…', 'Search…')}
          className="h-10 pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <section>
        {item(root, 'Collections', <Database size={16} />, !sources && !selected && !search, types?.length)}
        <div className="ml-3 mt-1 space-y-0.5 border-l border-[var(--color-border-hover)] pl-1.5">
          {typeError && <p role="alert">{typeError}</p>}
          {types
            ?.filter((type) => match(type.name))
            .map((type) =>
              item(
                collectionUrl(root, type),
                type.name,
                type.kind === 'blog' ? <Files size={15} /> : <Table2 size={15} />,
                !sources && selected === type.id,
              ),
            )}
        </div>
      </section>
      <section>
        {item(
          root + '/projects',
          t('Nguồn dự án', 'Project sources'),
          <FolderOpen size={16} />,
          sources && !projectId,
          projects?.length,
        )}
        <div className="ml-3 mt-1 space-y-0.5 border-l border-[var(--color-border-hover)] pl-1.5">
          {projectError && <p role="alert">{projectError}</p>}
          {projects
            ?.filter((p) => match(p.title + ' ' + p.slug))
            .map((p) => item(root + '/projects/' + p.id, p.title, <Globe size={15} />, p.id === projectId))}
        </div>
      </section>
      {query &&
        types &&
        projects &&
        !types.some((c) => match(c.name)) &&
        !projects.some((p) => match(p.title + ' ' + p.slug)) && (
          <p role="status" className={'px-3 text-xs ' + muted}>
            {t('Không tìm thấy kết quả.', 'No matches.')}
          </p>
        )}
    </nav>
  );
  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-[var(--color-bg)] text-sm text-[var(--color-text)]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[var(--color-border-hover)] bg-[var(--color-surface)] px-3 md:px-6">
          <Button
            aria-label={t('Mở điều hướng', 'Open navigation')}
            onClick={() => setOpen(true)}
            className={iconStyle + ' md:hidden'}
          >
            <Menu size={19} />
          </Button>
          <nav
            aria-label={t('Vị trí hiện tại', 'Breadcrumb')}
            className="flex min-w-0 items-center gap-2 text-[13px]"
          >
            <Link
              className={'flex shrink-0 items-center gap-2 hover:underline ' + muted}
              to={dashboard}
              aria-label={t('Bảng điều khiển', 'Dashboard')}
            >
              <LayoutDashboard size={16} />
              <span className="hidden sm:inline">{t('Bảng điều khiển', 'Dashboard')}</span>
            </Link>
            <ChevronRight size={14} className={'shrink-0 ' + muted} />
            <Link
              className="shrink-0 font-medium hover:underline"
              aria-current={!current ? 'page' : undefined}
              to={overview}
            >
              {heading}
            </Link>
            {current && (
              <>
                <ChevronRight size={14} className={'shrink-0 ' + muted} />
                <span aria-current="page" className="truncate font-semibold">
                  {current}
                </span>
              </>
            )}
          </nav>
        </header>
        <div className="mx-auto grid max-w-[1600px] md:grid-cols-[238px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] border-r border-[var(--color-border)] bg-[var(--color-surface)] pt-5 md:block">
            <ScrollArea className="h-full">{nav}</ScrollArea>
          </aside>
          <main className="mx-auto w-full min-w-0 max-w-[1120px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10 [&_[role=alert]]:text-[var(--color-error)]">
            {children}
          </main>
        </div>
        {open && (
          <Dialog title={t('Quản lý dữ liệu', 'Manage data')} onClose={() => setOpen(false)}>
            <div className="flex items-center justify-between px-4 py-2">
              <strong>{t('Quản lý dữ liệu', 'Manage data')}</strong>
              <Button className={iconStyle} aria-label={t('Đóng', 'Close')} onClick={() => setOpen(false)}>
                <X size={18} />
              </Button>
            </div>
            <ScrollArea className="h-[65dvh]">{nav}</ScrollArea>
          </Dialog>
        )}
      </div>
    </TooltipProvider>
  );
}
