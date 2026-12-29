import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/authStore';
import { useUIStore } from '../../store/uiStore';
import { User as UserIcon, LogOut, ChevronDown } from 'lucide-react';
import { Button, DropdownMenu } from '../ui';

export function UserNavMenu() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const vi = useUIStore((s) => s.language === 'vi');
  if (!user) return null;
  const name = user.fullName || user.username;
  const item =
    'flex min-h-10 cursor-pointer items-center gap-2 rounded px-3 text-sm outline-none data-[highlighted]:bg-[var(--color-surface-2)]';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          aria-label={(vi ? 'Tài khoản' : 'Account') + ' · ' + name}
          className="min-h-9 gap-2 bg-[var(--color-surface-2)] px-1.5 py-1 sm:pr-3"
        >
          <span className="grid size-6 place-items-center overflow-hidden rounded-full bg-[var(--color-surface-3)] text-xs font-bold">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="size-full object-cover" />
            ) : (
              name.charAt(0).toUpperCase()
            )}
          </span>
          <span className="hidden max-w-32 truncate sm:block">{name}</span>
          <ChevronDown size={14} className="hidden sm:block" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          data-editor-chrome
          className="ui-floating w-60 text-[var(--color-text)]"
          sideOffset={8}
          align="end"
          collisionPadding={8}
        >
          <DropdownMenu.Label className="grid gap-1 p-3">
            <strong className="truncate text-sm">{name}</strong>
            <span className="truncate text-xs text-[var(--color-text-muted)]">{user.email}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
          <DropdownMenu.Item asChild>
            <Link className={item} to={'/' + user.username + '/profile'}>
              <UserIcon size={15} />
              {vi ? 'Trang cá nhân' : 'Profile'}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={item + ' text-[var(--color-error)]'}
            onSelect={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={15} />
            {vi ? 'Đăng xuất' : 'Sign out'}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
