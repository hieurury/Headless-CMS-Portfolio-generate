import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '../ui';
import { ErrorState } from '../shared/Feedback';
import { useUIStore } from '../../store/uiStore';

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  active: boolean;
  keywords?: string;
}
export interface SidebarConfig {
  label: string;
  searchLabel: string;
  links?: NavItem[];
  sections: (NavItem & { items?: NavItem[]; error?: string })[];
}

export function Sidebar({ config }: { config: SidebarConfig }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const matches = (item: NavItem) =>
    (item.label + ' ' + (item.keywords ?? '')).toLowerCase().includes(search);
  const links = config.links?.filter(matches);
  const sections = config.sections.map((section) => ({
    ...section,
    count: section.items?.length,
    items: section.items?.filter(matches),
  }));
  function link({ label, to, icon, active }: NavItem, count?: number) {
    return (
      <Link
        key={to}
        to={to}
        aria-current={active ? 'page' : undefined}
        className={
          'flex min-h-10 items-center gap-2.5 rounded-md px-3 text-[13px] hover:bg-[var(--color-surface-2)] ' +
          (active ? 'bg-[var(--color-surface-3)] font-semibold' : 'text-[var(--color-text-muted)]')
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
  return (
    <nav aria-label={config.label} className="space-y-3 px-3 pb-6">
      <h2 className="px-3 text-xs font-semibold text-[var(--color-text-muted)]">{config.label}</h2>
      <div className="relative mx-1">
        <Search aria-hidden size={15} className="absolute left-3 top-3 text-[var(--color-text-muted)]" />
        <Input
          aria-label={config.searchLabel}
          placeholder={vi ? 'Tìm kiếm…' : 'Search…'}
          className="h-10 pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {links && <div className="space-y-0.5">{links.map((l) => link(l))}</div>}
      {sections.map((section) => (
        <section key={section.to}>
          {link(section, section.count)}
          <div className="ml-3 mt-1 space-y-0.5 border-l border-[var(--color-border-hover)] pl-1.5">
            {section.error && <ErrorState message={section.error} />}
            {section.items?.map((item) => link(item))}
          </div>
        </section>
      ))}
      {search && !links?.length && sections.every((s) => s.items?.length === 0) && (
        <p role="status" className="px-3 text-xs text-[var(--color-text-muted)]">
          {vi ? 'Không tìm thấy kết quả.' : 'No matches.'}
        </p>
      )}
    </nav>
  );
}
