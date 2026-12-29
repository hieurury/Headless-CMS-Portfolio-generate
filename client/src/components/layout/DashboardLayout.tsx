import { Dialog as Drawer } from 'radix-ui';
import { UserNavMenu } from '../common/UserNavMenu';
import { dashboardSection } from './dashboardNavigation';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Menu,
  X,
  Compass,
  PanelsTopLeft,
  Folder,
  PanelLeft,
  Sun,
  Moon,
  Database,
  Image,
} from 'lucide-react';
import {
  Button,
  Tooltip,
  ScrollArea,
  TooltipProvider,
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbItem,
  BreadcrumbSeparator,
} from '../ui';
import { useUIStore } from '../../store/uiStore';
import { Sidebar, type SidebarConfig } from './Sidebar';

type Crumb = { label: string; to?: string };
export function PageBreadcrumb({ items }: { items: Crumb[] }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { username } = useParams();
  const home = vi ? 'Bảng điều khiển' : 'Dashboard';
  return (
    <Breadcrumb aria-label={vi ? 'Vị trí hiện tại' : 'Breadcrumb'} className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-[13px]">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link
              to={'/' + username + '/dashboard'}
              aria-label={home}
              className="flex items-center gap-2 hover:underline"
            >
              <LayoutDashboard size={16} />
              <span className="hidden sm:inline">{home}</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {items.map(({ label, to }, i) => (
          <Fragment key={i}>
            <BreadcrumbSeparator className="shrink-0" />
            <BreadcrumbItem className="min-w-0">
              {to ? (
                <BreadcrumbLink asChild>
                  <Link to={to} title={label} className="truncate font-medium hover:underline">
                    {label}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage title={label} className="truncate font-semibold">
                  {label}
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PageContainer({ children, breadcrumbs }: { children: ReactNode; breadcrumbs: Crumb[] }) {
  return (
    <main
      id="dashboard-content"
      className="mx-auto w-full min-w-0 max-w-[1200px] px-5 pt-5 pb-12 sm:px-8 lg:px-12 [&_[role=alert]]:text-[var(--color-error)]"
    >
      <div className="mb-7 flex min-h-6 items-center lg:mb-9">
        <PageBreadcrumb items={breadcrumbs} />
      </div>
      {children}
    </main>
  );
}

function ProjectNavigation() {
  const vi = useUIStore((s) => s.language === 'vi');
  const { username, portfolioId } = useParams();
  const projects = usePortfolioStore((s) => s.portfolios);
  const fetchAll = usePortfolioStore((s) => s.fetchAll);
  const { pathname } = useLocation();
  useEffect(() => {
    // The overview fetches the directory itself. Direct project URLs also need its links.
    if (portfolioId && !usePortfolioStore.getState().portfolios.length) void fetchAll();
  }, [portfolioId, fetchAll]);
  return (
    <Sidebar
      config={{
        label: vi ? 'Dự án của bạn' : 'Your projects',
        searchLabel: vi ? 'Tìm dự án' : 'Find a project',
        sections: [],
        links: projects.map((p) => {
          const to = '/' + username + '/dashboard/portfolios/' + p._id;
          return {
            label: p.title,
            keywords: p.slug,
            icon: <Folder size={16} />,
            active: pathname.replace(/\/$/, '') === to,
            to,
          };
        }),
      }}
    />
  );
}

function MobileMenu({ title, children }: { title: string; children: (close: () => void) => ReactNode }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const dismiss = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener('change', dismiss);
    return () => desktop.removeEventListener('change', dismiss);
  }, [open]);

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={vi ? 'Mở điều hướng' : 'Open navigation'}
          className="-ml-2 md:hidden"
        >
          <Menu size={20} />
        </Button>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay data-editor-chrome className="fixed inset-0 z-[1000] bg-black/55" />
        <Drawer.Content
          data-editor-chrome
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-[1001] flex w-[min(85vw,300px)] flex-col bg-[var(--color-surface)] text-[var(--color-text)] shadow-xl"
        >
          <div className="flex h-14 shrink-0 items-center justify-between px-5">
            <Drawer.Title className="text-sm font-semibold">{title}</Drawer.Title>
            <Drawer.Close asChild>
              <Button variant="ghost" size="icon" aria-label={vi ? 'Đóng' : 'Close'}>
                <X size={18} />
              </Button>
            </Drawer.Close>
          </div>
          <ScrollArea className="min-h-0 flex-1">{children(() => setOpen(false))}</ScrollArea>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
type ContextPanel = (close?: () => void) => ReactNode;
export function DashboardLayout({
  breadcrumbs,
  sidebar,
  children,
  contextPanel,
}: {
  breadcrumbs: Crumb[];
  sidebar?: SidebarConfig;
  children: ReactNode;
  contextPanel?: ContextPanel;
}) {
  const { theme, language, toggleTheme, toggleLanguage, sidebarCollapsed, toggleSidebar } = useUIStore();
  const vi = language === 'vi';
  const { username } = useParams();
  const { pathname, key: locationKey } = useLocation();
  const root = '/' + username + '/dashboard';
  const current = dashboardSection(pathname);
  const community = vi ? 'Cộng đồng' : 'Community';
  const navTitle = vi ? 'Điều hướng' : 'Navigation';
  const collapseLabel = sidebarCollapsed
    ? vi
      ? 'Mở rộng thanh bên'
      : 'Expand sidebar'
    : vi
      ? 'Thu gọn thanh bên'
      : 'Collapse sidebar';
  const primary = [
    { id: 'projects', label: vi ? 'Dự án' : 'Projects', to: root, Icon: PanelsTopLeft },
    { id: 'collections', label: 'Collections', to: root + '/collections', Icon: Database },
    { id: 'media', label: 'Media', to: root + '/media', Icon: Image },
  ];
  function navigation(compact: boolean, mobile: boolean, close?: () => void) {
    return (
      <>
        <nav aria-label={vi ? 'Điều hướng chính' : 'Main navigation'} className="space-y-1 px-3 py-4">
          {primary.map(({ id, label, to, Icon }) => {
            const active = id === current;
            const link = (
              <Link
                key={id}
                to={to}
                aria-current={active ? (pathname === to ? 'page' : 'location') : undefined}
                aria-label={label}
                className={
                  'flex h-10 items-center gap-3 rounded-md text-[13px] transition-colors hover:bg-[var(--color-surface-2)] ' +
                  (compact ? 'justify-center ' : 'px-3 ') +
                  (active
                    ? 'bg-[var(--color-surface-3)] font-semibold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]')
                }
              >
                <Icon size={17} aria-hidden />
                {!compact && label}
              </Link>
            );
            return compact ? (
              <Tooltip key={id} label={label}>
                {link}
              </Tooltip>
            ) : (
              link
            );
          })}
        </nav>
        {!compact && (
          <>
            <div className="mx-5 mb-5 h-px bg-[var(--color-border-hover)]" />
            {sidebar ? (
              <Sidebar config={sidebar} />
            ) : contextPanel ? (
              contextPanel(close)
            ) : current === 'projects' ? (
              <ProjectNavigation />
            ) : null}
            {mobile && (
              <Link className="mx-3 flex min-h-11 items-center gap-3 px-3 text-sm" to="/explore">
                <Compass size={16} />
                {community}
              </Link>
            )}
          </>
        )}
      </>
    );
  }
  return (
    <TooltipProvider delayDuration={350}>
      <div className="min-h-dvh bg-[var(--color-bg)] text-sm text-[var(--color-text)]">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 md:px-5">
          {/* Keep the menu mounted if the router blocks navigation. */}
          <MobileMenu key={locationKey} title={navTitle}>
            {(close) => navigation(false, true, close)}
          </MobileMenu>
          <Link to="/" className="flex min-w-0 items-center gap-1 text-sm font-semibold md:-ml-2">
            <img
              src="/icons.svg"
              alt=""
              className={'size-10 shrink-0 ' + (theme === 'dark' ? 'invert' : '')}
            />
            <span className="truncate">CMS Portfolio</span>
          </Link>
          <Button
            className="ml-6 hidden text-[var(--color-text-muted)] md:inline-flex"
            variant="ghost"
            size="icon"
            title={collapseLabel}
            onClick={toggleSidebar}
            aria-controls="dashboard-sidebar"
            aria-expanded={!sidebarCollapsed}
          >
            <PanelLeft size={18} />
          </Button>
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Button variant="ghost" asChild className="hidden text-[var(--color-text-muted)] md:inline-flex">
              <Link to="/explore">
                <Compass size={16} />
                {community}
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={vi ? 'Chuyển sang Tiếng Anh' : 'Switch to Vietnamese'}
              onClick={toggleLanguage}
              className="text-xs font-semibold"
            >
              {language.toUpperCase()}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={
                theme === 'dark'
                  ? vi
                    ? 'Chế độ sáng'
                    : 'Switch to light mode'
                  : vi
                    ? 'Chế độ tối'
                    : 'Switch to dark mode'
              }
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </Button>
            <div className="mx-1 h-5 w-px bg-[var(--color-border-hover)] sm:mx-2" />
            <UserNavMenu />
          </div>
        </header>
        <div className="flex">
          <aside
            id="dashboard-sidebar"
            aria-label={navTitle}
            className={
              'sticky top-14 hidden h-[calc(100dvh-3.5rem)] shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] md:block ' +
              (sidebarCollapsed ? 'w-16' : 'w-[236px] lg:w-[260px]')
            }
          >
            <ScrollArea className="h-full">{navigation(sidebarCollapsed, false)}</ScrollArea>
          </aside>
          <PageContainer breadcrumbs={breadcrumbs}>{children}</PageContainer>
        </div>
      </div>
    </TooltipProvider>
  );
}
