import { LoadingState, EmptyState, ErrorState } from '../../components/shared/Feedback';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../features/auth/authStore';
import { useAlertStore } from '../../store/alertStore';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { CategoryPicker } from '../../components/common/CategoryPicker';
import { Button, Dialog, Input, ScrollArea, Tabs } from '../../components/ui';
import { TemplatePicker } from '../../features/templates/TemplatePicker';
import { createTemplateProject } from '../../features/templates/service';
import { formError } from '../../features/collections/collection.service';
import { t } from '../../i18n';
import { CATEGORY_LABELS } from '../../core/types/layout.types';
import {
  Database,
  Plus,
  Folder,
  ExternalLink,
  Trash2,
  Loader2,
  LayoutGrid,
  Globe,
  Lock,
  Copy,
  Check,
  Briefcase,
  FileText,
  Code,
  Palette,
  Laptop,
  Camera,
  Book,
  Video,
  Image as ImageIcon,
  Presentation,
} from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';

const ICONS = [
  { name: 'Folder', component: Folder },
  { name: 'Briefcase', component: Briefcase },
  { name: 'FileText', component: FileText },
  { name: 'Code', component: Code },
  { name: 'Palette', component: Palette },
  { name: 'Laptop', component: Laptop },
  { name: 'Camera', component: Camera },
  { name: 'Book', component: Book },
  { name: 'Video', component: Video },
  { name: 'ImageIcon', component: ImageIcon },
];

