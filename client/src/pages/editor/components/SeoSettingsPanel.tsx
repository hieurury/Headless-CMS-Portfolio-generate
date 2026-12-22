import { Input, Textarea } from '../../../components/ui/fields';
import type { AioMeta, PageMeta, SeoMeta } from '../../../core/types/layout.types';
import { useUIStore } from '../../../store/uiStore';
import { t } from '../../../i18n';
import { Globe, Sparkles } from 'lucide-react';

interface Props {
  title: string;
  meta?: PageMeta;
  onChange: (patch: PageMeta) => void;
}

export function SeoSettingsPanel({ title, meta, onChange }: Props) {
  const { language } = useUIStore();
  const { seoSettingsPanel: tr, draft } = t(language).editor;
  const seo = meta?.seo ?? {};
  const aio = meta?.aio ?? {};
  const setSeo = (next: SeoMeta) => onChange({ seo: next });
  const setAio = (next: AioMeta) => onChange({ aio: next });

  return (
    <div className="flex flex-col h-full overflow-y-auto overscroll-contain pb-12 p-3">
      <div className="flex items-center justify-between mb-4 px-1">
        <span className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider flex items-center gap-1.5">
          <Globe size={12} className="text-[var(--color-text-faint)]" />
          {tr.title}
        </span>
      </div>

      <div className="space-y-6">
        {/* SEO SECTION */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-2">
            <Globe size={14} /> {tr.pageSeo}
          </h3>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.metaTitle}
            </label>
            <Input bare
              type="text"
              value={seo.title || ''}
              onChange={(e) => setSeo({ ...seo, title: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              placeholder={title}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.metaDescription}
            </label>
            <Textarea
              value={seo.description || ''}
              onChange={(e) => setSeo({ ...seo, description: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] min-h-[80px]"
              placeholder={tr.placeholderDescription}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.ogImage}
            </label>
            <Input bare
              type="text"
              value={seo.ogImage || ''}
              onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              placeholder={tr.placeholderOgImage}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.keywords}
            </label>
            <Input bare
              type="text"
              value={seo.keywords?.join(',') || ''}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  keywords: e.target.value.split(','),
                })
              }
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              placeholder={tr.placeholderKeywords}
            />
          </div>
        </div>

        <div className="h-px bg-[var(--color-border)] w-full" />

        {/* AI CONTEXT SECTION */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-2">
            <Sparkles size={14} className="text-[var(--color-text-muted)]" /> AI Optimization (GEO)
          </h3>
          <p className="text-xs text-[var(--color-text-faint)] leading-relaxed">{tr.helpText}</p>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.authorName}
            </label>
            <Input bare
              type="text"
              value={aio.authorName || ''}
              onChange={(e) => setAio({ ...aio, authorName: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              placeholder={tr.placeholderAuthorName}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.jobTitle}
            </label>
            <Input bare
              type="text"
              value={aio.jobTitle || ''}
              onChange={(e) => setAio({ ...aio, jobTitle: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
              placeholder={tr.placeholderJobTitle}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
              {tr.shortBio}
            </label>
            <Textarea
              value={aio.bio || ''}
              onChange={(e) => setAio({ ...aio, bio: e.target.value })}
              className="w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] min-h-[80px]"
              placeholder={tr.placeholderShortBio}
            />
          </div>
        </div>

        <label className="block text-xs font-medium text-[var(--color-text-muted)]">
          {draft.socialLinks}
          <Textarea
            value={aio.socialLinks?.join('\n') ?? ''}
            onChange={(e) => setAio({ ...aio, socialLinks: e.target.value.split('\n') })}
            className="mt-1 w-full text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-sm px-2.5 py-1.5 text-[var(--color-text)]"
          />
        </label>
        <p className="text-xs text-[var(--color-text-muted)]">{draft.seoHelp}</p>
      </div>
    </div>
  );
}
