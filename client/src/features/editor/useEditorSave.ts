import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditorContextValue, PendingUpload } from '../../core/context/EditorContext';
import type { PageLayout } from '../../core/types/layout.types';
import { findSectionById, updateSectionProps } from '../../core/utils/layoutUtils';
import { usePageStore } from '../pages/pageStore';
import { uploadService } from '../media/upload.service';

interface SaveOptions {
  portfolioId: string;
  pageId: string;
  draftLayout: PageLayout;
  changed: boolean;
  markSaved: (submitted: PageLayout, saved: PageLayout) => void;
}

function matches(item: PendingUpload, sectionId: string, fieldKey = 'url') {
  return item.sectionId === sectionId && (item.fieldKey ?? 'url') === fieldKey;
}

async function resolveUploads(layout: PageLayout, uploads: PendingUpload[]) {
  let sections = layout.sections;
  for (const item of uploads) {
    if (!findSectionById(sections, item.sectionId)) continue;
    const { url } = await uploadService.uploadImage(item.file);
    sections = updateSectionProps(sections, item.sectionId, { [item.fieldKey ?? 'url']: url });
  }
  return sections === layout.sections ? layout : { ...layout, sections };
}

export function useEditorSave({ portfolioId, pageId, draftLayout, changed, markSaved }: SaveOptions) {
  const update = usePageStore((state) => state.update);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);
  const activeUploads = useRef<PendingUpload[]>([]);
  const isDirty = changed || pendingUploads.length > 0;

  useEffect(() => {
    for (const item of activeUploads.current) {
      if (!pendingUploads.some((next) => next.objectUrl === item.objectUrl))
        URL.revokeObjectURL(item.objectUrl);
    }
    activeUploads.current = pendingUploads;
  }, [pendingUploads]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(savedTimer.current);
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

  const handleSave = useCallback(async () => {
    if (!portfolioId || !pageId || !isDirty || isSaving) return;
    setIsSaving(true);
    try {
      const finalLayout = await resolveUploads(draftLayout, pendingUploads);
      await update(portfolioId, pageId, { layout: finalLayout });
      if (!mounted.current) return;
      setPendingUploads((current) => current.filter((item) => !pendingUploads.includes(item)));
      markSaved(draftLayout, finalLayout);
      clearTimeout(savedTimer.current);
      setSavedFeedback(true);
      savedTimer.current = setTimeout(() => setSavedFeedback(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      if (mounted.current) setIsSaving(false);
    }
  }, [portfolioId, pageId, isDirty, isSaving, draftLayout, pendingUploads, update, markSaved]);

  return {
    pendingUploads,
    setPendingUpload,
    removePendingUpload,
    isDirty,
    isSaving,
    savedFeedback: savedFeedback && !isDirty,
    handleSave,
  };
}
