import { LoadingState, ErrorState } from '../../components/shared/Feedback';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, Globe, Loader2, Save } from 'lucide-react';
import { Workspace } from './CollectionWorkspace';
import { useLibrary } from './useLibrary';
import { Button, Input, Select, Switch, Textarea } from '../../components/ui';
import { useUIStore } from '../../store/uiStore';
import { useFormDirty, useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { usePortfolioStore } from '../portfolios/portfolioStore';
import { BlogFieldInput, BlogImage } from './BlogFields';
import { blogForm, blogInput } from './blogForm';
import { loadBlog, saveEntry } from './blog.service';
import { formError } from './collection.service';
import type { BlogCollection, BlogEntry, EntryStatus } from './types';
import { BlogPreview } from './BlogPreview';

export function BlogEntryPage({ preview = false }: { preview?: boolean }) {
  return preview ? <BlogRoute /> : <BlogWorkspace />;
}
function BlogWorkspace() {
  const library = useLibrary();
  return <BlogRoute workspace={library} />;
}
function BlogRoute({ workspace }: { workspace?: ReturnType<typeof useLibrary> }) {
  const { username, entryId } = useParams();
  const [params] = useSearchParams();
  // The former dashboard URLs used postTypeId.
  const collectionId = params.get('collectionId') ?? params.get('postTypeId');
  const key = JSON.stringify([username, collectionId, entryId]);
  const [result, setResult] = useState<{
    key: string;
    value?: Awaited<ReturnType<typeof loadBlog>>;
    error?: string;
  }>();
  const vi = useUIStore((s) => s.language === 'vi');
  const base = '/' + username + '/dashboard';
  const library = base + '/collections/blog';
  useEffect(() => {
    const controller = new AbortController();
    loadBlog(collectionId, entryId, controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setResult({ key, value });
      },
      (err) => {
        if (!controller.signal.aborted) setResult({ key, error: formError(err).message });
      },
    );
    return () => controller.abort();
  }, [key, collectionId, entryId]);
  if (result?.key !== key || !result.value) {
    const state =
      result?.key !== key ? (
        <LoadingState label={vi ? 'Đang tải…' : 'Loading…'} />
      ) : (
        <div className="p-6">
          <Link to={base + '/collections'}>← Collections</Link>
          <ErrorState message={result.error} />
        </div>
      );
    return workspace ? (
      <Workspace library={workspace} current="Blog">
        {state}
      </Workspace>
    ) : (
      state
    );
  }
  const { collection, entry } = result.value;
  const query = '?collectionId=' + collection.id;
  const entryPath = library + '/' + entryId;
  if (!workspace && entry)
    return (
      <BlogPreview key={key} entry={entry} collection={collection} editPath={entryPath + '/edit' + query} />
    );
  if (!workspace) return <ErrorState message={vi ? 'Không tìm thấy bài viết.' : 'Entry not found.'} />;
  return (
    <Workspace
      library={workspace}
      current={collection.name}
      editor={{
        label: entry ? (vi ? 'Sửa bài viết' : 'Edit entry') : vi ? 'Viết bài' : 'New entry',
        returnTo: library + query,
      }}
    >
      <BlogEditor
        key={key}
        collection={collection}
        entry={entry}
        returnPath={library + query}
        previewPath={entryPath + '/preview' + query}
      />
    </Workspace>
  );
}

