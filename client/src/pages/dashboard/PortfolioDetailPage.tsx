import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { isAxiosError } from 'axios';
import { getEditablePage } from '../../features/pages/page.service';
import { PublishReview } from '../../features/publishing/PublishReview';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { formChanged } from '../../hooks/formChanges';
import { projectSlug, suggestedPageSlug } from '../../features/portfolios/projectSummary';
import { ErrorState, LoadingState } from '../../components/shared/Feedback';
import type { Page } from '../../core/types/layout.types';
import { usePageStore } from '../../features/pages/pageStore';
import { useUIStore } from '../../store/uiStore';
import { CATEGORY_LABELS } from '../../core/types/layout.types';
import { CategoryPicker } from '../../components/common/CategoryPicker';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, Dialog, Input, ScrollArea, TooltipProvider } from '../../components/ui';
import { TemplatePicker } from '../../features/templates/TemplatePicker';
import { createTemplatePage } from '../../features/templates/service';
import { formError } from '../../features/collections/collection.service';
import { t } from '../../i18n';
import {
  Plus,
  FileText,
  Eye,
  Trash2,
  Loader2,
  Code2,
  ChevronRight,
  Pencil,
  Globe,
  Lock,
  Check,
  Folder,
  Briefcase,
  Code,
  Palette,
  Laptop,
  Camera,
  Book,
  Video,
  Image as ImageIcon,
  Inbox,
  Layers,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../features/auth/authStore';
import { useAlertStore } from '../../store/alertStore';

const ICONS = [
  { name: 'FileText', component: FileText },
  { name: 'Folder', component: Folder },
  { name: 'Briefcase', component: Briefcase },
  { name: 'Code', component: Code },
  { name: 'Palette', component: Palette },
  { name: 'Laptop', component: Laptop },
  { name: 'Camera', component: Camera },
  { name: 'Book', component: Book },
  { name: 'Video', component: Video },
  { name: 'ImageIcon', component: ImageIcon },
];

export const PortfolioDetailPage: React.FC = () => {
  const { portfolioId } = useParams<{ portfolioId: string }>();
  const navigate = useNavigate();
  const { current, fetchOne } = usePortfolioStore();
  const portfolio = current?._id === portfolioId ? current : null;
  const { pages: storedPages, fetchAll, create, remove, update, publish, isLoading, error } = usePageStore();
  const pages = storedPages.filter((page) => page.portfolio === portfolioId);
  const { language } = useUIStore();
  const { user } = useAuthStore();
  const { showConfirm, showAlert } = useAlertStore();
  const draft = t(language).editor.draft;
  const [publishing, setPublishing] = useState<string | null>(null);
  const [review, setReview] = useState<{ projectId: string; page?: Page }>();
  const changeVisibility = async (page?: Page) => {
    if (!portfolioId || publishing) return;
    if (page?.isPublished && !(await showConfirm(draft.confirmUnpublish))) return;
    if (
      !page &&
      portfolio?.isPublished &&
      !(await showConfirm(
        language === 'vi'
          ? 'Chuyển dự án sang riêng tư? Khách sẽ không xem được các trang và nguồn của dự án.'
          : 'Make this project private? Visitors will lose access to its pages and sources.',
      ))
    )
      return;
    setPublishing(page?._id ?? portfolioId);
    try {
      if (!page)
        await usePortfolioStore.getState().update(portfolioId, { isPublished: !portfolio?.isPublished });
      else if (page.isPublished) await update(portfolioId, page._id, { isPublished: false });
      else await publish(portfolioId, page._id);
    } catch (error) {
      const message = isAxiosError(error) && error.response?.data?.message;
      showAlert(typeof message === 'string' ? message : draft.failed, 'error');
    } finally {
      setPublishing(null);
    }
  };
  const [showCreate, setShowCreate] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [form, setForm] = useState({ title: '', slug: '', icon: 'FileText' });
  const [creating, setCreating] = useState(false);

  // Edit Portfolio modal state
  const [editForm, setEditForm] = useState({
    title: '',
    slug: '',
    description: '',
    icon: 'Folder',
    categories: [] as string[],
  });
  const [editing, setEditing] = useState<typeof editForm>();
  const [showEditIconPicker, setShowEditIconPicker] = useState(false);
  const [updatingPortfolio, setUpdatingPortfolio] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const lang = t(language).dashboard;
  const [attempt, retry] = useState(0);
  const [loaded, setLoaded] = useState<{ id: string; attempt: number }>();
  useEffect(() => {
    if (!portfolioId) return;
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.all([fetchOne(portfolioId, signal), fetchAll(portfolioId, signal)]).then(() => {
      if (!signal.aborted) setLoaded({ id: portfolioId, attempt });
    });
    return () => controller.abort();
  }, [portfolioId, fetchOne, fetchAll, attempt]);

  const handleOpenEditPortfolio = () => {
    if (portfolio) {
      const snapshot = {
        title: portfolio.title || '',
        slug: portfolio.slug || '',
        description: portfolio.description || '',
        icon: portfolio.meta?.icon || 'Folder',
        categories: portfolio.categories?.length ? [...portfolio.categories] : [],
      };
      setEditing(snapshot);
      setEditForm(snapshot);
      setEditError(null);
      setShowEditIconPicker(false);
    }
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioId || !editForm.title.trim() || updatingPortfolio) return;
    setUpdatingPortfolio(true);
    setEditError(null);
    try {
      await usePortfolioStore.getState().update(portfolioId, {
        title: editForm.title.trim(),
        slug: editForm.slug.trim(),
        description: editForm.description.trim(),
        categories: editForm.categories,
        meta: {
          ...portfolio?.meta,
          icon: editForm.icon,
        },
      });
      setEditing(undefined);
    } catch (err) {
      setEditError(formError(err).message);
    } finally {
      setUpdatingPortfolio(false);
    }
  };

  const closeCreate = () => {
    setShowCreate(false);
    setForm({ title: '', slug: '', icon: 'FileText' });
    setShowIconPicker(false);
    setTemplateId('');
    setCreateError(null);
  };
  const guard = useUnsavedChanges({
    dirty: editing
      ? formChanged(editing, editForm)
      : showCreate && !!(form.title || form.slug || templateId || form.icon !== 'FileText'),
    busy: creating || updatingPortfolio,
    onClose: editing ? () => setEditing(undefined) : closeCreate,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioId || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const slug = form.slug || suggestedPageSlug(form.title);
      if (templateId) {
        const { pageId } = await createTemplatePage(templateId, {
          projectId: portfolioId,
          title: form.title,
          slug,
        });
        guard.afterSave(() =>
          navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/pages/${pageId}/edit`),
        );
      } else {
        await create(portfolioId, {
          title: form.title,
          slug,
          layout: { sections: [] },
          meta: { icon: form.icon },
        });
      }
      closeCreate();
    } catch (error) {
      setCreateError(formError(error).message);
    } finally {
      setCreating(false);
    }
  };

  const pending = !loaded || loaded.id !== portfolioId || loaded.attempt !== attempt;
  if (pending || !portfolio || error) {
    const vi = language === 'vi';
    return (
      <DashboardLayout
        breadcrumbs={[
          { label: vi ? 'Dự án' : 'Projects', to: '/' + user?.username + '/dashboard' },
          { label: vi ? 'Chi tiết dự án' : 'Project details' },
        ]}
      >
        {pending ? (
          <LoadingState label={vi ? 'Đang tải dự án…' : 'Loading project…'} />
        ) : (
          <div className="grid justify-items-center gap-4 py-10">
            <ErrorState
              message={
                vi
                  ? 'Không tải được dự án hoặc bạn chưa có quyền truy cập.'
                  : 'Could not load this project. Check your access.'
              }
            />
            <Button variant="outline" onClick={() => retry((n) => n + 1)}>
              {vi ? 'Thử lại' : 'Retry'}
            </Button>
          </div>
        )}
      </DashboardLayout>
    );
  }
  return (
    <div className="min-h-screen">
      {review && review.projectId === portfolioId && portfolio && (
        <PublishReview
          projectId={portfolioId}
          pageId={review.page?._id}
          onClose={() => setReview(undefined)}
          onConfirm={
            !review.page && portfolio.isPublished
              ? undefined
              : () => {
                  setReview(undefined);
                  void changeVisibility(review.page);
                }
          }
        />
      )}
      <DashboardLayout
        breadcrumbs={[
          { label: language === 'vi' ? 'Dự án' : 'Projects', to: '/' + user?.username + '/dashboard' },
          { label: portfolio?.title ?? '…' },
        ]}
      >
        <PageHeader
          title={portfolio?.title ?? '…'}
          description={
            <div>
              <p className="text-[var(--color-text-muted)] text-xs sm:text-sm font-mono">
                /{portfolio?.slug}
              </p>
              {(portfolio?.categories ?? []).length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {(portfolio?.categories ?? []).map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono font-medium border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-muted)]"
                    >
                      {CATEGORY_LABELS[cat]?.[language as 'vi' | 'en'] ?? cat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          }
        >
          {/* Edit Portfolio Info */}
          <Button
            id="edit-portfolio-btn"
            onClick={handleOpenEditPortfolio}
            className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-all border border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] shadow-sm"
            title={lang.editPortfolioModalTitle}
          >
            <Pencil size={13} />
            <span>{lang.editPortfolio}</span>
          </Button>

          {/* Publish toggle */}
          {portfolio && (
            <Button
              disabled={!!publishing}
              onClick={() => {
                if (portfolio.isPublished) void changeVisibility();
                else setReview({ projectId: portfolio._id });
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-all border ${
                portfolio.isPublished
                  ? 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 shadow-sm'
                  : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]'
              }`}
              title={
                portfolio.isPublished
                  ? language === 'vi'
                    ? 'Chuyển sang riêng tư'
                    : 'Make private'
                  : language === 'vi'
                    ? 'Công khai dự án'
                    : 'Make project public'
              }
            >
              {portfolio.isPublished ? <Globe size={14} className="text-emerald-500" /> : <Lock size={14} />}
              {portfolio.isPublished ? lang.public : lang.private}
            </Button>
          )}
          {portfolio?.isPublished && (
            <Button
              variant="outline"
              size="sm"
              disabled={!!publishing}
              onClick={() => setReview({ projectId: portfolio._id })}
            >
              {language === 'vi' ? 'Kiểm tra hiển thị' : 'Check visibility'}
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link to={`/${user?.username}/dashboard/collections/projects/${portfolioId}`}>
              {language === 'vi' ? 'Nguồn dữ liệu' : 'Data sources'}
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="submissions">
              <Inbox size={14} aria-hidden />
              {language === 'vi' ? 'Phản hồi' : 'Submissions'}
            </Link>
          </Button>
          <Button id="create-page-btn" variant="default" size="sm" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> {lang.newPage}
          </Button>
        </PageHeader>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-[var(--color-text)]">
            <FileText size={15} aria-hidden />
            {lang.pages}
            <span className="text-xs text-[var(--color-text-muted)]">{pages.length}</span>
          </h2>
          <Link
            to={`/${user?.username}/dashboard/collections`}
            className="flex items-center gap-2 rounded px-2 py-1.5 text-sm text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
          >
            <Layers size={15} aria-hidden />
            {language === 'vi' ? 'Quản lý Collections' : 'Manage collections'}
            <ChevronRight size={14} aria-hidden />
          </Link>
        </div>

        {isLoading && pages.length === 0 && (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={32} className="animate-spin text-[var(--color-text-muted)]" />
          </div>
        )}

        {!isLoading && pages.length === 0 && (
          <div className="relative border border-[var(--color-border)] bg-[var(--color-surface)]/60 rounded p-8 sm:p-12 overflow-hidden text-center grid-pattern mb-6 light-sweep">
            <div className="relative z-10">
              <div className="w-14 h-14 mx-auto mb-4 rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] flex items-center justify-center text-[var(--color-text)] shadow-sm">
                <FileText size={24} />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-text)] tracking-tight mb-1">
                {lang.noPages}
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto mb-6 leading-relaxed">
                {language === 'vi'
                  ? 'Tạo trang chủ với đường dẫn /, chọn mẫu hoặc bắt đầu với trang trống.'
                  : 'Create a home page at /, then choose a template or start with a blank page.'}
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] text-xs font-semibold hover:opacity-90 transition-all shadow-sm active:scale-[0.98]"
              >
                <Plus size={15} />
                {lang.createPage}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {pages.map((storedPage) => {
            const page = getEditablePage(storedPage);
            const IconComp = ICONS.find((ic) => ic.name === page.meta?.icon)?.component || FileText;
            return (
              <div
                key={page._id}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded p-4 sm:p-5 flex flex-wrap items-center gap-4 transition-colors group"
              >
                <div className="w-10 h-10 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] flex items-center justify-center shrink-0">
                  <IconComp size={18} className="text-[var(--color-text)]" />
                </div>

                <div className="min-w-0 flex-1 wrap-anywhere">
                  <h3 className="font-semibold text-sm text-[var(--color-text)] group-hover:opacity-80 transition-opacity">
                    {page.title}
                  </h3>
                  <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                    <code className="text-xs text-[var(--color-text-muted)] font-mono">{page.slug}</code>
                    <span className="text-[var(--color-text-faint)]">·</span>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {page.layout?.sections?.length ?? 0}{' '}
                      {(page.layout?.sections?.length ?? 0) !== 1 ? lang.sectionsPlural : lang.sections}
                    </span>
                    {page.draft && <span className="text-xs font-medium text-amber-500">{draft.draft}</span>}
                    {page.isPublished && page.slug !== storedPage.slug && (
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {draft.liveSlug} <code>{storedPage.slug}</code>
                      </span>
                    )}
                    {/* Published status badge */}
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                        page.isPublished
                          ? 'text-emerald-500 bg-emerald-500/10 border border-emerald-500/20'
                          : 'text-[var(--color-text-faint)] border border-[var(--color-border)] bg-[var(--color-surface-2)]'
                      }`}
                    >
                      {page.isPublished ? (
                        <Globe size={10} className="text-emerald-500" />
                      ) : (
                        <Lock size={10} />
                      )}
                      {page.isPublished ? lang.public : lang.private}
                    </span>
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                  {/* Publish/Unpublish toggle */}
                  <Button
                    onClick={() =>
                      page.isPublished
                        ? void changeVisibility(page)
                        : setReview({ projectId: portfolioId!, page })
                    }
                    disabled={!!publishing}
                    className={`p-2 rounded border border-[var(--color-border)] transition-colors ${
                      page.isPublished
                        ? 'text-emerald-500 hover:bg-emerald-500/10 border-emerald-500/30'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]'
                    }`}
                    title={page.isPublished ? draft.unpublish : draft.publish}
                  >
                    <Globe size={14} />
                  </Button>

                  {/* Edit */}
                  <Link
                    to={`/${user?.username}/dashboard/portfolios/${portfolioId}/pages/${page._id}/edit`}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                    title={language === 'vi' ? 'Mở trình chỉnh sửa' : 'Open editor'}
                  >
                    <Pencil size={14} />
                  </Link>

                  {/* JSON Inspector */}
                  <button
                    onClick={() => {
                      const json = JSON.stringify(page.layout, null, 2);
                      const w = window.open('', '_blank');
                      if (w) {
                        const pre = w.document.createElement('pre');
                        pre.style.whiteSpace = 'pre-wrap';
                        pre.textContent = json;
                        w.document.body.appendChild(pre);
                      }
                    }}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                    title={language === 'vi' ? 'Xem bố cục JSON' : 'Inspect JSON layout'}
                  >
                    <Code2 size={14} />
                  </button>

                  {/* Preview */}
                  <Link
                    to={`/preview/${portfolioId}/${encodeURIComponent(page._id)}`}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                    title={language === 'vi' ? 'Xem trước trang' : 'Preview page'}
                  >
                    <Eye size={14} />
                  </Link>

                  {/* Delete */}
                  <button
                    onClick={async () => {
                      if (
                        portfolioId &&
                        (await showConfirm(lang.deletePageConfirm.replace('{name}', page.title)))
                      )
                        remove(portfolioId, page._id);
                    }}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    title={language === 'vi' ? 'Xóa trang' : 'Delete page'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </DashboardLayout>

      {/* Create Modal */}
      {showCreate && (
        <Dialog
          title={lang.createPage}
          busy={creating}
          onClose={guard.requestClose}
          className="w-[min(28rem,calc(100vw-2rem))]"
        >
          <ScrollArea viewportClassName="max-h-[90dvh] p-5 sm:p-7" aria-label={lang.createPage}>
            <h2 className="text-lg font-bold text-[var(--color-text)] mb-5 tracking-tight flex items-center gap-2">
              <Plus size={18} />
              {lang.createPage}
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <TemplatePicker
                target="page"
                value={templateId}
                onChange={(id) => {
                  setTemplateId(id);
                  setShowIconPicker(false);
                }}
                disabled={creating}
              />
              <div className="flex gap-3">
                {!templateId && (
                  <div className="relative shrink-0">
                    <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                      {language === 'vi' ? 'Biểu tượng' : 'Icon'}
                    </label>
                    <Button
                      aria-label={language === 'vi' ? 'Chọn biểu tượng' : 'Choose icon'}
                      onClick={() => setShowIconPicker(!showIconPicker)}
                      className="h-10 w-12 flex items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)] hover:border-[var(--color-text)] transition-colors"
                    >
                      {(() => {
                        const C = ICONS.find((ic) => ic.name === form.icon)?.component || FileText;
                        return <C size={18} />;
                      })()}
                    </Button>
                    {showIconPicker && (
                      <div className="absolute top-[100%] mt-2 left-0 w-[220px] p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded shadow-xl grid grid-cols-5 gap-1 z-20">
                        <TooltipProvider>
                          {ICONS.map((ic) => (
                            <Button
                              key={ic.name}
                              onClick={() => {
                                setForm({ ...form, icon: ic.name });
                                setShowIconPicker(false);
                              }}
                              className={`p-2 rounded flex items-center justify-center transition-colors ${form.icon === ic.name ? 'bg-[var(--color-surface-2)] border border-[var(--color-border)]' : 'hover:bg-[var(--color-surface-2)]'}`}
                              title={ic.name}
                            >
                              <ic.component size={16} className="text-[var(--color-text)]" />
                            </Button>
                          ))}
                        </TooltipProvider>
                      </div>
                    )}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="page-title"
                    className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                  >
                    {language === 'vi' ? 'Tiêu đề trang' : 'Page Title'}
                  </label>
                  <Input
                    id="page-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        title: e.target.value,
                        slug:
                          form.slug === suggestedPageSlug(form.title)
                            ? suggestedPageSlug(e.target.value)
                            : form.slug,
                      })
                    }
                    placeholder={
                      language === 'vi' ? 'Trang chủ, Giới thiệu, Dự án…' : 'Home, About, Projects…'
                    }
                    required
                    className="h-10 px-3"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="page-slug"
                  className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                >
                  Slug
                </label>
                <Input
                  id="page-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder={language === 'vi' ? '/ hoặc /gioi-thieu' : '/ or /about'}
                  className="h-10 px-3 font-mono"
                />
              </div>
              {createError && (
                <p role="alert" className="text-[var(--color-error)]">
                  {createError}
                </p>
              )}
              <div className="flex gap-2.5 pt-3">
                <Button
                  disabled={creating}
                  onClick={guard.requestClose}
                  className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]"
                >
                  {t(language).common.cancel}
                </Button>
                <Button
                  id="page-create-confirm"
                  type="submit"
                  disabled={creating}
                  className="flex-1 flex items-center justify-center gap-2 h-10 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs transition-all disabled:opacity-60 hover:opacity-90 shadow-sm"
                >
                  {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  {lang.createPage}
                </Button>
              </div>
            </form>
          </ScrollArea>
        </Dialog>
      )}

      {/* ── Edit Portfolio Modal ──────────────────────────────────────────── */}
      {editing && (
        <Dialog
          title={lang.editPortfolioModalTitle}
          className="w-[min(28rem,calc(100vw-2rem))]"
          onClose={guard.requestClose}
          busy={updatingPortfolio}
        >
          <ScrollArea viewportClassName="max-h-[90dvh] p-5 sm:p-7" aria-label={lang.editPortfolioModalTitle}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <Pencil size={16} />
                {lang.editPortfolioModalTitle}
              </h2>
              <Button
                aria-label={t(language).common.cancel}
                disabled={updatingPortfolio}
                onClick={guard.requestClose}
                className="p-1.5 rounded hover:bg-[var(--color-surface-2)] text-[var(--color-text-muted)] transition-colors"
              >
                <X size={16} />
              </Button>
            </div>

            {editError && (
              <div className="mb-4 px-4 py-2.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleSavePortfolio} className="space-y-4">
              <div className="flex gap-3">
                <div className="relative shrink-0">
                  <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                    {language === 'vi' ? 'Biểu tượng' : 'Icon'}
                  </label>
                  <Button
                    aria-label={language === 'vi' ? 'Chọn biểu tượng' : 'Choose icon'}
                    aria-expanded={showEditIconPicker}
                    onClick={() => setShowEditIconPicker(!showEditIconPicker)}
                    className="h-10 w-12 flex items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)] hover:border-[var(--color-text)] transition-colors"
                  >
                    {(() => {
                      const C = ICONS.find((ic) => ic.name === editForm.icon)?.component || Folder;
                      return <C size={18} />;
                    })()}
                  </Button>
                  {showEditIconPicker && (
                    <div className="absolute top-[100%] mt-2 left-0 w-[220px] p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded shadow-xl grid grid-cols-5 gap-1 z-20">
                      {ICONS.map((ic) => (
                        <Button
                          key={ic.name}
                          type="button"
                          onClick={() => {
                            setEditForm({
                              ...editForm,
                              icon: ic.name,
                            });
                            setShowEditIconPicker(false);
                          }}
                          className={`p-2 rounded flex items-center justify-center transition-colors ${
                            editForm.icon === ic.name
                              ? 'bg-[var(--color-surface-2)] border border-[var(--color-border)]'
                              : 'hover:bg-[var(--color-surface-2)]'
                          }`}
                          aria-label={ic.name}
                        >
                          <ic.component size={16} className="text-[var(--color-text)]" />
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label
                    htmlFor="edit-portfolio-title"
                    className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                  >
                    {language === 'vi' ? 'Tên dự án' : 'Project name'}
                  </label>
                  <Input
                    id="edit-portfolio-title"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        title: e.target.value,
                      })
                    }
                    placeholder={language === 'vi' ? 'Tên dự án' : 'Project name'}
                    required
                    className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-portfolio-slug"
                  className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                >
                  {language === 'vi' ? 'Đường dẫn dự án' : 'Project slug'}
                </label>
                <Input
                  id="edit-portfolio-slug"
                  value={editForm.slug}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      slug: projectSlug(e.target.value),
                    })
                  }
                  placeholder={language === 'vi' ? 'du-an-cua-toi' : 'my-project'}
                  required
                  className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all font-mono text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-project-description"
                  className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                >
                  {language === 'vi' ? 'Mô tả (không bắt buộc)' : 'Description (optional)'}
                </label>
                <Input
                  id="edit-project-description"
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      description: e.target.value,
                    })
                  }
                  placeholder={language === 'vi' ? 'Mô tả ngắn về dự án' : 'Short project description'}
                  className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-xs"
                />
              </div>

              {/* Category Picker */}
              <CategoryPicker
                selectedCategories={editForm.categories}
                onChange={(categories) =>
                  setEditForm({
                    ...editForm,
                    categories,
                  })
                }
                min={1}
                max={3}
              />

              <div className="flex gap-2.5 pt-3">
                <Button
                  type="button"
                  disabled={updatingPortfolio}
                  onClick={guard.requestClose}
                  className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]"
                >
                  {t(language).common.cancel}
                </Button>
                <Button
                  id="portfolio-edit-confirm"
                  type="submit"
                  disabled={updatingPortfolio || !editForm.title.trim() || !editForm.categories.length}
                  className="flex-1 flex items-center justify-center gap-2 h-10 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs transition-all disabled:opacity-60 hover:opacity-90 shadow-sm"
                >
                  {updatingPortfolio ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  {lang.saveChanges}
                </Button>
              </div>
            </form>
          </ScrollArea>
        </Dialog>
      )}
      {guard.dialog}
    </div>
  );
};
