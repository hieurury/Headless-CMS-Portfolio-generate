import { logicIssues } from '@cms/layout-core/logic';
import { formIssue } from '../forms/configuration';
import { useEditorContext } from '../../core/context/EditorContext';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  containsInstance,
  designLayout,
  instance,
  instantiate,
  type ProjectDesign,
} from '@cms/layout-core/design';
import type { PageLayout } from '../../core/types/layout.types';
import { PageRenderer } from '../../core/renderer/PageRenderer';
import { useUIStore } from '../../store/uiStore';
import { DynamicPreview } from '../dynamic/DynamicPreview';

export const DesignContext = createContext<ProjectDesign | undefined>(undefined);

export function InstanceView(props: Record<string, unknown>) {
  const design = useContext(DesignContext);
  const vi = useUIStore((s) => s.language === 'vi');
  const master = design?.components.find((c) => c.id === props.componentId);
  if (!master)
    return (
      <p role="alert" className="p-2 text-sm">
        {vi ? 'Không tìm thấy thành phần chung' : 'Missing shared component'}
      </p>
    );
  const ref = instance('view-' + props.sectionId, master.id);
  ref.props.overrides = props.overrides;
  return (
    <div inert={!!props.isEditing} className="min-w-0">
      <PageRenderer detached layout={{ sections: [instantiate(master, ref)] }} />
    </div>
  );
}

export function CanvasShell({ children, layout }: { children: ReactNode; layout: PageLayout }) {
  const design = useContext(DesignContext);
  const { sections } = useEditorContext();
  const slot = (id: string | undefined, position: string) => {
    const item = id && design?.components.find((c) => c.id === id);
    if (!item || containsInstance(sections, item.id)) return null;
    return (
      <div inert data-project-slot={position}>
        <PageRenderer
          detached
          layout={{ sections: [instantiate(item, instance('cms-global-' + position, item.id))] }}
        />
      </div>
    );
  };
  return (
    <>
      {!layout.hideHeader && slot(design?.headerId, 'header')}
      {children}
      {!layout.hideFooter && slot(design?.footerId, 'footer')}
    </>
  );
}

export function DesignPreview({ projectId, layout }: { projectId: string; layout: PageLayout }) {
  const design = useContext(DesignContext);
  const vi = useUIStore((s) => s.language === 'vi');
  const expanded = useMemo(() => {
    try {
      return designLayout(layout, design);
    } catch {
      return null;
    }
  }, [layout, design]);
  const [issue] = logicIssues(layout);
  const invalidForm = formIssue(layout, vi);
  if (invalidForm) return <p role="alert">{invalidForm}</p>;
  if (issue) return <p role="alert">{vi ? 'Kiểm tra Hành vi' : 'Check Logic'} · {issue}</p>;
  if (!expanded)
    return (
      <p role="alert">
        {vi
          ? 'Kiểm tra các liên kết thành phần và kích thước trang.'
          : 'Check shared references and page size.'}
      </p>
    );
  return <DynamicPreview projectId={projectId} layout={expanded} />;
}
