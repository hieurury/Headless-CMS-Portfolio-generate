import { LogicRuntime } from '../../features/logic/LogicRuntime';
import { FormDestination, FormErrors, type Destination } from '../../features/forms/runtime';
import { RuntimeForm } from '../../features/forms/RuntimeForm';
import { LogicContext } from '../../features/logic/runtime';
import type { Scalar } from '@cms/layout-core/logic';
import { ListScope, type LoadList } from '../../features/dynamic/ListScope';
import { PlacedControl, VisitorList } from '../../features/dynamic/VisitorList';
import type { LayoutSection, PageLayout } from '../types/layout.types';
import { componentRegistry } from '../registry/ComponentRegistry';
import { flexChildBox, flexLayout, gridLayout, layoutPaint } from './geometry';
import { useContext, useMemo } from 'react';
import { FrameContext, useComponentProps } from './responsive';
import { compileLayoutCss } from '@cms/layout-core/compiler';

function childrenOf(section: LayoutSection) {
  return section.children?.map((child) => child && <RuntimeSection key={child.id} section={child} />);
}

export function RuntimeSection({ section, inFlex }: { section: LayoutSection; inFlex?: boolean }) {
  const runtime = useContext(LogicContext);
  if (runtime?.state.hidden.has(section.id)) return null;
  const box = inFlex ? flexChildBox({}) : {};
  const { type, children } = section;
  const id = section.name || section.id;
  if (type === '_empty' || type === '_colpad') return null;
  if (type === 'list-control') return <PlacedControl section={section} />;
  if (type === '_list')
    return (
      <VisitorList
        id={section.id}
        render={(row) => <RuntimeSection key={row.id} section={row} inFlex={inFlex} />}
      />
    );
  if (type === '_column') return <>{childrenOf(section)}</>;
  if (type === 'columns' || type === 'rows') {
    const { count, template, alignX, alignY, gap } = gridLayout(section);
    const columns = type === 'columns';
    return (
      <div
        id={id}
        data-cms-style={section.styleId ?? section.id}
        style={{
          display: 'grid',
          ...(columns ? { gridTemplateColumns: template } : { gridTemplateRows: template, height: '100%' }),
          gap,
          justifyItems: alignX,
          alignItems: alignY,
          width: '100%',
          ...layoutPaint(section),
          ...box,
        }}
      >
        {Array.from({ length: Math.max(count, children?.length ?? 0) }, (_, i) => {
          const child = children?.[i];
          // Keep the cell's position even if an earlier slot is empty.
          return (
            <div
              key={child?.id ?? i}
              style={{
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {child && <RuntimeSection section={child} />}
            </div>
          );
        })}
      </div>
    );
  }
  if (type === 'flex')
    return (
      <div
        id={id}
        data-cms-style={section.styleId ?? section.id}
        style={{ ...flexLayout(section), ...layoutPaint(section), ...box }}
      >
        {children?.map(
          (child) =>
            child &&
            child.type !== '_empty' &&
            child.type !== '_colpad' && <RuntimeSection key={child.id} section={child} inFlex />,
        )}
      </div>
    );
  return <RegistrySection section={section} id={id} box={box} />;
}

function RegistrySection({
  section,
  id,
  box,
}: {
  section: LayoutSection;
  id: string;
  box: React.CSSProperties;
}) {
  const props = useComponentProps(section);
  const form = useContext(FormErrors);
  const type = section.type;
  const runtime = useContext(LogicContext);
  const event = runtime?.events.get(section.id);
  const value = runtime?.state.text.get(section.id);
  const override =
    value === undefined ? {} : { [type === 'button' || type === 'link' ? 'label' : 'text']: value };
  const Component = componentRegistry.resolve(type);
  if (type === 'form')
    return (
      <div
        id={id}
        data-cms-style={section.styleId ?? section.id}
        style={{ width: '100%', minWidth: 0, ...box }}
      >
        <RuntimeForm section={section}>{childrenOf(section)}</RuntimeForm>
      </div>
    );
  if (!Component) return import.meta.env.DEV ? <div>Unknown block type {type}</div> : null;
  return (
    <div
      id={id}
      onClickCapture={
        event === 'click'
          ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              runtime?.dispatch({ trigger: 'click', blockId: section.id });
            }
          : undefined
      }
      data-cms-style={section.styleId ?? section.id}
      style={{ width: '100%', height: '100%', minWidth: 0, ...box }}
    >
      {/* Persisted props must never enable editor controls. */}
      <Component
        {...(form && componentRegistry.getEntry(type)?.defaultProps)}
        {...props}
        {...override}
        fieldError={form && typeof props.name === 'string' ? form.errors[props.name] : undefined}
        onLogicChange={
          event === 'change' || form
            ? (value: Scalar) => {
                if (typeof props.name === 'string') form?.clear(props.name);
                if (event === 'change')
                  runtime?.dispatch({
                    trigger: 'change',
                    blockId: section.id,
                    value,
                  });
              }
            : undefined
        }
        sectionId={id}
        isEditing={false}
        onTableChange={undefined}
      >
        {childrenOf(section)}
      </Component>
    </div>
  );
}

export function PageRenderer({
  layout,
  destination,
  compiledCss,
  loadList,
  debugLogic = false,
  detached = false,
  className = '',
}: {
  layout: PageLayout;
  destination?: Destination;
  compiledCss?: string;
  loadList?: LoadList;
  debugLogic?: boolean;
  detached?: boolean;
  className?: string;
}) {
  const width = useContext(FrameContext);
  const viewport = width === null || detached ? width : 'container';
  const css = useMemo(
    () => (viewport === null || !layout?.sections?.length ? compiledCss : compileLayoutCss(layout, viewport)),
    [layout, viewport, compiledCss],
  );
  if (!layout?.sections?.length) return null;
  const content = (
    <div className={`page-renderer cms-runtime ${className}`}>
      {css && <style>{css}</style>}
      <FormDestination.Provider value={destination}>
        {layout.sections.map((section) => (
          <RuntimeSection section={section} key={section.id} />
        ))}
      </FormDestination.Provider>
    </div>
  );
  const page = layout.logic ? (
    <LogicRuntime key={JSON.stringify(layout.logic)} logic={layout.logic} debug={debugLogic}>
      {content}
    </LogicRuntime>
  ) : (
    content
  );
  return loadList ? (
    <ListScope layout={layout} load={loadList}>
      {page}
    </ListScope>
  ) : (
    page
  );
}
