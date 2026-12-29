import React, { useEffect, useRef, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, Input } from '../../components/ui';
import { ConfirmDialog, EmptyState, LoadingState, ErrorState } from '../../components/shared/Feedback';
import { useMediaStore } from '../../features/media/mediaStore';
import { useUIStore } from '../../store/uiStore';
import { useAlertStore } from '../../store/alertStore';
import { t as tStore } from '../../i18n';
import type { MediaItem } from '../../core/types/media.types';
import {
  Upload,
  Trash2,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Search,
  X,
  ImageOff,
  Plus,
} from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Subcomponents ──────────────────────────────────────────────────────────

interface MediaCardProps {
  item: MediaItem;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

const MediaCard: React.FC<MediaCardProps> = ({ item, selected, onSelect, onDelete }) => (
  <div
    onClick={onSelect}
    className={`group relative aspect-square rounded-md overflow-hidden cursor-pointer transition-all duration-200 ${
      selected ? 'ring-2 ring-[var(--color-text)] scale-[0.97]' : 'hover:scale-[0.98]'
    }`}
    style={{ background: 'var(--color-surface-2)' }}
  >
    <img src={item.url} alt={item.filename} className="w-full h-full object-cover" loading="lazy" />
    {/* Hover overlay */}
    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
      <Button
        id={`delete-media-${item._id}`}
        aria-label={item.filename}
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="self-end p-1.5 rounded-md bg-red-500/80 hover:bg-red-500 text-white transition-colors"
      >
        <Trash2 size={14} />
      </Button>
      <div className="text-xs text-white truncate">{item.filename}</div>
    </div>
    {/* Selected badge */}
    {selected && (
      <div className="absolute top-2 left-2 w-5 h-5 rounded-full bg-[var(--color-text)] flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-[var(--color-bg)]" />
      </div>
    )}
  </div>
);

// ─── Upload Drop Zone ───────────────────────────────────────────────────────

interface DropZoneProps {
  onFiles: (files: File[]) => void;
  isUploading: boolean;
}

const DropZone: React.FC<DropZoneProps> = ({ onFiles, isUploading }) => {
  const { language } = useUIStore();
  const t = { mediaGallery: tStore(language).mediaGallery };
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (files.length) onFiles(files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`flex flex-col items-center justify-center gap-3 p-8 rounded-md border-2 border-dashed cursor-pointer transition-all duration-200 ${
        dragging
          ? 'border-[var(--color-text)] bg-[var(--color-text)]/5'
          : 'border-[var(--color-surface-2)] hover:border-[var(--color-text-muted)]'
      }`}
    >
      <Input
        ref={inputRef}
        bare
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          e.target.value = '';
        }}
      />
      {isUploading ? (
        <Loader2 size={28} className="animate-spin text-[var(--color-text-muted)]" />
      ) : (
        <Upload size={28} className="text-[var(--color-text-muted)]" />
      )}
      <div className="text-center">
        <p className="text-sm font-medium text-[var(--color-text)]">
          {isUploading ? t.mediaGallery.uploading : t.mediaGallery.dropImages}
        </p>
        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{t.mediaGallery.formatLimit}</p>
      </div>
    </div>
  );
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export const MediaGalleryPage: React.FC = () => {
  const { language } = useUIStore();
  const t = { mediaGallery: tStore(language).mediaGallery };
  const {
    items,
    folders,
    activeFolder,
    isLoading,
    isUploading,
    error,
    fetchMedia,
    fetchFolders,
    uploadFile,
    deleteMedia,
    setActiveFolder,
    clearError,
  } = useMediaStore();

  const { showAlert } = useAlertStore();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<MediaItem | null>(null);

  useEffect(() => {
    fetchFolders();
    fetchMedia(useMediaStore.getState().activeFolder ?? undefined);
  }, [fetchMedia, fetchFolders]);

  // Auto-dismiss error toast
  useEffect(() => {
    if (!error) return;
    showAlert(error, 'error');
    const t = setTimeout(clearError, 4000);
    return () => clearTimeout(t);
  }, [error, clearError, showAlert]);

  // Filter by search term
  const filtered = items.filter((i) => i.filename.toLowerCase().includes(search.toLowerCase()));

  const handleUpload = async (files: File[]) => {
    for (const file of files) {
      await uploadFile(file, activeFolder ?? 'Uncategorized');
    }
    await fetchFolders();
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteMedia(confirmDelete._id);
    setConfirmDelete(null);
    if (selectedId === confirmDelete._id) setSelectedId(null);
  };

  const handleFolderCreate = (close?: () => void) => {
    const name = newFolderName.trim();
    if (!name) return;
    setActiveFolder(name);
    setNewFolderName('');
    setShowNewFolder(false);
    close?.();
  };

  return (
    <DashboardLayout
      breadcrumbs={[{ label: 'Media' }]}
      contextPanel={(close) => (
        <div className="flex flex-col gap-1 px-3 pb-6">
          <p className="text-xs font-semibold text-[var(--color-text-muted)] px-3 mb-2">
            {t.mediaGallery.folders}
          </p>

          {/* All */}
          <Button
            onClick={() => {
              setActiveFolder(null);
              close?.();
            }}
            aria-pressed={activeFolder === null}
            className={`flex items-center gap-2 w-full px-3 py-2 rounded text-sm transition-colors ${
              activeFolder === null
                ? 'bg-[var(--color-surface-3)] font-semibold'
                : 'hover:bg-[var(--color-surface-2)] text-[var(--color-text-muted)]'
            }`}
          >
            <ImageIcon size={15} />
            {t.mediaGallery.allFiles}
          </Button>

          {folders
            .filter((f) => f && f.toLowerCase() !== 'uncategorized')
            .map((f) => (
              <Button
                key={f}
                onClick={() => {
                  setActiveFolder(f);
                  close?.();
                }}
                aria-pressed={activeFolder === f}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded text-sm transition-colors ${
                  activeFolder === f
                    ? 'bg-[var(--color-surface-3)] font-semibold'
                    : 'hover:bg-[var(--color-surface-2)] text-[var(--color-text-muted)]'
                }`}
              >
                {activeFolder === f ? <FolderOpen size={15} /> : <Folder size={15} />}
                <span className="truncate">{f}</span>
              </Button>
            ))}

          {/* New folder */}
          {showNewFolder ? (
            <div className="mt-1 flex flex-col gap-1 px-2">
              <Input
                autoFocus
                aria-label={t.mediaGallery.folderName}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFolderCreate(close)}
                placeholder={t.mediaGallery.folderName}
                className="w-full px-2 py-1.5 rounded text-sm bg-[var(--color-surface-2)] focus:outline-none focus:ring-1 focus:ring-[var(--color-text)]"
              />
              <div className="flex gap-1">
                <Button
                  onClick={() => handleFolderCreate(close)}
                  variant="default"
                  size="sm"
                  className="flex-1"
                >
                  {t.mediaGallery.create}
                </Button>
                <Button
                  onClick={() => setShowNewFolder(false)}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  {t.mediaGallery.cancel}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={() => setShowNewFolder(true)}
              className="flex items-center gap-2 w-full px-3 py-2 rounded text-sm text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] transition-colors mt-1"
            >
              <Plus size={14} />
              {t.mediaGallery.newFolder}
            </Button>
          )}
        </div>
      )}
    >
      <PageHeader title={t.mediaGallery.title} description={activeFolder || undefined} />
      <div className="flex min-w-0 flex-col gap-5 lg:flex-row">
        <section className="min-w-0 flex-1">
          {/* Toolbar */}
          <div
            className="flex flex-wrap items-center gap-3 pb-4 border-b"
            style={{ borderColor: 'var(--color-surface-2)' }}
          >
            {/* Search */}
            <div className="relative min-w-40 flex-1 max-w-xs">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
              />
              <Input
                id="media-search"
                aria-label={t.mediaGallery.searchFiles}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.mediaGallery.searchFiles}
                className="w-full pl-9 pr-3 py-2 rounded bg-[var(--color-surface-2)] text-sm focus:outline-none focus:ring-1 focus:ring-[var(--color-text)] placeholder-[var(--color-text-muted)]"
              />
              {search && (
                <Button
                  aria-label={language === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                >
                  <X size={13} />
                </Button>
              )}
            </div>

            <span className="text-xs text-[var(--color-text-muted)] ml-auto wrap-anywhere">
              {filtered.length} {filtered.length !== 1 ? t.mediaGallery.files : t.mediaGallery.file}
              {activeFolder ? ` ${t.mediaGallery.in} "${activeFolder}"` : ''}
            </span>
          </div>

          <div className="pt-5 space-y-5">
            {/* Drop zone */}
            <DropZone onFiles={handleUpload} isUploading={isUploading} />

            {/* Grid */}
            {isLoading ? (
              <LoadingState label={language === 'vi' ? 'Đang tải…' : 'Loading…'} />
            ) : error ? (
              <ErrorState message={error} />
            ) : filtered.length === 0 ? (
              <EmptyState title={t.mediaGallery.noImages} icon={<ImageOff />} />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,145px),1fr))] gap-3">
                {filtered.map((item) => (
                  <MediaCard
                    key={item._id}
                    item={item}
                    selected={selectedId === item._id}
                    onSelect={() => setSelectedId((prev) => (prev === item._id ? null : item._id))}
                    onDelete={() => setConfirmDelete(item)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Detail panel ── */}
        {selectedId &&
          (() => {
            const item = items.find((i) => i._id === selectedId);
            if (!item) return null;
            return (
              <aside
                className="w-full shrink-0 flex flex-col gap-4 rounded-lg p-4 lg:w-60"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-surface-2)' }}
              >
                <img
                  src={item.url}
                  alt={item.filename}
                  className="w-full aspect-square object-cover rounded-md"
                />
                <div className="space-y-2 text-sm">
                  <DetailRow label={t.mediaGallery.name} value={item.filename} />
                  <DetailRow label={t.mediaGallery.folder} value={item.folder} />
                  <DetailRow label={t.mediaGallery.size} value={formatBytes(item.size)} />
                  <DetailRow label={t.mediaGallery.type} value={item.mimeType} />
                  <DetailRow
                    label={t.mediaGallery.uploaded}
                    value={new Date(item.createdAt).toLocaleDateString()}
                  />
                </div>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(item.url);
                  }}
                  className="w-full py-2 rounded text-sm font-semibold bg-[var(--color-surface-2)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)] transition-all"
                >
                  {t.mediaGallery.copyUrl}
                </Button>
                <Button
                  onClick={() => setConfirmDelete(item)}
                  className="w-full py-2 rounded text-sm font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 transition-all"
                >
                  {t.mediaGallery.delete}
                </Button>
              </aside>
            );
          })()}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t.mediaGallery.deleteImage}
          description={
            <>
              {confirmDelete.filename} {t.mediaGallery.deleteConfirm1}
            </>
          }
          destructive
          confirmLabel={t.mediaGallery.delete}
          cancelLabel={t.mediaGallery.cancel}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </DashboardLayout>
  );
};

// ─── Helper component ────────────────────────────────────────────────────────

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide">{label}</p>
    <p className="text-[var(--color-text)] break-all text-xs mt-0.5">{value}</p>
  </div>
);
