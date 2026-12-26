import { useState } from 'react';
import { Archive, ArchiveRestore, Component, Pencil, Plus } from 'lucide-react';
import {
  instance,
  instanceType,
  instantiate,
  textFields,
  type Master,
  type TextOverride,
} from '@cms/layout-core/design';
import type { PageLayout, LayoutSection } from '../../core/types/layout.types';
import { Checkbox, Input, Select, Textarea } from '../../components/ui/fields';
import { Button } from '../../components/ui/primitives';
import { useEditorContext } from '../../core/context/EditorContext';
import { useUIStore } from '../../store/uiStore';
import { useAlertStore } from '../../store/alertStore';
import { findSectionById } from '../../core/utils/layoutUtils';
import type { DesignSession } from './useProjectDesign';
import { ThemeFields } from './ThemeFields';

const action =
  'inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 px-2 border border-[var(--color-border)] hover:bg-[var(--color-surface-2)] disabled:opacity-40';
const primary = 'w-full rounded-md py-2 bg-[var(--color-text)] text-[var(--color-bg)] disabled:opacity-40';
type Props = {
  project: DesignSession;
  layout: PageLayout;
  setHide: (key: 'hideHeader' | 'hideFooter', value: boolean) => void;
  insert: (node: LayoutSection) => void;
  replace: (node: LayoutSection) => void;
  open: (item: Master) => void;
};

function eligible(node: LayoutSection): boolean {
  return (
    !!node &&
    !node.query &&
    !node.bindings &&
    node.type !== instanceType &&
    (!node.children || node.children.every(eligible))
  );
}

