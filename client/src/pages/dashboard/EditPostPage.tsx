import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { usePostStore } from "../../features/posts/postStore";
import { usePortfolioStore } from "../../features/portfolios/portfolioStore";
import { useAuthStore } from "../../features/auth/authStore";
import type { PostType } from "../../features/posttypes/types";
import { FieldInput, FIELD_ICONS } from '../../features/posts/PostFields';
import { postFields } from '../../features/posts/postForm';
import { PostStatusDropdown, type PostStatusOption } from "../../components/common/PostStatusDropdown";
import {
  ArrowLeft, Loader2, Save, ChevronRight, Tag,
  Type, Eye, Star, Clock, AlignLeft as ExcerptIcon,
  Globe
} from "lucide-react";
// Field Wrapper
interface FieldWrapperProps {
  field: PostType["customFieldsSchema"][number];
  index: number;
  value: any;
  onChange: (val: any) => void;
}
const FieldWrapper: React.FC<FieldWrapperProps> = ({ field, index, value, onChange }) => {
  return (
    <div className="bg-[var(--color-surface)] p-5 rounded-xl border border-[var(--color-border)] relative group">
      <label htmlFor={`field-${field.name}`} className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
        <span className="text-[var(--color-text-faint)]">{FIELD_ICONS[field.type] ?? <Type size={14} />}</span>
        {field.label}
        <span className="ml-auto mr-6 font-normal normal-case font-mono text-[10px] text-[var(--color-text-faint)] bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">{field.type}</span>
      </label>
      <FieldInput field={field} index={index} value={value} onChange={onChange} />
    </div>
  );
};

