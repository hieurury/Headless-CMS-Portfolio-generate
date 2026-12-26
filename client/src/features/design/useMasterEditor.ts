import { useEffect, useState } from 'react';
import type { Master } from '@cms/layout-core/design';
import { useLayoutHistory } from '../editor/useLayoutHistory';
import { useUploadQueue, resolveUploads } from '../editor/useEditorSave';
import { useAlertStore } from '../../store/alertStore';
import { useUIStore } from '../../store/uiStore';
import { formError } from '../collections/collection.service';
import type { DesignSession } from './useProjectDesign';

export function useMasterEditor(project: DesignSession) {
  const history = useLayoutHistory();
  const queue = useUploadQueue();
  const [item, setItem] = useState<Master>();
  const [saving, setSaving] = useState(false);
  const vi = useUIStore((state) => state.language === 'vi');
  const { showAlert, showConfirm } = useAlertStore();
  const changed =
    history.changed ||
    !!queue.pendingUploads.length ||
    item?.name !== project.design.components.find((c) => c.id === item?.id)?.name;
  useEffect(() => {
    if (!item || !changed) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [item, changed]);
  function open(master: Master) {
    history.load({ sections: [structuredClone(master.root)] });
    setItem(master);
  }
  function close() {
    queue.setPendingUploads([]);
    setItem(undefined);
  }
  async function cancel() {
    if (
      saving ||
      (changed &&
        !(await showConfirm(vi ? 'Bỏ thay đổi của bản gốc?' : 'Discard edits to the main component?')))
    )
      return;
    close();
  }
  async function save() {
    if (!item || saving) return;
    if (history.draftLayout.sections.length !== 1 || !item.name.trim()) {
      showAlert(
        vi
          ? 'Đặt tên và giữ đúng một khối gốc. Hãy nhóm các khối bằng Section.'
          : 'Name the component and use exactly one root block. Group elements in a Section.',
        'error',
      );
      return;
    }
    try {
      setSaving(true);
      const saved = await resolveUploads(history.draftLayout, queue.pendingUploads);
      const components = project.design.components.map((c) =>
        c.id === item.id ? { ...item, name: item.name.trim(), root: saved.sections[0] } : c,
      );
      if (await project.write(false, { ...project.design, components })) {
        close();
        showAlert(
          vi
            ? 'Đã lưu vào nháp thiết kế. Xuất bản thiết kế để áp dụng cho mọi trang.'
            : 'Design draft saved. Publish the design to update all pages.',
          'success',
        );
      }
    } catch (err) {
      showAlert(formError(err).message, 'error');
    } finally {
      setSaving(false);
    }
  }
  return {
    item,
    open,
    cancel,
    save,
    saving,
    history,
    queue,
    rename: (name: string) => item && setItem({ ...item, name }),
  };
}