function BlogEditor({
  collection,
  entry,
  returnPath,
  previewPath,
}: {
  collection: BlogCollection;
  entry?: BlogEntry;
  returnPath: string;
  previewPath: string;
}) {
  const { username, portfolioId } = useParams();
  const portfolio = usePortfolioStore((s) => s.current);
  const vi = useUIStore((s) => s.language === 'vi');
  const navigate = useNavigate();
  const [form, setForm] = useState(() => blogForm(entry));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const dirty = useFormDirty(form);
  const guard = useUnsavedChanges({ dirty, busy: saving || uploads > 0 });
  const onUploading = (busy: boolean) => setUploads((count) => count + (busy ? 1 : -1));
  const update = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));
  const options = [
    { value: 'draft', label: vi ? 'Bản nháp' : 'Draft' },
    { value: 'published', label: vi ? 'Xuất bản' : 'Publish' },
    { value: 'scheduled', label: vi ? 'Lên lịch' : 'Schedule' },
    ...(entry ? [{ value: 'archived', label: vi ? 'Lưu trữ' : 'Archive' }] : []),
  ];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving || uploads || !form.title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await saveEntry(collection.id, entry?.id, blogInput(form, entry));
      guard.afterSave(() => navigate(returnPath));
    } catch (err) {
      setError(formError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="sticky top-14 z-20 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between flex-wrap gap-2 pb-3">
          <Button variant="ghost" asChild className="min-w-0 shrink">
            <Link to={returnPath}>
              <ArrowLeft size={16} className="shrink-0" />
              <span className="truncate">{collection.name}</span>
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {entry && (
              <Button variant="ghost" asChild>
                <Link to={previewPath} target="_blank" rel="noopener noreferrer">
                  <Eye size={15} />
                  {vi ? 'Xem trước bản đã lưu' : 'Preview saved entry'}
                </Link>
              </Button>
            )}
            {portfolioId && portfolio?._id === portfolioId && entry?.status === 'published' && (
              <Button variant="ghost" asChild>
                <a
                  href={'/' + username + '/' + portfolio.slug + '/post/' + entry.blog.slug}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Globe size={15} />
                  {vi ? 'Xem trang công khai' : 'View public'}
                </a>
              </Button>
            )}
            <div className="w-32">
              <Select
                label={vi ? 'Trạng thái' : 'Status'}
                value={form.status}
                disabled={saving}
                options={options}
                onValueChange={(status) => update({ status: status as EntryStatus })}
              />
            </div>
            <Button
              type="submit"
              form="blog-entry"
              disabled={saving || uploads > 0 || !form.title.trim()}
              variant="default"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {vi ? 'Lưu' : 'Save'}
            </Button>
          </div>
        </div>
        {error && (
          <p className="mx-auto max-w-5xl px-4 pb-2 text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
      </header>
      <form id="blog-entry" onSubmit={submit} className="mx-auto max-w-3xl py-8 text-sm">
        <fieldset disabled={saving} inert={saving} className="min-w-0 space-y-6">
          <h1 className="font-medium text-[var(--color-text-muted)]">
            {entry ? (vi ? 'Sửa bài viết' : 'Edit Blog entry') : vi ? 'Viết bài' : 'New Blog entry'}
          </h1>
          <BlogImage
            fieldId="blog-cover"
            label={vi ? 'Thêm ảnh bìa' : 'Add cover image'}
            value={form.coverImage}
            onChange={(coverImage) => update({ coverImage })}
            onUploading={onUploading}
          />
          <Input
            id="post-title"
            required
            aria-label={vi ? 'Tiêu đề' : 'Title'}
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder={vi ? 'Tiêu đề bài viết' : 'Entry title'}
            className="border-0 border-b rounded-none bg-transparent text-2xl font-semibold px-0"
          />
          <label className="grid gap-2">
            <span className="flex justify-between">
              {vi ? 'Tóm tắt' : 'Excerpt'}
              <span className="text-[var(--color-text-muted)]">{form.excerpt.length}/500</span>
            </span>
            <Textarea
              id="post-excerpt"
              value={form.excerpt}
              onChange={(e) => update({ excerpt: e.target.value })}
              maxLength={500}
              rows={3}
              className="text-sm"
            />
          </label>
          <label className="flex gap-2 items-center">
            <Switch
              label={vi ? 'Bài nổi bật' : 'Featured'}
              checked={form.isFeatured}
              onCheckedChange={(isFeatured) => update({ isFeatured })}
            />
            {vi ? 'Bài nổi bật' : 'Featured'}
          </label>
          {form.status === 'scheduled' && (
            <label className="grid gap-2">
              {vi ? 'Thời gian xuất bản (giờ địa phương)' : 'Publish at (local time)'}
              <Input
                required
                id="post-publish-at"
                type="datetime-local"
                value={form.publishedAt}
                onChange={(e) => update({ publishedAt: e.target.value })}
              />
            </label>
          )}
          <label className="grid gap-2">
            {vi ? 'Thẻ (cách nhau bằng dấu phẩy)' : 'Tags (comma separated)'}
            <Input
              id="post-tags"
              value={form.tags}
              onChange={(e) => update({ tags: e.target.value })}
              className="text-sm"
            />
          </label>
          {collection.fields.map((field) => (
            <div key={field.id} className="grid min-w-0 gap-2">
              <label htmlFor={'field-' + field.id}>{field.label}</label>
              <BlogFieldInput
                field={field}
                value={form.data[field.key]}
                onUploading={onUploading}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, data: { ...prev.data, [field.key]: value } }))
                }
              />
            </div>
          ))}
        </fieldset>
      </form>
      {guard.dialog}
    </div>
  );
}
