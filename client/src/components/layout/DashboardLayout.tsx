import { Fragment, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import {
  Button,
  Dialog,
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

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full min-w-0 max-w-[1120px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10 [&_[role=alert]]:text-[var(--color-error)]">
      {children}
    </main>
  );
}

export function DashboardLayout({
  breadcrumbs,
  sidebar,
  children,
}: {
  breadcrumbs: Crumb[];
  sidebar?: SidebarConfig;
  children: ReactNode;
}) {
  const vi = useUIStore((s) => s.language === 'vi');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-[var(--color-bg)] text-sm text-[var(--color-text)]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[var(--color-border-hover)] bg-[var(--color-surface)] px-3 md:px-6">
          {sidebar && (
            <Button
              aria-label={vi ? 'Mở điều hướng' : 'Open navigation'}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              variant="ghost"
              size="icon"
              className="md:hidden"
            >
              <Menu size={19} />
            </Button>
          )}
          <PageBreadcrumb items={breadcrumbs} />
        </header>
        <div
          className={
            sidebar
              ? 'mx-auto grid max-w-[1600px] md:grid-cols-[238px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]'
              : undefined
          }
        >
          {sidebar && (
            <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] border-r border-[var(--color-border)] bg-[var(--color-surface)] pt-5 md:block">
              <ScrollArea className="h-full">
                <Sidebar config={sidebar} />
              </ScrollArea>
            </aside>
          )}
          <PageContainer>{children}</PageContainer>
        </div>
        {sidebar && open && (
          <Dialog title={sidebar.label} onClose={close}>
            <div className="flex items-center justify-between px-4 py-2">
              <strong>{sidebar.label}</strong>
              <Button variant="ghost" size="icon" aria-label={vi ? 'Đóng' : 'Close'} onClick={close}>
                <X size={18} />
              </Button>
            </div>
            <ScrollArea className="h-[65dvh]">
              <Sidebar config={sidebar} onNavigate={close} />
            </ScrollArea>
          </Dialog>
        )}
      </div>
    </TooltipProvider>
  );
}
