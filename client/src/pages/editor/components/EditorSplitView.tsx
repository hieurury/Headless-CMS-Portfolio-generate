import { useRef, useState, type ReactNode } from 'react';
import { Sparkles, X } from 'lucide-react';
import { HEADER_H } from './editorDimensions';

interface SplitViewProps {
  children: ReactNode;
  assistant: ReactNode;
  showAiPanel: boolean;
  onClose: () => void;
}

export function EditorSplitView({ children, assistant, showAiPanel, onClose }: SplitViewProps) {
  const [isAiDragging, setIsAiDragging] = useState(false);
  // aiPanelBasis: % of total body width the AI pane occupies
  // default 30% (7/3 ratio), min 20% (8/2), max 50% (5/5)
  const [aiPanelBasis, setAiPanelBasis] = useState(30);
  const aiDragRef = useRef<{ startX: number; startBasis: number; bodyWidth: number } | null>(null);
  const bodyRowRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      ref={bodyRowRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        display: 'grid',
        userSelect: isAiDragging ? 'none' : undefined,
        gridTemplateColumns: showAiPanel
          ? `minmax(0, ${100 - aiPanelBasis}fr) 6px minmax(0, ${aiPanelBasis}fr)`
          : 'minmax(0, 100fr) 0px minmax(0, 0fr)',
        transition: isAiDragging ? 'none' : 'grid-template-columns 0.25s ease',
        overflow: 'hidden',
        background: 'var(--color-bg)',
      }}
    >
      {children}
      {/* ══════════════════════════════════════════════════════════ */}
      {/* DIVIDER — drag handle between Editor and AI Panel         */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-bg)',
          touchAction: 'none',
          cursor: showAiPanel ? 'col-resize' : 'default',
          opacity: showAiPanel ? 1 : 0,
          pointerEvents: showAiPanel ? 'auto' : 'none',
          transition: 'opacity 0.25s ease',
          position: 'relative',
          zIndex: 10,
        }}
        onPointerDown={(event) => {
          const width = bodyRowRef.current?.getBoundingClientRect().width;
          if (!showAiPanel || !width || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          aiDragRef.current = { startX: event.clientX, startBasis: aiPanelBasis, bodyWidth: width };
          setIsAiDragging(true);
        }}
        onPointerMove={(event) => {
          const drag = aiDragRef.current;
          if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const delta = (100 * (drag.startX - event.clientX)) / drag.bodyWidth;
          setAiPanelBasis(Math.max(20, Math.min(50, drag.startBasis + delta)));
        }}
        onLostPointerCapture={() => {
          aiDragRef.current = null;
          setIsAiDragging(false);
        }}
      ></div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* COLUMN 2 — AI Panel (fully independent)                   */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div
        className="flex justify-end"
        style={{
          height: '100dvh',
          minWidth: 0,
          overflow: 'hidden',
          background: 'var(--color-surface)',
          opacity: showAiPanel ? 1 : 0,
          pointerEvents: showAiPanel ? 'auto' : 'none',
          transition: 'opacity 0.25s ease-out',
        }}
      >
        <div className="flex flex-col shrink-0 h-full" style={{ width: `${aiPanelBasis}vw` }}>
          {/* AI Panel Header — same height as Editor header */}
          <div
            className="shrink-0 flex items-center gap-3 px-4 border-b border-[var(--color-border)]"
            style={{ height: HEADER_H, background: 'var(--color-surface)' }}
          >
            <div className="w-6 h-6 rounded-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
              <Sparkles size={13} className="text-[var(--color-text-muted)]" />
            </div>
            <span className="text-sm font-semibold text-[var(--color-text)] flex-1 truncate">
              AI Assistant
            </span>
            <button
              onClick={onClose}
              title="Đóng AI panel"
              className="p-1.5 rounded-sm text-[var(--color-text-faint)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] transition-all shrink-0"
            >
              <X size={14} />
            </button>
          </div>

          {/* AI Panel Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4">{assistant}</div>
        </div>
      </div>
    </div>
  );
}
