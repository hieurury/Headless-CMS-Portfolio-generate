import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { publicService } from '../../features/public/public.service';
import type { PublicBlogResponse } from '../../features/public/types';
import { Loader2, Lock, LayoutGrid, Calendar, Tag } from 'lucide-react';
import { SeoHelmet } from '../../core/renderer/SeoHelmet';
import { useI18n } from '../../hooks/useI18n';
import { BlogFieldValues } from '../../features/collections/BlogFieldValues';

// Keep the existing /:username/:portfolioSlug/post/:blogSlug website URL.
export const PublicBlogEntryPage: React.FC = () => {
  const { username, portfolioSlug, blogSlug } = useParams<{
    username: string;
    portfolioSlug: string;
    blogSlug: string;
  }>();
  const [response, setResponse] = useState<{ key: string; data?: PublicBlogResponse }>();
  const { t } = useI18n();
  const key = JSON.stringify([username, portfolioSlug, blogSlug]);

  useEffect(() => {
    if (!username || !portfolioSlug || !blogSlug) return;
    const controller = new AbortController();
    // The detail endpoint counts a view. Skip loads immediately cancelled by a remount.
    const start = window.setTimeout(() => {
      publicService.getBlogEntry(username, portfolioSlug, blogSlug, controller.signal).then(
        (data) => {
          if (!controller.signal.aborted) setResponse({ key, data });
        },
        () => {
          if (!controller.signal.aborted) setResponse({ key });
        },
      );
    }, 0);
    return () => {
      window.clearTimeout(start);
      controller.abort();
    };
  }, [username, portfolioSlug, blogSlug, key]);

  if (response?.key !== key) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="animate-spin text-[var(--color-text-muted)]" />
        </div>
      </div>
    );
  }

  const data = response.data;
  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 rounded-sm border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center shadow-sm">
            <Lock size={28} className="text-[var(--color-text-muted)]" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text)] mb-3">{t('publicHub.notAvailable')}</h1>
          <p className="text-[var(--color-text-muted)] text-sm mb-6">{t('publicHub.postNotAvailableDesc')}</p>
          <Link
            to={`/${username}/${portfolioSlug}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] text-sm font-semibold hover:opacity-85 transition-opacity shadow-sm"
          >
            ← {t('publicHub.backToHub')}
          </Link>
        </div>
      </div>
    );
  }

  const { entry, collection } = data;
  const { blog } = entry;
  const enrichedMeta = {
    ...data.portfolio.meta,
    aio: {
      ...data.portfolio.meta?.aio,
      authorName: data.portfolio.meta?.aio?.authorName || data.portfolio.ownerName,
      bio: data.portfolio.meta?.aio?.bio || data.portfolio.description,
    },
    seo: {
      ...data.portfolio.meta?.seo,
      description: blog.title,
    },
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <SeoHelmet portfolioTitle={data.portfolio.title} pageTitle={blog.title} meta={enrichedMeta} />

      {/* Top navigation bar */}
      <nav className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-12 flex items-center gap-4 overflow-x-auto scrollbar-hide">
          <Link
            to={`/${username}/${portfolioSlug}`}
            className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] px-2 py-1.5 rounded-sm hover:bg-[var(--color-surface-2)] transition-all shrink-0 font-medium"
          >
            <LayoutGrid size={12} />
            <span className="truncate max-w-[120px]">{data.portfolio.title}</span>
          </Link>
          <div className="w-px h-4 bg-[var(--color-border)]" />
          <span className="text-sm text-[var(--color-text-muted)] truncate">{blog.title}</span>
        </div>
      </nav>

      {/* Blog entry */}
      <main className="pt-12 pb-20 max-w-4xl mx-auto px-6">
        {blog.coverImage && (
          <div className="w-full h-[400px] rounded-sm overflow-hidden mb-8 border border-[var(--color-border)] shadow-sm">
            <img src={blog.coverImage} alt={blog.title} className="w-full h-full object-cover" />
          </div>
        )}

        <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">{blog.title}</h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-text-muted)] mb-10 border-b border-[var(--color-border)] pb-6">
          {entry.createdAt && (
            <div className="flex items-center gap-1.5">
              <Calendar size={14} />
              {new Date(entry.createdAt).toLocaleDateString()}
            </div>
          )}
          {blog.tags && blog.tags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Tag size={14} />
              {blog.tags.join(', ')}
            </div>
          )}
        </div>

        <BlogFieldValues fields={collection.fields} data={entry.data} />
      </main>
    </div>
  );
};
