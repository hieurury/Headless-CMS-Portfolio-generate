import { PostTypeModal } from '../../features/posttypes/PostTypeModal';
import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { isAxiosError } from 'axios';
import { getEditablePage } from '../../features/pages/page.service';
import type { Page } from '../../core/types/layout.types';
import { usePageStore } from '../../features/pages/pageStore';
import { useUIStore } from '../../store/uiStore';
import { usePostStore } from '../../features/posts/postStore';
import { PublicFields } from '../../features/posttypes/PublicFields';
import { CATEGORY_LABELS } from '../../core/types/layout.types';
import { UserNavMenu } from '../../components/common/UserNavMenu';
import { CategoryPicker } from '../../components/common/CategoryPicker';
import { Button, Dialog, Input, ScrollArea } from '../../components/ui';
import { TemplatePicker } from '../../features/templates/TemplatePicker';
import { createTemplatePage } from '../../features/templates/service';
import { formError } from '../../features/collections/collection.service';
import { t } from '../../i18n';
import {
  ArrowLeft, Plus, FileText, Eye, Trash2,
  Loader2, Code2, ChevronRight, Pencil, Globe, Lock, Check,
  Folder, Briefcase, Code, Palette, Laptop, Camera, Book, Video, Image as ImageIcon, Sun, Moon,
  Layers, Tag, AlignLeft, X,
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
  const postTypes = usePostStore((state) => state.postTypes);
  const posts = usePostStore((state) => state.posts);
  const fetchPostTypes = usePostStore((state) => state.fetchPostTypes);
  const fetchPosts = usePostStore((state) => state.fetchPosts);
  const removePost = usePostStore((state) => state.removePost);
  const removePostType = usePostStore((state) => state.removePostType);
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
  const [activeTab, setActiveTab] = useState<'pages' | 'posts'>('pages');
  const [showCreate, setShowCreate] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [form, setForm] = useState({ title: '', slug: '', icon: 'FileText' });
  const [creating, setCreating] = useState(false);
  const [selectedPostTypeId, setSelectedPostTypeId] = useState<string>('');
  const selectedType = postTypes.find(type => type._id === selectedPostTypeId);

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

  // PostType creation modal state
  const [showPostTypeModal, setShowPostTypeModal] = useState(false);

  const lang = t(language).dashboard;
  const userId = user?._id;
  useEffect(() => {
    if (portfolioId) {
      fetchOne(portfolioId);
      fetchAll(portfolioId);
    }
  }, [portfolioId, fetchOne, fetchAll]);

  useEffect(() => {
    if (activeTab === 'posts') {
      void fetchPostTypes();
      void fetchPosts(selectedPostTypeId || undefined);

    }
  }, [activeTab, fetchPostTypes, fetchPosts, selectedPostTypeId]);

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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to update portfolio';
      setEditError(Array.isArray(msg) ? msg[0] : msg);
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
        <div className="flex items-center justify-between mb-6">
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
            {activeTab === 'pages' && (
              <button
                id="create-page-btn"
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-2 px-4 py-2 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs hover:opacity-85 transition-all shadow-sm active:scale-[0.98]"
              >
                <Plus size={16} /> {lang.newPage}
              </button>
            )}
            {activeTab === 'posts' && selectedPostTypeId && (
              <button
                id="create-post-btn"
                onClick={() => navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/posts/new?postTypeId=${selectedPostTypeId}`)}
                className="flex items-center gap-2 px-4 py-2 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs hover:opacity-85 transition-all shadow-sm active:scale-[0.98]"
              >
                <Plus size={16} /> New Post
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-8 border-b border-[var(--color-border)]">
          <button
            onClick={() => setActiveTab('pages')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px ${activeTab === 'pages'
              ? 'border-[var(--color-text)] text-[var(--color-text)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
          >
            <FileText size={15} />
            {lang.pages}
            <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-[var(--color-surface-2)] text-[var(--color-text-muted)]">
              {pages.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px ${activeTab === 'posts'
              ? 'border-[var(--color-text)] text-[var(--color-text)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
          >
            <Layers size={15} />
            Posts
            <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-[var(--color-surface-2)] text-[var(--color-text-muted)]">
              {posts.length}
            </span>
          </button>
        </div>

        {/* ── Pages Tab ─────────────────────────────────────────────────── */}
        {activeTab === 'pages' && (
          <>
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
          </>
        )}

        {/* ── Posts Tab ─────────────────────────────────────────────────── */}
        {activeTab === 'posts' && (
          <div className="space-y-6">
            <p className="text-sm text-[var(--color-text-muted)]">
              {language === 'vi' ? 'Danh sách bài của tài khoản. Mở Nguồn dữ liệu để chọn bài hiển thị trên website này.' : 'Account posts. Open Data sources to choose which posts appear on this site.'}
            </p>
            {/* PostType filter row */}
            <div>
              {/* PostType header row */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Post Types</p>
                <button
                  onClick={() => { setShowPostTypeModal(true); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)] transition-all"
                >
                  <Plus size={12} /> New Collection Type
                </button>
              </div>

              {postTypes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-md gap-3 bg-[var(--color-surface)]/50">
                  <Layers size={22} className="text-[var(--color-text-muted)]" />
                  <p className="text-xs text-[var(--color-text-muted)] font-mono">No post types configured yet.</p>
                  <button
                    onClick={() => { setShowPostTypeModal(true); }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] text-xs font-semibold hover:opacity-90 transition-all shadow-sm"
                  >
                    <Plus size={13} /> Create First Post Type
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedPostTypeId('')}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium border transition-all ${selectedPostTypeId === ''
                      ? 'border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]'
                      }`}
                  >
                    All
                  </button>
                  {postTypes.map((pt) => (
                    <div key={pt._id} className="relative group/pt flex items-center">
                      <button
                        onClick={() => setSelectedPostTypeId(pt._id)}
                        className={`pl-3 pr-7 py-1.5 rounded-md text-xs font-medium border transition-all ${selectedPostTypeId === pt._id
                          ? 'border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)]'
                          : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]'
                          }`}
                      >
                        {pt.name}
                        {pt.customFieldsSchema?.length > 0 && (
                          <span className="ml-1.5 opacity-60 font-mono text-[10px]">{pt.customFieldsSchema.length} fields</span>
                        )}
                      </button>
                      <button
                        onClick={async () => {
                          if (await showConfirm(lang.deletePostTypeConfirm.replace('{name}', pt.name))) {
                            void removePostType(pt._id);
                            if (selectedPostTypeId === pt._id) setSelectedPostTypeId('');
                          }
                        }}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded opacity-0 group-hover/pt:opacity-100 text-[var(--color-text-faint)] hover:text-red-500 transition-all"
                        title="Delete post type"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedType && (
              <PublicFields key={selectedType._id} type={selectedType} vi={language === 'vi'} />
            )}
            {/* Posts list */}
            {posts.length === 0 ? (
              <div className="relative text-center py-14 border border-dashed border-[var(--color-border)] rounded bg-[var(--color-surface)]/50 light-sweep">
                <div className="relative z-10">
                  <AlignLeft size={24} className="mx-auto mb-2 text-[var(--color-text-muted)]" />
                  <p className="text-xs text-[var(--color-text-muted)] mb-4">No posts published in this portfolio yet.</p>
                  {selectedPostTypeId ? (
                    <button
                      onClick={() => navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/posts/new?postTypeId=${selectedPostTypeId}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs hover:opacity-90 transition-all shadow-sm"
                    >
                      <Plus size={13} /> Create First Post
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const firstPt = postTypes[0];
                        if (firstPt) {
                          navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/posts/new?postTypeId=${firstPt._id}`);
                        } else {
                          setShowPostTypeModal(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs hover:opacity-90 transition-all shadow-sm"
                    >
                      <Plus size={13} /> {postTypes.length > 0 ? 'Create First Post' : 'Configure Post Type First'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => {
                  const pt = postTypes.find((p) => p._id === post.postTypeId);
                  return (
                    <div
                      key={post._id}
                      className="bg-[var(--color-surface)] border border-transparent border-l-[5px] border-l-[var(--color-text)] shadow-sm hover:shadow-md rounded-lg p-5 flex items-center gap-4 transition-all duration-300 group"
                    >
                      <div className="w-10 h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] flex items-center justify-center shrink-0">
                        <AlignLeft size={18} className="text-[var(--color-text)]" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-[var(--color-text)] group-hover:opacity-80 transition-opacity truncate">
                          {post.title}
                        </h3>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <code className="text-xs text-[var(--color-text-muted)] font-mono truncate max-w-[160px]">{post.slug}</code>
                          {pt && (
                            <span className="text-xs px-1.5 py-0.5 rounded-md bg-[var(--color-surface-2)] text-[var(--color-text-muted)] border border-[var(--color-border)]">
                              {pt.name}
                            </span>
                          )}
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded-md ${post.status === 'published'
                            ? 'text-emerald-500 bg-emerald-500/10'
                            : 'text-[var(--color-text-faint)] border border-[var(--color-border)]'
                            }`}>
                            {post.status === 'published' ? <Globe size={10} /> : <Lock size={10} />}
                            {post.status}
                          </span>
                          {post.tags && post.tags.length > 0 && (
                            <span className="flex items-center gap-1 text-xs text-[var(--color-text-faint)]">
                              <Tag size={10} /> {post.tags.slice(0, 2).join(', ')}{post.tags.length > 2 ? ` +${post.tags.length - 2}` : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Preview / View Public */}
                        <a
                          href={`/${user?.username ?? ''}/${portfolio?.slug}/post/${post.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                          title="View public post"
                        >
                          <Eye size={16} />
                        </a>
                        {
                          userId == post.authorId && (
                            <>
                              <button
                                onClick={() => navigate(`/${user?.username}/dashboard/portfolios/${portfolioId}/posts/${post._id}/edit`)}
                                className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors"
                                title="Edit post"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                onClick={async () => {
                                  if (await showConfirm(lang.deletePostConfirm.replace('{name}', post.title))) void removePost(post._id);
                                }}
                                className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                title="Delete post"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )
                        }

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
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

      {showPostTypeModal && <PostTypeModal close={() => setShowPostTypeModal(false)} onCreated={setSelectedPostTypeId} />}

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