export const DashboardPage: React.FC = () => {
  const {
    portfolios,
    fetchAll: fetchPortfolios,
    create: createPortfolio,
    remove: removePortfolio,
    isLoading: isPortfoliosLoading,
    error: portfoliosError,
  } = usePortfolioStore();

  const { language } = useUIStore();
  const { user } = useAuthStore();
  const { showConfirm } = useAlertStore();
  const navigate = useNavigate();

  useSeo({
    title: 'Dashboard — Ruryfo CMS',
    description: 'Quản lý các portfolio cá nhân của bạn trên Ruryfo CMS.',
    noindex: true,
  });

  // Active Tab: 'portfolios' or 'presentations'
  const [activeTab, setActiveTab] = useState<'portfolios' | 'presentations'>('portfolios');

  // Portfolio Create Modal State
  const [showCreate, setShowCreate] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    icon: 'Folder',
    categories: [] as string[],
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const lang = t(language).dashboard;

  const handleCopyLink = (slug: string, id: string) => {
    const username = user?.username ?? '';
    const url = `${window.location.origin}/${username}/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  useEffect(() => {
    fetchPortfolios();
  }, [fetchPortfolios]);

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

  const closeCreate = () => {
    setShowCreate(false);
    setShowIconPicker(false);
    setTemplateId('');
    setCreateError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const cleanSlug = form.slug.replace(/-+/g, '-').replace(/^-+|-+$/g, '');
      const input = {
        title: form.title,
        slug: cleanSlug,
        description: form.description,
        meta: { icon: form.icon },
        categories: form.categories,
      };
      const projectId = templateId
        ? (await createTemplateProject(templateId, input)).projectId
        : (await createPortfolio(input))._id;
      closeCreate();
      setForm({ title: '', slug: '', description: '', icon: 'Folder', categories: [] });
      navigate(`/${user?.username}/dashboard/portfolios/${projectId}`);
    } catch (err) {
      setCreateError(formError(err).message);
    } finally {
      setCreating(false);
    }
  };

  const SelectedIconComp = ICONS.find((ic) => ic.name === form.icon)?.component || Folder;

  return (
    <DashboardLayout breadcrumbs={[{ label: language === 'vi' ? 'Dự án' : 'Projects' }]}>
      <PageHeader title={language === 'vi' ? 'Dự án' : 'Projects'}>
        <Button variant="outline" asChild>
          <Link to={`/${user?.username}/dashboard/collections`}>
            <Database size={15} /> Collections
          </Link>
        </Button>
        {activeTab === 'portfolios' && (
          <Button variant="default" id="create-portfolio-btn" onClick={() => setShowCreate(true)}>
            <Plus size={15} />
            {lang.newPortfolio}
          </Button>
        )}
      </PageHeader>
      <Tabs.Root value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)}>
        <Tabs.List
          aria-label={language === 'vi' ? 'Loại dự án' : 'Project type'}
          className="mb-6 flex gap-5 border-b border-[var(--color-border-hover)]"
        >
          {(
            [
              ['portfolios', LayoutGrid, lang.portfoliosTab],
              ['presentations', Presentation, lang.presentationsTab],
            ] as const
          ).map(([key, Icon, label]) => (
            <Tabs.Trigger
              key={key}
              value={key}
              className="flex min-h-11 items-center gap-2 border-b-2 border-transparent text-[13px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] data-[state=active]:border-current data-[state=active]:text-[var(--color-text)]"
            >
              <Icon size={15} />
              {label}
              {key === 'portfolios' && <span className="text-xs tabular-nums">{portfolios.length}</span>}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: PORTFOLIOS                                                  */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Tabs.Content value="portfolios">
          {isPortfoliosLoading && !portfolios.length && (
            <LoadingState label={language === 'vi' ? 'Đang tải dự án…' : 'Loading projects…'} />
          )}
          {!isPortfoliosLoading && portfoliosError && !portfolios.length && (
            <div className="grid justify-items-center gap-4 py-10">
              <ErrorState
                message={language === 'vi' ? 'Không tải được danh sách dự án.' : 'Could not load projects.'}
              />
              <Button variant="outline" onClick={() => void fetchPortfolios()}>
                {language === 'vi' ? 'Thử lại' : 'Retry'}
              </Button>
            </div>
          )}
          {!isPortfoliosLoading && !portfoliosError && !portfolios.length && (
            <EmptyState
              icon={<Folder />}
              title={lang.emptyPortfoliosTitle}
              description={lang.emptyPortfoliosSubtitle}
              action={
                <Button variant="default" onClick={() => setShowCreate(true)}>
                  <Plus size={15} />
                  {lang.createPortfolio}
                </Button>
              }
            />
          )}
          {/* Portfolios Grid (when items exist) */}
          {!isPortfoliosLoading && portfolios.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] gap-5 animate-fade-in">
              {portfolios.map((p) => {
                const IconComp = ICONS.find((ic) => ic.name === p.meta?.icon)?.component || Folder;
                return (
                  <div
                    key={p._id}
                    className="bg-[var(--color-surface)] rounded p-5 sm:p-6 shadow-sm border border-[var(--color-border)] hover:border-[var(--color-border-hover)] hover:shadow-md transition-all duration-200 group flex flex-col justify-between h-full"
                  >
                    {/* Top Content Area */}
                    <div className="flex flex-col flex-1">
                      {/* Header: Icon & Published Badge */}
                      <div className="flex items-start justify-between mb-3.5">
                        <div className="w-10 h-10 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] flex items-center justify-center text-lg shrink-0">
                          <IconComp size={18} className="text-[var(--color-text)]" />
                        </div>
                        <div
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[11px] font-mono font-medium ${
                            p.isPublished
                              ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                              : 'text-[var(--color-text-muted)] border-[var(--color-border)] bg-[var(--color-surface-2)]'
                          }`}
                        >
                          {p.isPublished ? (
                            <Globe size={12} className="text-emerald-500" />
                          ) : (
                            <Lock size={12} />
                          )}
                          <span>{p.isPublished ? lang.public : lang.private}</span>
                        </div>
                      </div>

                      {/* Title & Slug */}
                      <div>
                        <h3 className="text-base font-bold text-[var(--color-text)] group-hover:opacity-85 transition-opacity line-clamp-1">
                          {p.title}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] mt-0.5 font-mono">/{p.slug}</p>
                      </div>

                      {/* Description */}
                      {p.description && (
                        <p className="text-xs text-[var(--color-text-faint)] mt-2 line-clamp-2 leading-relaxed">
                          {p.description}
                        </p>
                      )}

                      {/* Category tags */}
                      {(p.categories ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {(p.categories ?? []).map((cat) => (
                            <span
                              key={cat}
                              className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-medium border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-muted)]"
                            >
                              {CATEGORY_LABELS[cat]?.[language as 'vi' | 'en'] ?? cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bottom Action Row: Uniform 4 slots across all cards */}
                    <div className="flex items-center gap-1.5 sm:gap-2 mt-4 pt-3.5 border-t border-[var(--color-border)]">
                      <Link
                        to={`/${user?.username}/dashboard/portfolios/${p._id}`}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded text-xs font-semibold text-[var(--color-text)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] transition-colors shadow-sm"
                      >
                        <ExternalLink size={13} /> {lang.manage}
                      </Link>

                      {/* View public portfolio button */}
                      {p.isPublished ? (
                        <Link
                          to={`/${user?.username ?? ''}/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors border border-[var(--color-border)] shrink-0"
                          title="View public portfolio"
                        >
                          <Globe size={14} />
                        </Link>
                      ) : (
                        <Button
                          disabled
                          className="p-2 rounded text-[var(--color-text-faint)] opacity-30 cursor-not-allowed border border-[var(--color-border)] shrink-0"
                          title="Portfolio is private (publish to view)"
                        >
                          <Globe size={14} />
                        </Button>
                      )}

                      {/* Copy public link button */}
                      {p.isPublished ? (
                        <Button
                          onClick={() => handleCopyLink(p.slug, p._id)}
                          className="p-2 rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors border border-[var(--color-border)] shrink-0"
                          title="Copy public link"
                        >
                          {copiedId === p._id ? (
                            <Check size={14} className="text-emerald-500" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </Button>
                      ) : (
                        <Button
                          disabled
                          className="p-2 rounded text-[var(--color-text-faint)] opacity-30 cursor-not-allowed border border-[var(--color-border)] shrink-0"
                          title="Portfolio is private"
                        >
                          <Copy size={14} />
                        </Button>
                      )}

                      {/* Delete button */}
                      <Button
                        onClick={async () => {
                          if (await showConfirm(lang.deletePortfolioConfirm.replace('{name}', p.title)))
                            removePortfolio(p._id);
                        }}
                        className="p-2 rounded text-[var(--color-text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors border border-[var(--color-border)] shrink-0"
                        title={lang.delete}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Tabs.Content>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: PRESENTATIONS (Under Development - Clean & Minimal)         */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Tabs.Content value="presentations">
          <div className="relative border border-[var(--color-border)] bg-[var(--color-surface)]/60 rounded p-10 sm:p-16 text-center animate-fade-in light-sweep">
            <div className="relative z-10">
              <div className="w-14 h-14 mx-auto mb-4 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] flex items-center justify-center text-[var(--color-text)] shadow-sm">
                <Presentation size={24} />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--color-text)] tracking-tight mb-2 max-w-md mx-auto">
                {lang.presentationsTitle}
              </h2>
              <p className="text-[var(--color-text-muted)] text-xs max-w-md mx-auto leading-relaxed">
                {lang.presentationsSubtitle}
              </p>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      {/* ─── Modal: Create Portfolio ─────────────────────────────────────── */}
      {showCreate && (
        <Dialog
          title={lang.createPortfolio}
          busy={creating}
          onClose={closeCreate}
          className="w-[min(28rem,calc(100vw-2rem))]"
        >
          <ScrollArea viewportClassName="max-h-[90dvh] p-5 sm:p-7" aria-label={lang.createPortfolio}>
            <h2 className="text-lg font-bold text-[var(--color-text)] mb-5 tracking-tight flex items-center gap-2">
              <Plus size={18} />
              {lang.createPortfolio}
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="flex gap-3">
                <div className="relative shrink-0">
                  <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
                    {language === 'vi' ? 'Biểu tượng' : 'Icon'}
                  </label>
                  <Button
                    aria-label={language === 'vi' ? 'Chọn biểu tượng' : 'Choose icon'}
                    onClick={() => setShowIconPicker(!showIconPicker)}
                    className="h-10 w-12 flex items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-surface-3)] transition-colors"
                  >
                    <SelectedIconComp size={18} />
                  </Button>
                  {showIconPicker && (
                    <div className="absolute top-[100%] mt-2 left-0 w-[220px] p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded shadow-2xl grid grid-cols-5 gap-1 z-30">
                      {ICONS.map((ic) => (
                        <Button
                          key={ic.name}
                          onClick={() => {
                            setForm({ ...form, icon: ic.name });
                            setShowIconPicker(false);
                          }}
                          className={`p-2 rounded-sm flex items-center justify-center transition-colors ${
                            form.icon === ic.name
                              ? 'bg-[var(--color-surface-2)] border border-[var(--color-border)]'
                              : 'hover:bg-[var(--color-surface-2)]'
                          }`}
                          title={ic.name}
                        >
                          <ic.component size={16} className="text-[var(--color-text)]" />
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="portfolio-title"
                    className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                  >
                    {language === 'vi' ? 'Tên dự án' : 'Title'}
                  </label>
                  <Input
                    id="portfolio-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        title: e.target.value,
                        slug: slugify(e.target.value),
                      })
                    }
                    placeholder={language === 'vi' ? 'Hồ sơ lập trình viên' : 'My Developer Portfolio'}
                    required
                    className="h-10 px-3"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="portfolio-slug"
                  className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                >
                  Slug
                </label>
                <Input
                  id="portfolio-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  placeholder="my-developer-portfolio"
                  required
                  className="h-10 px-3 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="portfolio-description"
                  className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5"
                >
                  {language === 'vi' ? 'Mô tả (không bắt buộc)' : 'Description (optional)'}
                </label>
                <Input
                  id="portfolio-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={language === 'vi' ? 'Mô tả ngắn…' : 'A short description…'}
                  className="h-10 px-3"
                />
              </div>

              <TemplatePicker
                target="project"
                value={templateId}
                onChange={setTemplateId}
                disabled={creating}
              />
              {/* ─── Category Picker ─── */}
              <CategoryPicker
                selectedCategories={form.categories}
                onChange={(categories) => setForm({ ...form, categories })}
                min={1}
                max={3}
              />
              {createError && (
                <p role="alert" className="text-[var(--color-error)]">
                  {createError}
                </p>
              )}
              <div className="flex gap-2.5 pt-3">
                <Button
                  disabled={creating}
                  onClick={closeCreate}
                  className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]"
                >
                  {t(language).common.cancel}
                </Button>
                <Button
                  id="portfolio-create-confirm"
                  type="submit"
                  disabled={creating || !form.categories.length}
                  className="flex-1 flex items-center justify-center gap-2 h-10 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs transition-all disabled:opacity-60 hover:opacity-90 shadow-sm"
                >
                  {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  {lang.createPortfolio}
                </Button>
              </div>
            </form>
          </ScrollArea>
        </Dialog>
      )}
    </DashboardLayout>
  );
};
