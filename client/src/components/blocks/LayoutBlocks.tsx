import { innerLayoutStyles } from '@cms/layout-core/compiler';
import { Grid2X2, Minus, PanelTopDashed, UnfoldVertical } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = Record<string, unknown> & { children?: ReactNode };

function SectionBlock({ children, label, ...props }: Props) {
  return (
    <section
      data-cms-layout
      aria-label={(typeof label === 'string' && label.trim()) || undefined}
      style={innerLayoutStyles('section', props)}
    >
      {children}
    </section>
  );
}
function GridBlock({ children, ...props }: Props) {
  return (
    <div data-cms-layout className="grid w-full min-w-0" style={innerLayoutStyles('grid', props)}>
      {children}
    </div>
  );
}
function SpacerBlock(props: Props) {
  return <div aria-hidden data-cms-layout style={innerLayoutStyles('spacer', props)} />;
}
function DividerBlock(props: Props) {
  return <hr data-cms-layout className="m-0 border-0" style={innerLayoutStyles('divider', props)} />;
}
export const layoutViews = {
  section: { component: SectionBlock, Icon: PanelTopDashed },
  grid: { component: GridBlock, Icon: Grid2X2 },
  spacer: { component: SpacerBlock, Icon: UnfoldVertical },
  divider: { component: DividerBlock, Icon: Minus },
};
