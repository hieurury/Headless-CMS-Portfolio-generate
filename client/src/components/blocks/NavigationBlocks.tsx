import { Fragment, useId, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown, GalleryHorizontal, ListTree, Menu, PanelTop, X } from 'lucide-react';
import {
  DropdownMenu,
  Tabs,
  Breadcrumb as BreadcrumbNav,
  BreadcrumbList,
  BreadcrumbLink,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../ui';
import { useUIStore } from '../../store/uiStore';
import { useBlockLink } from './useBlockLink';

interface NavigationProps {
  label?: string;
  links?: { label: string; href: string; external?: boolean }[];
  tabs?: { label: string; content: string }[];
  direction?: 'row' | 'column';
  padding?: string;
  textColor?: string;
  backgroundColor?: string;
  isEditing?: boolean;
}

function appearance({ textColor, backgroundColor, padding }: NavigationProps): CSSProperties {
  return { color: textColor, backgroundColor, padding };
}

function useLinks({ links, isEditing }: NavigationProps) {
  const resolve = useBlockLink();
  if (!Array.isArray(links)) return [];
  return links.flatMap((item) => {
    if (typeof item?.label !== 'string' || !item.label.trim()) return [];
    const attrs = resolve(isEditing ? '' : item.href, item.external);
    return [{ label: item.label, attrs }];
  });
}

const linkStyle =
  'inline-flex items-center min-h-10 px-2 hover:underline underline-offset-4 focus-visible:outline-2';
const trigger =
  'inline-flex items-center gap-2 min-h-10 px-2 rounded-md hover:bg-current/5 focus-visible:outline-2';

function NavigationMenu(props: NavigationProps) {
  const links = useLinks(props);
  return (
    <nav style={appearance(props)} aria-label={props.label}>
      <ul className="flex flex-wrap gap-x-2" style={{ flexDirection: props.direction }}>
        {links.map(({ label, attrs }, index) => (
          <li key={index}>
            <a {...attrs} className={linkStyle}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function DropdownBlock(props: NavigationProps) {
  const links = useLinks(props);
  const [open, setOpen] = useState(false);
  return (
    <nav style={appearance(props)} aria-label={props.label}>
      <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenu.Trigger disabled={props.isEditing} className={trigger}>
          {props.label}
          <ChevronDown size={16} aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            data-editor-chrome
            sideOffset={4}
            align="start"
            collisionPadding={8}
            style={{ color: props.textColor, backgroundColor: props.backgroundColor }}
            className="z-[300] max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-40 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-1 text-[var(--color-text)] shadow-lg"
          >
            {links.map(({ label, attrs }, index) => (
              <DropdownMenu.Item key={index} asChild disabled={!attrs.href}>
                <a
                  {...attrs}
                  className="flex min-h-10 items-center rounded-md px-3 outline-none data-[highlighted]:bg-[var(--color-surface-2)] data-[disabled]:opacity-50"
                  onClick={(event) => {
                    attrs.onClick(event);
                    setOpen(false);
                  }}
                >
                  {label}
                </a>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </nav>
  );
}

function MobileMenu(props: NavigationProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const links = useLinks(props);
  const [open, setOpen] = useState(false);
  const Icon = open ? X : Menu;
  return (
    <nav
      aria-label={props.label}
      style={appearance(props)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        type="button"
        disabled={props.isEditing}
        ref={button}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={trigger}
      >
        <Icon size={18} aria-hidden />
        {props.label}
      </button>
      <ul hidden={!open} id={id}>
        {links.map(({ label, attrs }, index) => (
          <li key={index}>
            <a
              {...attrs}
              className={linkStyle + ' w-full'}
              onClick={(event) => {
                setOpen(false);
                attrs.onClick(event);
              }}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Breadcrumb(props: NavigationProps) {
  const links = useLinks(props);
  const vi = useUIStore((state) => state.language === 'vi');
  return (
    <BreadcrumbNav aria-label={vi ? 'Đường dẫn' : 'Breadcrumb'} style={appearance(props)}>
      <BreadcrumbList className="gap-0 text-inherit sm:gap-0">
        {links.map(({ label, attrs }, index) => (
          <Fragment key={index}>
            <BreadcrumbItem>
              <BreadcrumbLink {...attrs} className={linkStyle + ' hover:text-inherit'}>
                {label}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="opacity-60" />
          </Fragment>
        ))}
        <BreadcrumbItem>
          <BreadcrumbPage className="px-2 font-medium text-inherit" data-cms-field="label">
            {props.label}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </BreadcrumbNav>
  );
}

function TextTabs(props: NavigationProps) {
  if (!Array.isArray(props.tabs)) return null;
  const tabs = props.tabs.filter((tab) => typeof tab?.label === 'string' && tab.label.trim());
  return (
    <Tabs.Root key={tabs.length} defaultValue="0" style={appearance(props)}>
      <Tabs.List aria-label={props.label} className="flex flex-wrap gap-2 border-b border-current/15">
        {tabs.map(({ label }, index) => (
          <Tabs.Trigger
            disabled={props.isEditing}
            key={index}
            value={String(index)}
            className="border-b-2 border-transparent px-3 py-2 opacity-70 hover:opacity-100 focus-visible:outline-2 data-[state=active]:border-current data-[state=active]:opacity-100"
          >
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map(({ content }, index) => (
        <Tabs.Content key={index} value={String(index)} className="whitespace-pre-wrap py-3">
          {typeof content === 'string' && content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

export const navigationViews = {
  'navigation-menu': { component: NavigationMenu, Icon: PanelTop },
  'dropdown-menu': { component: DropdownBlock, Icon: ChevronDown },
  'mobile-menu': { component: MobileMenu, Icon: Menu },
  breadcrumb: { component: Breadcrumb, Icon: ListTree },
  tabs: { component: TextTabs, Icon: GalleryHorizontal },
};
