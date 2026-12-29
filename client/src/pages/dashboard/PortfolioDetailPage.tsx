import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { isAxiosError } from 'axios';
import { getEditablePage } from '../../features/pages/page.service';
import type { Page } from '../../core/types/layout.types';
import { usePageStore } from '../../features/pages/pageStore';
import { useUIStore } from '../../store/uiStore';
import { CATEGORY_LABELS } from '../../core/types/layout.types';
import { UserNavMenu } from '../../components/common/UserNavMenu';
import { CategoryPicker } from '../../components/common/CategoryPicker';
import { Button, Dialog, Input, ScrollArea, TooltipProvider } from '../../components/ui';
import { TemplatePicker } from '../../features/templates/TemplatePicker';
import { createTemplatePage } from '../../features/templates/service';
import { formError } from '../../features/collections/collection.service';
import { t } from '../../i18n';
import {
  ArrowLeft, Plus, FileText, Eye, Trash2,
  Loader2, Code2, ChevronRight, Pencil, Globe, Lock, Check,
  Folder, Briefcase, Code, Palette, Laptop, Camera, Book, Video, Image as ImageIcon, Sun, Moon,
  Inbox, Layers, X,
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
  const { current: portfolio, fetchOne } = usePortfolioStore();
  const { pages, fetchAll, create, remove, update, publish, isLoading } = usePageStore();
  const { theme, language, toggleTheme, toggleLanguage } = useUIStore();
  const { user } = useAuthStore();
  const { showConfirm, showAlert } = useAlertStore();
  const draft = t(language).editor.draft;
  const [publishing, setPublishing] = useState<string | null>(null);
  const changeVisibility = async (page: Page) => {
    if (!portfolioId || publishing) return;
    const prompt = page.isPublished
      ? draft.confirmUnpublish
      : [draft.confirmPublish, page.slug, portfolio?.isPublished ? '' : draft.privateSite].filter(Boolean).join(' ');
    if (!await showConfirm(prompt)) return;
    setPublishing(page._id);
    try {
      if (page.isPublished) await update(portfolioId, page._id, { isPublished: false });
      else await publish(portfolioId, page._id);
    } catch(error) {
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
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    slug: '',
    description: '',
    icon: 'Folder',
    categories: [] as string[],
  });
  const [showEditIconPicker, setShowEditIconPicker] = useState(false);
  const [updatingPortfolio, setUpdatingPortfolio] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const lang = t(language).dashboard;
  useEffect(() => {
    if (portfolioId) {
      fetchOne(portfolioId);
      fetchAll(portfolioId);
    }
  }, [portfolioId, fetchOne, fetchAll]);

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

  const handleOpenEditPortfolio = () => {
    if (portfolio) {
      setEditForm({
        title: portfolio.title || '',
        slug: portfolio.slug || '',
        description: portfolio.description || '',
        icon: portfolio.meta?.icon || 'Folder',
        categories: portfolio.categories?.length ? [...portfolio.categories] : [],
      });
      setEditError(null);
      setShowEditModal(true);
    }
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioId || !editForm.title.trim()) return;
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
      setShowEditModal(false);
    } catch (err) {
      setEditError(formError(err).message);
    } finally {
      setUpdatingPortfolio(false);
    }
  };

  const closeCreate = () => {
    setShowCreate(false);
    setShowIconPicker(false);
    setTemplateId('');
    setCreateError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioId || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const slug = form.slug || (form.title === 'Home' ? '/' : `/${form.title.toLowerCase().replace(/\s+/g, '-')}`);
      if (templateId) {
        const { pageId } = await createTemplatePage(templateId, {
          projectId: portfolioId,
          title: form.title,
          slug,
        });
        navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/pages/${pageId}/edit`);
      } else {
        await create(portfolioId, { title: form.title, slug, layout: { sections: [] }, meta: { icon: form.icon } });
      }
      closeCreate();
      setForm({ title: '', slug: '', icon: 'FileText' });
    } catch (error) {
      setCreateError(formError(error).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur-md">
        <div className="container-max mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(`/${user?.username}/dashboard`)}
              className="flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors text-sm"
            >
              <ArrowLeft size={16} /> {lang.dashboard}
            </button>
            <ChevronRight size={14} className="text-[var(--color-border)]" />
            <span className="text-[var(--color-text)] font-medium">{portfolio?.title ?? '...'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="w-8 h-8 flex items-center justify-center rounded text-xs font-bold text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] transition-colors"
              title={language === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang Tiếng Anh'}
            >
              {language.toUpperCase()}
            </button>
            <button
              onClick={toggleTheme}
              className="w-8 h-8 flex items-center justify-center rounded text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] transition-colors"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Separator and User Dropdown Menu */}
            <div
              style={{
                width: 1,
                height: 22,
                background: 'var(--color-border)',
                margin: '0 4px',
              }}
            />
            <UserNavMenu />
          </div>
        </div>
      </header>

      <main className="container-max mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text)] mb-1">{portfolio?.title ?? '...'}</h1>
            <p className="text-[var(--color-text-muted)] text-xs sm:text-sm font-mono">/{portfolio?.slug}</p>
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
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Edit Portfolio Info */}
            <button
              id="edit-portfolio-btn"
              onClick={handleOpenEditPortfolio}
              className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-all border border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] shadow-sm"
              title={language === 'vi' ? 'Chỉnh sửa thông tin portfolio' : 'Edit portfolio info'}
            >
              <Pencil size={13} />
              <span>{lang.editPortfolio || (language === 'vi' ? 'Sửa thông tin' : 'Edit Info')}</span>
            </button>

            {/* Publish toggle */}
            {portfolio && (
              <button
                onClick={() => {
                  if (portfolioId) {
                    void usePortfolioStore.getState().update(portfolioId, {
                      isPublished: !portfolio.isPublished,
                    });
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-all border ${portfolio.isPublished
                  ? 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 shadow-sm'
                  : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]'
                  }`}
                title={portfolio.isPublished ? 'Click to unpublish' : 'Click to publish'}
              >
                {portfolio.isPublished ? <Globe size={14} className="text-emerald-500" /> : <Lock size={14} />}
                {portfolio.isPublished ? lang.public : lang.private}
              </button>
            )}
            <Link className="rounded border border-[var(--color-border)] px-3 py-2 text-xs font-semibold" to={`/${user?.username}/dashboard/collections/projects/${portfolioId}`}>
              {language === 'vi' ? 'Nguồn dữ liệu' : 'Data sources'}
            </Link>
            <Link
              to="submissions"
              className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--color-surface-2)] focus-visible:outline-2"
            >
              <Inbox size={14} aria-hidden />
              {language === 'vi' ? 'Phản hồi' : 'Submissions'}
            </Link>
            <Button
              id="create-page-btn"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs hover:opacity-85 transition-all shadow-sm active:scale-[0.98]"
            >
              <Plus size={16} /> {lang.newPage}
            </Button>
          </div>
        </div>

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
                Add your first page to start structuring your layout with visual drag & drop sections.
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
            const IconComp = ICONS.find(ic => ic.name === page.meta?.icon)?.component || FileText;
            return (
              <div key={page._id} className="bg-[var(--color-surface)] border border-[var(--color-border)] border-l-[4px] border-l-[var(--color-text)] shadow-sm hover:shadow-md rounded p-4 sm:p-5 flex items-center gap-4 transition-all duration-200 group">
                <div className="w-10 h-10 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] flex items-center justify-center shrink-0">
                  <IconComp size={18} className="text-[var(--color-text)]" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm text-[var(--color-text)] group-hover:opacity-80 transition-opacity">{page.title}</h3>
                  <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                    <code className="text-xs text-[var(--color-text-muted)] font-mono">{page.slug}</code>
                    <span className="text-[var(--color-text-faint)]">·</span>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {page.layout?.sections?.length ?? 0} {(page.layout?.sections?.length ?? 0) !== 1 ? lang.sectionsPlural : lang.sections}
                    </span>
                    {page.draft && <span className="text-xs font-medium text-amber-500">{draft.draft}</span>}
                    {page.isPublished && page.slug !== storedPage.slug && (
                      <span className="text-xs text-[var(--color-text-muted)]">{draft.liveSlug} <code>{storedPage.slug}</code></span>
                    )}
                    {/* Published status badge */}
                    <span className={`inline-flex items-center gap-1 text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-sm ${page.isPublished
                      ? 'text-emerald-500 bg-emerald-500/10 border border-emerald-500/20'
                      : 'text-[var(--color-text-faint)] border border-[var(--color-border)] bg-[var(--color-surface-2)]'
                      }`}>
                      {page.isPublished ? <Globe size={10} className="text-emerald-500" /> : <Lock size={10} />}
                      {page.isPublished ? lang.public : lang.private}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Publish/Unpublish toggle */}
                  <button
                    onClick={() => void changeVisibility(page)}
                    disabled={!!publishing}
                    className={`p-2 rounded border border-[var(--color-border)] transition-colors ${page.isPublished
                      ? 'text-emerald-500 hover:bg-emerald-500/10 border-emerald-500/30'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)]'
                      }`}
                    title={page.isPublished ? draft.unpublish : draft.publish}
                  >
                    <Globe size={14} />
                  </button>

                  {/* Edit */}
                  <Link
                    to={`/${user?.username}/dashboard/portfolios/${portfolioId}/pages/${page._id}/edit`}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                    title="Open editor"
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
                    title="Inspect JSON layout"
                  >
                    <Code2 size={14} />
                  </button>

                  {/* Preview */}
                  <Link
                    to={`/preview/${portfolioId}/${encodeURIComponent(page._id)}`}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                    title="Preview page"
                  >
                    <Eye size={14} />
                  </Link>

                  {/* Delete */}
                  <button
                    onClick={async () => {
                      if (portfolioId && await showConfirm(lang.deletePageConfirm.replace('{name}', page.title)))
                        remove(portfolioId, page._id);
                    }}
                    className="p-2 rounded border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    title="Delete page"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Create Modal */}
      {showCreate && (
        <Dialog title={lang.createPage} busy={creating} onClose={closeCreate} className="w-[min(28rem,calc(100vw-2rem))]">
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
                        const C = ICONS.find(ic => ic.name === form.icon)?.component || FileText;
                        return <C size={18} />;
                      })()}
                    </Button>
                    {showIconPicker && (
                      <div className="absolute top-[100%] mt-2 left-0 w-[220px] p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded shadow-xl grid grid-cols-5 gap-1 z-20">
                        <TooltipProvider>
                          {ICONS.map(ic => (
                            <Button
                              key={ic.name}
                              onClick={() => { setForm({ ...form, icon: ic.name }); setShowIconPicker(false); }}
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
                  <label htmlFor="page-title" className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                    {language === 'vi' ? 'Tiêu đề trang' : 'Page Title'}
                  </label>
                  <Input
                    id="page-title"
                    value={form.title}
                    onChange={(e) => setForm({
                      ...form,
                      title: e.target.value,
                      slug: e.target.value === 'Home' ? '/' : `/${e.target.value.toLowerCase().replace(/\s+/g, '-')}`,
                    })}
                    placeholder={language === 'vi' ? 'Trang chủ, Giới thiệu, Dự án…' : 'Home, About, Projects…'}
                    required
                    className="h-10 px-3"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="page-slug" className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">Slug</label>
                <Input
                  id="page-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder={language === 'vi' ? '/ hoặc /gioi-thieu' : '/ or /about'}
                  className="h-10 px-3 font-mono"
                />
              </div>
              {createError && <p role="alert" className="text-[var(--color-error)]">{createError}</p>}
              <div className="flex gap-2.5 pt-3">
                <Button disabled={creating} onClick={closeCreate}
                  className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]">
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
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded p-6 sm:p-7 shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <Pencil size={16} />
                {lang.editPortfolioModalTitle || (language === 'vi' ? 'Sửa thông tin Portfolio' : 'Edit Portfolio Info')}
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded hover:bg-[var(--color-surface-2)] text-[var(--color-text-muted)] transition-colors"
              >
                <X size={16} />
              </button>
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
                    Icon
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowEditIconPicker(!showEditIconPicker)}
                    className="h-10 w-12 flex items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)] hover:border-[var(--color-text)] transition-colors"
                  >
                    {(() => {
                      const C =
                        ICONS.find((ic) => ic.name === editForm.icon)
                          ?.component || Folder;
                      return <C size={18} />;
                    })()}
                  </button>
                  {showEditIconPicker && (
                    <div className="absolute top-[100%] mt-2 left-0 w-[220px] p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded shadow-xl grid grid-cols-5 gap-1 z-20">
                      {ICONS.map((ic) => (
                        <button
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
                          title={ic.name}
                        >
                          <ic.component
                            size={16}
                            className="text-[var(--color-text)]"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                    Title
                  </label>
                  <input
                    id="edit-portfolio-title"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        title: e.target.value,
                        slug: slugify(e.target.value),
                      })
                    }
                    placeholder="Portfolio Title"
                    required
                    className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                  Slug
                </label>
                <input
                  id="edit-portfolio-slug"
                  value={editForm.slug}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      slug: slugify(e.target.value),
                    })
                  }
                  placeholder="portfolio-slug"
                  required
                  className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                  Description (optional)
                </label>
                <input
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="A short description..."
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
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]"
                >
                  Cancel
                </button>
                <button
                  id="portfolio-edit-confirm"
                  type="submit"
                  disabled={updatingPortfolio || !editForm.title.trim() || !editForm.categories.length}
                  className="flex-1 flex items-center justify-center gap-2 h-10 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs transition-all disabled:opacity-60 hover:opacity-90 shadow-sm"
                >
                  {updatingPortfolio ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  {lang.saveChanges || (language === 'vi' ? 'Lưu thay đổi' : 'Save Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
