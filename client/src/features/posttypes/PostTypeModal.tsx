import { useState } from 'react';
import { Settings, X, Plus, GripVertical, Loader2 } from 'lucide-react';
import { usePostStore } from '../posts/postStore';
import { formError } from '../collections/collection.service';

export function PostTypeModal({
  onCreated,
  close,
}: {
  onCreated: (id: string) => void;
  close: () => void;
}) {
  const createPostType = usePostStore((state) => state.createPostType);
  const [ptForm, setPtForm] = useState({ name: '', description: '' });
  const [ptFields, setPtFields] = useState<
    Array<{ name: string; label: string; type: string; options: string }>
  >([]);
  const [ptSaving, setPtSaving] = useState(false);
  const [ptError, setPtError] = useState<string | null>(null);

  const handleCreatePostType = async (e: React.FormEvent) => {
    e.preventDefault();
    setPtSaving(true);
    setPtError(null);
    try {
      const customFieldsSchema = ptFields.map((f) => ({
        name: f.name.trim().replace(/\s+/g, '_').toLowerCase(),
        label: f.label.trim(),
        type: f.type,
        options: f.options
          ? f.options
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
      }));
      const created = await createPostType({
        name: ptForm.name.trim(),
        description: ptForm.description.trim(),
        customFieldsSchema,
      });
      onCreated(created._id);
      close();
    } catch (err) {
      setPtError(formError(err).message);
    } finally {
      setPtSaving(false);
    }
  };

  const addPtField = () =>
    setPtFields((prev) => [...prev, { name: '', label: '', type: 'text', options: '' }]);

  const updatePtField = (i: number, key: string, val: string) =>
    setPtFields((prev) => prev.map((f, idx) => (idx === i ? { ...f, [key]: val } : f)));

  const removePtField = (i: number) => setPtFields((prev) => prev.filter((_, idx) => idx !== i));
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={() => close()}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-[var(--color-surface)] border border-[var(--color-border)] rounded p-6 shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
            <Settings size={16} /> New Post Type
          </h2>
          <button
            onClick={() => close()}
            className="p-1.5 rounded hover:bg-[var(--color-surface-2)] text-[var(--color-text-muted)] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {ptError && (
          <div className="mb-4 px-4 py-2.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            {ptError}
          </div>
        )}

        <form onSubmit={handleCreatePostType} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
              Name *
            </label>
            <input
              id="posttype-name"
              value={ptForm.name}
              onChange={(e) => setPtForm({ ...ptForm, name: e.target.value })}
              placeholder="e.g. Blog Post, Project, Product"
              required
              className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-xs"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-mono text-[var(--color-text-muted)] mb-1.5">
              Description (optional)
            </label>
            <input
              value={ptForm.description}
              onChange={(e) => setPtForm({ ...ptForm, description: e.target.value })}
              placeholder="Short description of this post type"
              className="h-10 w-full px-3 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all text-xs"
            />
          </div>

          {/* Custom Fields */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-mono text-[var(--color-text-muted)]">
                Custom Fields
              </label>
              <button
                type="button"
                onClick={addPtField}
                className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
              >
                <Plus size={13} /> Add Field
              </button>
            </div>

            {ptFields.length === 0 ? (
              <div
                onClick={addPtField}
                className="flex items-center justify-center py-6 rounded border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-faint)] hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-muted)] cursor-pointer transition-all gap-2"
              >
                <Plus size={13} /> Click to add a custom field
              </div>
            ) : (
              <div className="space-y-2">
                {ptFields.map((field, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-3 rounded border border-[var(--color-border)] bg-[var(--color-surface-2)]"
                  >
                    <GripVertical
                      size={14}
                      className="mt-2.5 text-[var(--color-text-faint)] shrink-0"
                    />
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <input
                        value={field.label}
                        onChange={(e) => updatePtField(i, 'label', e.target.value)}
                        placeholder="Label (e.g. Price)"
                        className="h-8 px-2.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-xs placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all"
                      />
                      <input
                        value={field.name}
                        onChange={(e) => updatePtField(i, 'name', e.target.value)}
                        placeholder="Key (e.g. price)"
                        className="h-8 px-2.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-xs placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all font-mono"
                      />
                      <select
                        value={field.type}
                        onChange={(e) => updatePtField(i, 'type', e.target.value)}
                        className="h-8 px-2.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-xs focus:outline-none focus:border-[var(--color-text)] transition-all cursor-pointer"
                      >
                        <option value="text">Text</option>
                        <option value="textarea">Textarea</option>
                        <option value="markdown">Markdown ✦</option>
                        <option value="number">Number</option>
                        <option value="url">URL</option>
                        <option value="date">Date</option>
                        <option value="select">Select</option>
                        <option value="image">Image ✦</option>
                      </select>
                      {field.type === 'select' ? (
                        <input
                          value={field.options}
                          onChange={(e) => updatePtField(i, 'options', e.target.value)}
                          placeholder="Options: A, B, C"
                          className="h-8 px-2.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] text-xs placeholder-[var(--color-text-faint)] focus:outline-none focus:border-[var(--color-text)] transition-all"
                        />
                      ) : (
                        <div className="h-8" />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removePtField(i)}
                      className="p-1.5 mt-0.5 rounded text-[var(--color-text-faint)] hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => close()}
              className="flex-1 h-10 rounded border border-[var(--color-border)] text-[var(--color-text)] font-medium text-xs transition-all hover:bg-[var(--color-surface-2)]"
            >
              Cancel
            </button>
            <button
              id="posttype-create-confirm"
              type="submit"
              disabled={ptSaving || !ptForm.name.trim()}
              className="flex-1 flex items-center justify-center gap-2 h-10 rounded border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)] font-semibold text-xs transition-all disabled:opacity-50 hover:opacity-85 shadow-sm"
            >
              {ptSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
