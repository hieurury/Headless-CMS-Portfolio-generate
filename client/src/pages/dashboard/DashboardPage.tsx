import { LoadingState, ErrorState } from '../../components/shared/Feedback';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../features/auth/authStore';
import { ProjectCard } from '../../features/portfolios/ProjectCard';
import { projectSlug } from '../../features/portfolios/projectSummary';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { CategoryPicker } from '../../components/common/CategoryPicker';
import { Button, Dialog, Input, ScrollArea } from '../../components/ui';
import { TemplatePicker } from '../../features/templates/TemplatePicker';
import { createTemplateProject } from '../../features/templates/service';
import { formError } from '../../features/collections/collection.service';
import { t } from '../../i18n';
import {
  Plus,
  Folder,
  Loader2,
  Briefcase,
  FileText,
  Code,
  Palette,
  Laptop,
  Camera,
  Book,
  Video,
  Image as ImageIcon,
} from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';
import { useFormDirty, useUnsavedChanges } from '../../hooks/useUnsavedChanges';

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
    isLoading,
    error: portfoliosError,
  } = usePortfolioStore();

  const { language } = useUIStore();
  const { user } = useAuthStore();
  const vi = language === 'vi';
  const navigate = useNavigate();

  useSeo({
    title: vi ? 'Dự án · CMS Portfolio' : 'Projects · CMS Portfolio',
    description: vi ? 'Quản lý dự án của bạn.' : 'Manage your projects.',
    noindex: true,
  });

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

  const lang = t(language).dashboard;
  const [loaded, setLoaded] = useState(false);
  const isPortfoliosLoading = isLoading || !loaded;

  useEffect(() => {
    const controller = new AbortController();
    void fetchPortfolios(controller.signal).then(() => {
      if (!controller.signal.aborted) setLoaded(true);
    });
    return () => controller.abort();
  }, [fetchPortfolios]);

  const closeCreate = () => {
    setShowCreate(false);
    setForm({ title: '', slug: '', description: '', icon: 'Folder', categories: [] });
    setShowIconPicker(false);
    setTemplateId('');
    setCreateError(null);
  };

  const changed = useFormDirty({ form, templateId });
  const guard = useUnsavedChanges({ dirty: showCreate && changed, busy: creating, onClose: closeCreate });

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
      guard.afterSave(() => navigate(`/${user?.username}/dashboard/portfolios/${projectId}`));
    } catch (err) {
      setCreateError(formError(err).message);
    } finally {
      setCreating(false);
    }
  };

  const SelectedIconComp = ICONS.find((ic) => ic.name === form.icon)?.component || Folder;

  return (
    <DashboardLayout breadcrumbs={[{ label: language === 'vi' ? 'Dự án' : 'Projects' }]}>
      <PageHeader title={vi ? 'Dự án' : 'Projects'}>
        {(portfolios.length > 0 || portfoliosError) && (
          <Button variant="default" id="create-portfolio-btn" onClick={() => setShowCreate(true)}>
            <Plus size={15} />
            {lang.newPortfolio}
          </Button>
        )}
      </PageHeader>
      {isPortfoliosLoading && !portfolios.length && (
        <LoadingState label={vi ? 'Đang tải dự án…' : 'Loading projects…'} />
      )}
      {portfoliosError && (
        <div className="grid justify-items-center gap-4 py-10">
          <ErrorState message={vi ? 'Không tải được danh sách dự án.' : 'Could not load projects.'} />
          <Button variant="outline" onClick={() => void fetchPortfolios()}>
            {vi ? 'Thử lại' : 'Retry'}
          </Button>
        </div>
      )}
      {!isPortfoliosLoading && !portfoliosError && !portfolios.length && (
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-12">
          <h2 className="text-xl font-semibold">
            {vi ? 'Tạo website đầu tiên' : 'Create your first website'}
          </h2>
          <ol className="my-6 grid list-decimal gap-3 pl-5 text-sm text-[var(--color-text-muted)]">
            <li>
              {vi
                ? 'Chọn mẫu hoặc tạo dự án trống và thêm trang chủ với đường dẫn /.'
                : 'Choose a template or start blank and add a homepage at /.'}
            </li>
            <li>
              {vi
                ? 'Thêm nội dung. Dùng Collections nếu bạn cần danh sách hoặc Blog.'
                : 'Add content. Use Collections for lists or a blog.'}
            </li>
            <li>
              {vi
                ? 'Xem trước, xuất bản trang rồi công khai dự án.'
                : 'Preview, publish the page, then make your project public.'}
            </li>
          </ol>
          <Button variant="default" id="create-portfolio-btn" onClick={() => setShowCreate(true)}>
            <Plus size={15} />
            {lang.createPortfolio}
          </Button>
        </section>
      )}
      {portfolios.length > 0 && user && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5">
          {portfolios.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              username={user.username}
              remove={removePortfolio}
            />
          ))}
        </div>
      )}

      {/* ─── Modal: Create Portfolio ─────────────────────────────────────── */}
      {guard.dialog}
      {showCreate && (
        <Dialog
          title={lang.createPortfolio}
          busy={creating}
          onClose={guard.requestClose}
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
                        slug: form.slug === projectSlug(form.title) ? projectSlug(e.target.value) : form.slug,
                      })
                    }
                    placeholder={language === 'vi' ? 'Hồ sơ lập trình viên' : 'My design studio'}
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
                  onChange={(e) => setForm({ ...form, slug: projectSlug(e.target.value) })}
                  placeholder={vi ? 'du-an-cua-toi' : 'my-design-studio'}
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
                  onClick={guard.requestClose}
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
