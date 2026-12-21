import { useCallback, useEffect, useState } from 'react';

interface InsertionTarget {
  parentId: string | null;
  index?: number;
}

// At most one modal destination can be active, even if two cell events arrive in sequence.
export function useInsertionTarget() {
  const [target, setTarget] = useState<InsertionTarget | null>(null);
  const openAddPanel = useCallback((parentId: string | null = null) => setTarget({ parentId }), []);
  const closeAddPanel = useCallback(() => setTarget(null), []);

  useEffect(() => {
    const handlers: Record<string, EventListener> = {
      'cms:fillColCell': (event) => {
        const { columnsId, cellIndex } = (event as CustomEvent<{ columnsId: string; cellIndex: number }>)
          .detail;
        setTarget({ parentId: columnsId, index: cellIndex });
      },
      'cms:fillRowCell': (event) => {
        const { rowId, cellIndex } = (event as CustomEvent<{ rowId: string; cellIndex: number }>).detail;
        setTarget({ parentId: rowId, index: cellIndex });
      },
      'cms:fillFlexCell': (event) => {
        const { flexId, cellIndex } = (event as CustomEvent<{ flexId: string; cellIndex: number }>).detail;
        setTarget({ parentId: flexId, index: cellIndex });
      },
      'cms:fillEmptySlot': (event) => openAddPanel((event as CustomEvent<{ slotId: string }>).detail.slotId),
    };
    for (const [name, handler] of Object.entries(handlers)) window.addEventListener(name, handler);
    return () => {
      for (const [name, handler] of Object.entries(handlers)) window.removeEventListener(name, handler);
    };
  }, [openAddPanel]);

  return { target, openAddPanel, closeAddPanel };
}
