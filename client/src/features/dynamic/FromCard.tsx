import { Checkbox, Input } from '../../components/ui';
import { useState } from 'react';
import type { LayoutSection } from '../../core/types/layout.types';
import { useUIStore } from '../../store/uiStore';
import { formError } from '../collections/collection.service';
import type { Project } from '../collections/projectSources';
import { configure, suggestFields } from './model';
import { createFromCard } from './service';

interface Props {
  root: LayoutSection;
  projectId: string;
  project: Project;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onApply: (root: LayoutSection) => void;
}
export function FromCard({ root, projectId, project, busy, setBusy, onApply }: Props) {
  const vi = useUIStore((s) => s.language) === 'vi';
  const [name, setName] = useState('');
  const [fields, setFields] = useState(() => suggestFields(root).map((f) => ({ ...f, selected: true })));
  const [confirmed, setConfirmed] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const [error, setError] = useState('');
  const chosen = fields.filter((f) => f.selected);
  const valid =
    !!name.trim() &&
    chosen.length > 0 &&
    chosen.length <= 200 &&
    chosen.every((f) => f.label.trim()) &&
    confirmed &&
    (project.mode !== 'legacy' || legacy);
  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      const { collectionId, assignments } = await createFromCard(
        projectId,
        project,
        name.trim(),
        chosen,
        legacy,
      );
      onApply(configure(root, { collectionId, mode: 'list', limit: 10, sort: 'newest' }, assignments));
    } catch (err) {
      setError(formError(err).message);
    } finally {
      setBusy(false);
    }
  };
  if (!fields.length)
    return (
      <p>
        {vi
          ? 'Hãy nhập nội dung văn bản hoặc chọn ảnh cho thẻ trước.'
          : 'First add text or an image to the card.'}
      </p>
    );
  return (
    <fieldset disabled={busy} className="dynamic-stack">
      <label>
        {vi ? 'Tên Collection' : 'Collection name'}
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <p>
        {vi
          ? 'Chọn các trường công khai. Nội dung gốc sẽ tạo thành bản ghi đầu tiên.'
          : 'Choose public fields. The original content will become the first entry.'}
      </p>
      {fields.map((field, i) => (
        <div key={field.key} className="dynamic-field">
          <label>
            <Checkbox
              label={field.key}
              checked={field.selected}
              onCheckedChange={(checked) => {
                setConfirmed(false);
                setFields(fields.map((item, j) => (i === j ? { ...item, selected: checked } : item)));
              }}
            />{' '}
            {field.key}
          </label>
          <Input
            disabled={!field.selected}
            aria-label={field.key}
            value={field.label}
            onChange={(e) =>
              setFields(fields.map((item, j) => (i === j ? { ...item, label: e.target.value } : item)))
            }
          />
          <p>{field.value}</p>
        </div>
      ))}
      {project.mode === 'legacy' && (
        <label className="dynamic-check">
          <Checkbox
            label={vi ? 'Chuyển nguồn' : 'Switch sources'}
            checked={legacy}
            onCheckedChange={setLegacy}
          />
          {vi
            ? 'Chuyển website cũ sang quản lý nguồn theo Project. Các bài Blog chưa cấp quyền sẽ không còn hiển thị.'
            : 'Switch this legacy site to explicit project sources. Unassigned blog posts will no longer appear.'}
        </label>
      )}
      <label className="dynamic-check">
        <Checkbox
          label={vi ? 'Xác nhận xuất bản' : 'Confirm publishing'}
          checked={confirmed}
          onCheckedChange={setConfirmed}
        />
        {vi
          ? 'Tôi đồng ý tạo Collection, công khai nguồn trên Project và xuất bản ngay một bản ghi. Hủy nháp trang sẽ không hủy các thay đổi dữ liệu này.'
          : 'Create the collection, enable public access for this project and publish one entry now. Discarding the page draft will not undo these changes.'}
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="dynamic-primary"
        disabled={!valid || busy}
        onClick={() => void submit()}
      >
        {vi ? 'Tạo và kết nối Collection' : 'Create and connect collection'}
      </button>
    </fieldset>
  );
}
