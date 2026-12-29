import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditorContextValue, PendingUpload } from '../../core/context/EditorContext';
import { isAxiosError } from 'axios';
import { useUIStore } from '../../store/uiStore';
import { formIssue } from '../forms/configuration';
import { useAlertStore } from '../../store/alertStore';
import { t } from '../../i18n';
import { getEditablePage } from '../pages/page.service';
import type { Page, PageSnapshot, PageLayout, PageMeta } from '../../core/types/layout.types';
import { findSectionById, updateSectionProps } from '../../core/utils/layoutUtils';
import { usePageStore } from '../pages/pageStore';
import { uploadService } from '../media/upload.service';

export type PageSettingsPatch = Partial<Pick<PageSnapshot, 'title' | 'slug' | 'meta'>>;
export type DraftOperation = 'save' | 'publish' | 'discard';

interface SaveOptions {
  page: Page | null;
  resetEditor: (layout: PageLayout) => void;
  portfolioId: string;
  pageId: string;
  draftLayout: PageLayout;
  changed: boolean;
  markSaved: (submitted: PageLayout, saved: PageLayout) => void;
}

function matches(item: PendingUpload, sectionId: string, fieldKey = 'url') {
  return item.sectionId === sectionId && (item.fieldKey ?? 'url') === fieldKey;
}

export async function resolveUploads(layout: PageLayout, uploads: PendingUpload[]) {
  let sections = layout.sections;
  for (const item of uploads) {
    if (!findSectionById(sections, item.sectionId)) continue;
    const { url } = await uploadService.uploadImage(item.file);
    sections = updateSectionProps(sections, item.sectionId, { [item.fieldKey ?? 'url']: url });
  }
  return sections === layout.sections ? layout : { ...layout, sections };
}

export function useUploadQueue() {
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const activeUploads = useRef<PendingUpload[]>([]);

  useEffect(() => {
    for (const item of activeUploads.current) {
      if (!pendingUploads.some((next) => next.objectUrl === item.objectUrl))
        URL.revokeObjectURL(item.objectUrl);
    }
    activeUploads.current = pendingUploads;
  }, [pendingUploads]);

  useEffect(() => {
    return () => {
      for (const item of activeUploads.current) URL.revokeObjectURL(item.objectUrl);
    };
  }, []);

  const setPendingUpload = useCallback<EditorContextValue['setPendingUpload']>(
    (sectionId, file, objectUrl, fieldKey) => {
      setPendingUploads((items) => [
        ...items.filter((item) => !matches(item, sectionId, fieldKey)),
        { sectionId, file, objectUrl, fieldKey },
      ]);
    },
    [],
  );
  const removePendingUpload = useCallback<EditorContextValue['removePendingUpload']>(
    (sectionId, fieldKey) =>
      setPendingUploads((items) => items.filter((item) => !matches(item, sectionId, fieldKey))),
    [],
  );

  return { pendingUploads, setPendingUploads, setPendingUpload, removePendingUpload };
}

export function useEditorSave({
  page,
  portfolioId,
  pageId,
  draftLayout,
  changed,
  markSaved,
  resetEditor,
}: SaveOptions) {
  const update = usePageStore((state) => state.update);
  const { pendingUploads, setPendingUploads, setPendingUpload, removePendingUpload } = useUploadQueue();
  const publish = usePageStore((state) => state.publish);
  const discardDraft = usePageStore((state) => state.discardDraft);
  const { showAlert, showConfirm } = useAlertStore();
  const language = useUIStore((state) => state.language);
  const lang = t(language).editor.draft;
  const [operation, setOperation] = useState<DraftOperation | null>(null);
  const locked = useRef(false);
  const [metaChanges, setMetaChanges] = useState<PageMeta | null>(null);
  const editMeta = (patch: PageMeta) => setMetaChanges((current) => ({ ...current, ...patch }));
  const source = page?._id === pageId ? getEditablePage(page) : null;
  const editablePage =
    source && metaChanges ? { ...source, meta: { ...source.meta, ...metaChanges } } : source;
  const [savedFeedback, setSavedFeedback] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);
  const isDirty = changed || pendingUploads.length > 0 || metaChanges !== null;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(savedTimer.current);
    };
  }, []);
  const run = async (action: DraftOperation, execute: () => Promise<void>) => {
    if (locked.current || !mounted.current) return false;
    locked.current = true;
    setOperation(action);
    clearTimeout(savedTimer.current);
    setSavedFeedback(false);
    try {
      await execute();
      return true;
    } catch (error) {
      const message = isAxiosError(error) && error.response?.data?.message;
      showAlert(
        Array.isArray(message) ? message.join(' · ') : typeof message === 'string' ? message : lang.failed,
        'error',
      );
      return false;
    } finally {
      locked.current = false;
      if (mounted.current) setOperation(null);
    }
  };

  const save = async (settings?: PageSettingsPatch) => {
    if (!source || (!isDirty && !settings)) return false;
    const issue = formIssue(draftLayout, language === 'vi');
    if (issue) {
      showAlert(issue, 'error');
      return false;
    }
    return run('save', async () => {
      const content: Partial<PageSnapshot> = { ...settings };
      if (metaChanges || settings?.meta) {
        const meta = { ...metaChanges, ...settings?.meta };
        if (meta.seo?.keywords)
          meta.seo = { ...meta.seo, keywords: meta.seo.keywords.map((v) => v.trim()).filter(Boolean) };
        if (meta.aio?.socialLinks)
          meta.aio = { ...meta.aio, socialLinks: meta.aio.socialLinks.map((v) => v.trim()).filter(Boolean) };
        content.meta = meta;
      }
      if (changed || pendingUploads.length)
        content.layout = await resolveUploads(draftLayout, pendingUploads);
      await update(portfolioId, pageId, content);
      if (!mounted.current) return;
      setPendingUploads((current) => current.filter((item) => !pendingUploads.includes(item)));
      setMetaChanges((current) => (current === metaChanges ? null : current));
      if (content.layout) markSaved(draftLayout, content.layout);
      setSavedFeedback(true);
      savedTimer.current = setTimeout(() => setSavedFeedback(false), 2000);
    });
  };

  const handlePublish = async (privateSite: boolean) => {
    if (!source || isDirty || operation || (source.isPublished && !source.draft)) return;
    const message = [lang.confirmPublish, source.slug, privateSite ? lang.privateSite : '']
      .filter(Boolean)
      .join(' ');
    if (!(await showConfirm(message))) return;
    await run('publish', async () => {
      await publish(portfolioId, pageId);
      showAlert(lang.published, 'success');
    });
  };

  const handleDiscard = async () => {
    if (!source || !page || operation || (!isDirty && !page.draft)) return;
    if (!(await showConfirm(lang.confirmDiscard))) return;
    await run('discard', async () => {
      const restored = page.draft ? await discardDraft(portfolioId, pageId) : page;
      if (!mounted.current) return;
      setPendingUploads([]);
      setMetaChanges(null);
      resetEditor(restored.layout);
      showAlert(lang.discarded, 'success');
    });
  };

  return {
    pendingUploads,
    setPendingUpload,
    removePendingUpload,
    editablePage,
    editMeta,
    isDirty,
    operation,
    savedFeedback: savedFeedback && !isDirty,
    handleSave: async () => {
      await save();
    },
    saveSettings: save,
    handlePublish,
    handleDiscard,
  };
}