export function DesignPanel({ project, insert, replace, open, layout, setHide }: Props) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { sections, selectedSectionId, containsLock, pendingUploads } = useEditorContext();
  const selected = selectedSectionId ? findSectionById(sections, selectedSectionId) : null;
  const { showConfirm, showAlert } = useAlertStore();
  const { design, state, busy, error, dirty, edit, write } = project;
  const [name, setName] = useState('');
  const [archive, setArchive] = useState(false);
  const slotOptions = [
    { value: '', label: vi ? 'Không dùng' : 'None' },
    ...design.components
      .filter((item) => !item.archived)
      .map((item) => ({ label: item.name, value: item.id })),
  ];
  const canCreate =
    selected &&
    selected.type !== '_empty' &&
    eligible(selected) &&
    !containsLock(selected.id) &&
    !pendingUploads.some((item) => findSectionById([selected], item.sectionId));
  function create() {
    if (!canCreate || !name.trim()) return;
    if (
      design.components.some((c) => !c.archived && c.name.trim().toLowerCase() === name.trim().toLowerCase())
    ) {
      showAlert(vi ? 'Tên thành phần đã được dùng' : 'Component name already in use', 'error');
      return;
    }
    const master = { id: crypto.randomUUID(), name: name.trim(), root: structuredClone(selected) };
    edit({ ...design, components: [...design.components, master] });
    replace(instance(selected.id, master.id, selected.name));
    setName('');
  }
  async function publish() {
    if (
      !(await showConfirm(
        vi
          ? 'Xuất bản thiết kế chung cho tất cả trang của dự án? Nội dung nháp của từng trang vẫn được giữ riêng.'
          : 'Publish the shared design on all project pages? Individual page drafts stay private.',
      ))
    )
      return;
    if (await write(true)) showAlert(vi ? 'Đã xuất bản thiết kế' : 'Design published', 'success');
  }
  async function reload() {
    if (
      !dirty ||
      (await showConfirm(
        vi
          ? 'Bỏ chỉnh sửa thiết kế chưa lưu và tải lại từ máy chủ?'
          : 'Discard unsaved design changes and reload?',
      ))
    )
      project.reload();
  }
  return (
    <div className="space-y-4 text-xs" inert={busy} aria-busy={busy}>
      <section className="space-y-2">
        <div className="flex items-center justify-between font-medium">
          <span>{vi ? 'Thiết kế dự án' : 'Project design'}</span>
          <span className="text-[var(--color-text-muted)]">
            {dirty
              ? vi
                ? 'Chưa lưu'
                : 'Unsaved'
              : state?.draft
                ? vi
                  ? 'Bản nháp'
                  : 'Draft'
                : 'v' + state?.revision}
          </span>
        </div>
        <Button className={action + ' w-full'} disabled={!dirty} onClick={() => void write(false)}>
          {vi ? 'Lưu nháp thiết kế' : 'Save design draft'}
        </Button>
        <Button className={primary} disabled={dirty || !state?.draft} onClick={() => void publish()}>
          {vi ? 'Xuất bản thiết kế' : 'Publish design'}
        </Button>
        <p className="leading-relaxed text-[var(--color-text-muted)]">
          {vi
            ? 'Lưu thiết kế trước khi lưu trang có liên kết mới. Xuất bản thiết kế sẽ cập nhật mọi trang đang dùng.'
            : 'Save the design before saving new links on a page. Publishing updates all linked pages.'}
        </p>
        {error && (
          <p role="alert" className="break-words">
            {error}
          </p>
        )}
        <Button onClick={() => void reload()} className="underline">
          {vi ? 'Tải lại thiết kế' : 'Reload design'}
        </Button>
      </section>
      <section className="border-t border-[var(--color-border)] pt-3 space-y-2">
        <h3 className="font-semibold flex items-center gap-1">
          <Component size={14} />
          {vi ? 'Thành phần chung' : 'Shared components'}
        </h3>
        {canCreate ? (
          <>
            <Input
              value={name}
              maxLength={80}
              placeholder={vi ? 'Tên thành phần' : 'Component name'}
              aria-label={vi ? 'Tên thành phần' : 'Component name'}
              onChange={(e) => setName(e.target.value)}
            />
            <Button className={action + ' w-full'} disabled={!name.trim()} onClick={create}>
              {vi ? 'Tạo và liên kết khối đã chọn' : 'Create and link selection'}
            </Button>
          </>
        ) : (
          <p className="text-[var(--color-text-muted)]">
            {vi
              ? 'Chọn một khối tĩnh đã mở khóa và lưu ảnh trước khi tạo.'
              : 'Select an unlocked static block and save pending images first.'}
          </p>
        )}
        {design.components
          .filter((item) => !!item.archived === archive)
          .map((item) => {
            const used = design.headerId === item.id || design.footerId === item.id;
            return (
              <div
                key={item.id}
                className="flex items-center gap-1 rounded-md border border-[var(--color-border)] p-1"
              >
                <span title={item.name} className="min-w-0 flex-1 truncate pl-1">
                  {item.name}
                </span>
                {!archive && (
                  <Button
                    title={vi ? 'Chèn vào cuối trang' : 'Insert at end of page'}
                    className="p-1"
                    onClick={() => insert(instance(crypto.randomUUID(), item.id))}
                  >
                    <Plus size={14} />
                  </Button>
                )}
                <Button
                  title={vi ? 'Sửa bản gốc' : 'Edit main component'}
                  className="p-1"
                  onClick={() => open(item)}
                >
                  <Pencil size={13} />
                </Button>
                <Button
                  title={
                    used
                      ? vi
                        ? 'Gỡ vị trí chung trước'
                        : 'Remove the assignment first'
                      : archive
                        ? vi
                          ? 'Khôi phục'
                          : 'Restore'
                        : vi
                          ? 'Lưu trữ, giữ liên kết cũ'
                          : 'Archive and keep links'
                  }
                  disabled={used}
                  className="p-1"
                  onClick={() =>
                    edit({
                      ...design,
                      components: design.components.map((c) =>
                        c.id === item.id ? { ...c, archived: !archive } : c,
                      ),
                    })
                  }
                >
                  {archive ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                </Button>
              </div>
            );
          })}
        {(archive || design.components.some((c) => c.archived)) && (
          <Button className="underline" onClick={() => setArchive(!archive)}>
            {archive ? (vi ? 'Đang dùng' : 'Active') : vi ? 'Đã lưu trữ' : 'Archived'}
          </Button>
        )}
      </section>
      <section className="space-y-2 border-t border-[var(--color-border)] pt-3">
        {(['headerId', 'footerId'] as const).map((key) => {
          const label = key === 'headerId' ? (vi ? 'Đầu trang' : 'Header') : vi ? 'Chân trang' : 'Footer';
          const flag = key === 'headerId' ? 'hideHeader' : 'hideFooter';
          const other = key === 'headerId' ? design.footerId : design.headerId;
          return (
            <div key={key} className="space-y-1">
              <div>{label}</div>
              <Select
                label={label}
                value={design[key] ?? ''}
                options={slotOptions.filter((o) => o.value !== other)}
                onValueChange={(id) => edit({ ...design, [key]: id || undefined })}
              />
              {(design[key] || layout[flag]) && (
                <label className="flex items-center gap-1.5 py-1">
                  <Checkbox
                    label={vi ? 'Ẩn trên trang này' : 'Hide on this page'}
                    checked={!!layout[flag]}
                    onCheckedChange={(value) => setHide(flag, value)}
                  />
                  {vi ? 'Ẩn tự động trên trang này' : 'Hide auto placement on this page'}
                </label>
              )}
            </div>
          );
        })}
        <p className="text-[var(--color-text-muted)]">
          {vi
            ? 'Tự thêm vào các trang chưa chèn thành phần này.'
            : 'Automatically included on pages without this component.'}
        </p>
      </section>
      <ThemeFields vi={vi} theme={design.theme} onChange={(theme) => edit({ ...design, theme })} />
    </div>
  );
}