// Main Component
export const EditPostPage: React.FC = () => {
  const { portfolioId, postId } = useParams<{ portfolioId: string; postId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [params] = useSearchParams();
  const returnPath = portfolioId ? `/${user?.username}/dashboard/portfolios/${portfolioId}` : `/${user?.username}/dashboard/collections/blog?type=${encodeURIComponent(params.get("postTypeId") ?? "")}`;
  const updatePost = usePostStore((state) => state.updatePost);
  const fetchPostById = usePostStore((state) => state.fetchPostById);
  const fetchPostTypeById = usePostStore((state) => state.fetchPostTypeById);
  const currentPost = usePostStore((state) => state.currentPost);
  const currentPostType = usePostStore((state) => state.currentPostType);
  const loadError = usePostStore((state) => state.error);
  const isLoading = usePostStore((state) => state.isLoading);
  const { current: portfolio } = usePortfolioStore();
  const [title, setTitle] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [status, setStatus] = useState<PostStatusOption>("draft");
  const [tags, setTags] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [publishedAt, setPublishedAt] = useState("");
  const [customFieldsData, setCustomFieldsData] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [orderedFields, setOrderedFields] = useState<PostType['customFieldsSchema']>([]);

  useEffect(() => {
    if (postId) {
      fetchPostById(postId).then(() => {
        setIsLoaded(true)
      });
    }
  }, [postId, fetchPostById]);

  useEffect(() => {
    if (currentPost && isLoaded) {
      setTitle(currentPost.title || "");
      setCoverImage(currentPost.coverImage || "");
      setStatus((currentPost.status || "draft") as any);
      setTags(currentPost.tags?.join(", ") || "");
      setExcerpt(currentPost.excerpt || "");
      setIsFeatured(currentPost.isFeatured ?? false);
      // Format ISO date to datetime-local string
      if (currentPost.publishedAt) {
        setPublishedAt(new Date(currentPost.publishedAt).toISOString().slice(0, 16));
      }
      setCustomFieldsData(currentPost.customFieldsData || {});
      if (currentPost.postTypeId) {
        fetchPostTypeById(currentPost.postTypeId);
      }
    }
  }, [currentPost, isLoaded, fetchPostTypeById]);

  useEffect(() => {
    if (currentPostType?.customFieldsSchema) {
      // Initialize orderedFields when PostType loads or changes
      setOrderedFields(currentPostType.customFieldsSchema);
    }
  }, [currentPostType]);

  const setField = (name: string, value: any) => setCustomFieldsData((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !postId) return;
    setSaving(true); setError(null);
    try {
      const payload = postFields({ title, coverImage, customFieldsData, status, tags, excerpt, isFeatured, publishedAt });
      await updatePost(postId, payload);
      navigate(returnPath);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to update post";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally { setSaving(false); }
  };

  if (loadError && !isLoading) {
    return <div role="alert" className="p-6 text-center">{loadError}</div>;
  }

  if (!isLoaded || !currentPost || currentPost._id !== postId || isLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[var(--color-text-muted)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur-md">
        <div className="container-max mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <button onClick={() => navigate(returnPath)} className="flex items-center gap-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors">
              <ArrowLeft size={15} /> Back
            </button>
            <ChevronRight size={13} className="text-[var(--color-border)]" />
            <span className="text-[var(--color-text-muted)]">{currentPostType?.name ?? "Post Type"}</span>
            <ChevronRight size={13} className="text-[var(--color-border)]" />
            <span className="text-[var(--color-text)] font-medium">Edit Post</span>
          </div>
          <div className="flex items-center gap-3">
            <PostStatusDropdown
              value={status}
              onChange={(newStatus) => setStatus(newStatus)}
              options={["draft", "published", "scheduled", "archived"]}
            />
            <button form="create-post-form" type="submit" disabled={saving || !title.trim()} className="flex items-center gap-2 h-9 px-5 rounded-lg border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-sm transition-all disabled:opacity-50 hover:opacity-85">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
            </button>
            {portfolioId && <button
              type="button"
              onClick={() => window.open(`/preview-post/${portfolioId}/${postId}`, '_blank')}
              className="flex items-center gap-2 h-9 px-4 rounded-lg bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-border)] transition-colors text-sm font-medium"
              title="Preview internal"
            >
              <Eye size={14} /> Preview
            </button>}
            {portfolioId && portfolio && currentPost && currentPost.status === 'published' && (
              <a
                href={`/${user?.username ?? ''}/${portfolio.slug}/post/${currentPost.slug}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 h-9 px-4 rounded-lg border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-colors text-sm font-medium"
                title="View public URL"
              >
                <Globe size={14} /> View Public
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="container-max mx-auto px-6 py-8">
        <form id="create-post-form" onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6 bg-[var(--color-surface)] border border-[var(--color-border)] p-8 rounded-sm shadow-sm">
          {error && <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

          {/* Title */}
          <div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2"><Tag size={12} /> Title</label>
            <input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Post title..." required
              className="w-full px-3 py-2.5 rounded-lg bg-transparent border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-sm" />
          </div>

          {/* Excerpt */}
          <div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">
              <ExcerptIcon size={12} /> Excerpt
              <span className="ml-auto font-normal normal-case text-[var(--color-text-faint)] text-[10px]">{excerpt.length}/500</span>
            </label>
            <textarea id="post-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Short summary shown on post cards and RSS feeds..." maxLength={500} rows={2}
              className="w-full px-3 py-2.5 rounded-lg bg-transparent border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-sm resize-none" />
          </div>

          {/* Featured & Schedule */}
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer select-none group">
              <div
                onClick={() => setIsFeatured(v => !v)}
                className={`relative w-10 h-5 rounded-full transition-all duration-200 ${isFeatured ? 'bg-amber-400' : 'bg-[var(--color-border)]'
                  }`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${isFeatured ? 'left-5' : 'left-0.5'
                  }`} />
              </div>
              <span className="text-sm text-[var(--color-text-muted)] group-hover:text-[var(--color-text)] transition-colors flex items-center gap-1.5">
                <Star size={13} className={isFeatured ? 'text-amber-400 fill-amber-400' : ''} /> Featured post
              </span>
            </label>

            {status === "scheduled" && (
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <Clock size={13} className="text-[var(--color-text-muted)] shrink-0" />
                <input
                  id="post-publish-at"
                  type="datetime-local"
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className="flex-1 px-3 py-2 rounded-lg bg-transparent border border-[var(--color-border)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-text)] transition-all text-sm"
                />
              </div>
            )}
          </div>

          {orderedFields.map((field, index) => (
            <FieldWrapper key={field._id || field.name} field={field} index={index} value={customFieldsData[field.name]} onChange={(val) => setField(field.name, val)} />
          ))}
        </form>
      </div>
    </div>
  );
};
