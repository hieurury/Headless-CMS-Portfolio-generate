import type { LayoutSection, PageLayout } from '../types/layout.types';
import { componentRegistry } from '../registry/ComponentRegistry';
import { flexLayout, gridLayout } from './geometry';

function childrenOf(section: LayoutSection) {
  return section.children?.map((child) => child && <RuntimeSection key={child.id} section={child} />);
}

export function RuntimeSection({ section }: { section: LayoutSection }) {
  const { type, children } = section;
  const id = section.name || section.id;
  if (type === '_empty' || type === '_colpad') return null;
  if (type === '_column') return <>{childrenOf(section)}</>;
  if (type === 'columns' || type === 'rows') {
    const { count, template, alignX, alignY, gap } = gridLayout(section);
    const columns = type === 'columns';
    return (
      <div
        id={id}
        style={{
          display: 'grid',
          ...(columns ? { gridTemplateColumns: template } : { gridTemplateRows: template, height: '100%' }),
          gap,
          justifyItems: alignX,
          alignItems: alignY,
          width: '100%',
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
      <div id={id} style={flexLayout(section)}>
        {children?.map(
          (child) =>
            child &&
            child.type !== '_empty' &&
            child.type !== '_colpad' && (
              <div key={child.id} style={{ flexShrink: 0 }}>
                <RuntimeSection section={child} />
              </div>
            ),
        )}
      </div>
    );
  const Component = componentRegistry.resolve(type);
  if (!Component) return import.meta.env.DEV ? <div>Unknown block type {type}</div> : null;
  return (
    <div id={id} style={{ width: '100%', height: '100%', minWidth: 0 }}>
      {/* Persisted props must never enable editor controls. */}
      <Component {...section.props} sectionId={id} isEditing={false} onTableChange={undefined}>
        {childrenOf(section)}
      </Component>
    </div>
  );
}

export function PageRenderer({ layout, className = '' }: { layout: PageLayout; className?: string }) {
  if (!layout?.sections?.length) return null;
  return (
    <div className={`page-renderer ${className}`}>
      {layout.sections.map((section) => (
        <RuntimeSection section={section} key={section.id} />
      ))}
    </div>
  );
}