export function InstanceFields({
  node,
  project,
  open,
  replace,
}: Pick<Props, 'project' | 'open' | 'replace'> & { node: LayoutSection }) {
  const vi = useUIStore((s) => s.language === 'vi');
  const { onPropsChange } = useEditorContext();
  const item = project.design.components.find((c) => c.id === node.props.componentId);
  if (!item)
    return (
      <p role="alert">
        {vi
          ? 'Liên kết không còn trong dự án. Hãy xóa khối hoặc hoàn tác.'
          : 'Component unavailable. Remove this reference or undo.'}
      </p>
    );
  const overrides = (node.props.overrides ?? []) as TextOverride[];
  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-medium break-words">{item.name}</h3>
      <Button className={primary} onClick={() => open(item)}>
        {vi ? 'Sửa bản gốc' : 'Edit main component'}
      </Button>
      <Button className={action + ' w-full'} onClick={() => replace(instantiate(item, node))}>
        {vi ? 'Tách thành khối độc lập' : 'Detach instance'}
      </Button>
      <p className="text-[var(--color-text-muted)]">
        {vi
          ? 'Chỉ thay đổi chữ cho bản này. Đặt lại để nhận cập nhật từ bản gốc.'
          : 'Text changes here are local. Reset a field to follow the main component.'}
      </p>
      {textFields(item.root).map(({ field, nodeId, label, value }) => {
        const matches = (o: TextOverride) => o.field === field && o.nodeId === nodeId;
        const local = overrides.find(matches);
        function update(text?: string) {
          const changes = overrides.filter((o) => !matches(o));
          if (text !== undefined) changes.push({ field, nodeId, value: text });
          onPropsChange(node.id, { overrides: changes });
        }
        return (
          <div key={nodeId + ':' + field} className="space-y-1">
            <div className="flex justify-between gap-2">
              <span>{label}</span>
              {local && (
                <Button className="underline" onClick={() => update()}>
                  {vi ? 'Đặt lại' : 'Reset'}
                </Button>
              )}
            </div>
            <Textarea
              rows={2}
              aria-label={label}
              maxLength={10000}
              value={local?.value ?? value}
              onChange={(e) => update(e.target.value)}
            />
          </div>
        );
      })}
    </div>
  );
}
