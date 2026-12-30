import { Copy, Ellipsis, ExternalLink, Globe, Lock, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, DropdownMenu } from '../../components/ui';
import type { Portfolio } from '../../core/types/layout.types';
import { useUIStore } from '../../store/uiStore';
import { useAlertStore } from '../../store/alertStore';
import { t } from '../../i18n';
import { ProjectThumbnail } from './ProjectThumbnail';
import { projectSummary } from './projectSummary';

const item =
  'flex min-h-10 cursor-pointer items-center gap-2 rounded px-3 text-sm outline-none data-[highlighted]:bg-[var(--color-surface-2)]';

export function ProjectCard({
  project,
  username,
  remove,
}: {
  project: Portfolio;
  username: string;
  remove: (id: string) => Promise<void>;
}) {
  const language = useUIStore((s) => s.language);
  const vi = language === 'vi';
  const labels = t(language).dashboard;
  const { showConfirm, showAlert } = useAlertStore();
  const { homeId, updatedAt } = projectSummary(project);
  const url = '/' + username + '/' + project.slug;
  const manage = '/' + username + '/dashboard/portfolios/' + project._id;
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + url);
      showAlert(vi ? 'Đã sao chép liên kết' : 'Link copied', 'success');
    } catch {
      showAlert(vi ? 'Không sao chép được liên kết.' : 'Could not copy link.', 'error');
    }
  }
  async function confirmDelete() {
    if (!(await showConfirm(labels.deletePortfolioConfirm.replace('{name}', project.title)))) return;
    try {
      await remove(project._id);
    } catch {
      showAlert(vi ? 'Không thể xóa dự án.' : 'Could not delete project.', 'error');
    }
  }
  return (
    <article className="relative min-w-0 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors hover:border-[var(--color-border-hover)] focus-within:ring-2">
      <ProjectThumbnail key={JSON.stringify([homeId, updatedAt])} projectId={project._id} pageId={homeId} />
      <div className="flex items-start justify-between gap-2 p-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">
            <Link
              to={manage}
              className="after:absolute after:inset-0"
              aria-label={labels.manage + ' · ' + project.title}
            >
              {project.title}
            </Link>
          </h2>
          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            {project.isPublished ? (
              <span className="flex shrink-0 items-center gap-1">
                <Globe size={13} className="text-emerald-500" />
                {labels.public}
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-1">
                <Lock size={13} />
                {labels.private}
              </span>
            )}
            <span className="truncate">/{project.slug}</span>
          </div>
          {updatedAt !== undefined && (
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              {vi ? 'Cập nhật ' : 'Updated '}
              <time dateTime={new Date(updatedAt).toISOString()}>
                {new Date(updatedAt).toLocaleString(vi ? 'vi-VN' : 'en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </time>
            </p>
          )}
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="ghost"
              className="relative size-9 shrink-0"
              aria-label={(vi ? 'Tùy chọn' : 'Options') + ' · ' + project.title}
            >
              <Ellipsis size={18} />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              data-editor-chrome
              className="ui-floating min-w-48 text-[var(--color-text)]"
              align="end"
              sideOffset={4}
            >
              <DropdownMenu.Item asChild>
                <Link to={manage} className={item}>
                  {labels.manage}
                </Link>
              </DropdownMenu.Item>
              {project.isPublished && (
                <>
                  <DropdownMenu.Item asChild>
                    <Link className={item} target="_blank" rel="noopener noreferrer" to={url}>
                      <ExternalLink size={15} />
                      {vi ? 'Mở website' : 'View website'}
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item className={item} onSelect={copy}>
                    <Copy size={15} />
                    {vi ? 'Sao chép liên kết' : 'Copy link'}
                  </DropdownMenu.Item>
                </>
              )}
              <DropdownMenu.Separator className="my-1 h-px bg-[var(--color-border)]" />
              <DropdownMenu.Item className={item + ' text-[var(--color-error)]'} onSelect={confirmDelete}>
                <Trash2 size={15} />
                {labels.delete}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </article>
  );
}
