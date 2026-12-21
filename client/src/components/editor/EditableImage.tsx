import { useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import { ImageBlock, ASPECT_RATIO_MAP, RADIUS_MAP, type ImageBlockProps } from '../blocks/ImageBlock';
import { MediaStoreDialog } from '../common/MediaStoreDialog';
import { useEditorContext } from '../../core/context/EditorContext';

export function EditableImage({ sectionId, ...props }: ImageBlockProps & { sectionId: string }) {
  const { pendingUploads, removePendingUpload, onPropsChange } = useEditorContext();
  const [open, setOpen] = useState(false);
  const pending = pendingUploads.find((p) => p.sectionId === sectionId && (p.fieldKey ?? 'url') === 'url');
  const activeUrl = pending ? pending.objectUrl : props.url;
  const { borderRadius = 'md', aspectRatio = 'auto' } = props;
  const ratioStyle = ASPECT_RATIO_MAP[aspectRatio];

  return (
    <div className="relative group w-full h-full">
      {activeUrl ? (
        <>
          <ImageBlock {...props} sectionId={sectionId} url={activeUrl} />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
            <button
              type="button"
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--color-surface)] hover:bg-[var(--color-surface-2)] text-[var(--color-text)] border border-[var(--color-border)] text-xs font-medium backdrop-blur-sm shadow-md"
              onClick={() => setOpen(true)}
            >
              <Upload size={14} /> Thay đổi ảnh
            </button>
          </div>
        </>
      ) : (
        <div
          onClick={() => setOpen(true)}
          className={`
            w-full flex flex-col items-center justify-center gap-2 border-2 border-dashed
            border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-500/60 hover:bg-indigo-500/5
            ${RADIUS_MAP[borderRadius]} transition-all
            cursor-pointer
          `}
          style={{
            aspectRatio: ratioStyle !== 'auto' ? ratioStyle : undefined,
            minHeight: '120px',
          }}
        >
          <ImageIcon size={32} className="text-[var(--color-text-faint)]" />
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Chọn ảnh từ Kho Media</p>
        </div>
      )}
      <MediaStoreDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        onSelectImage={(url) => {
          setOpen(false);
          if (pending) removePendingUpload(sectionId, pending.fieldKey);
          onPropsChange(sectionId, { url });
        }}
        currentUrl={props.url}
      />
    </div>
  );
}
