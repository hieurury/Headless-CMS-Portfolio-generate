import { flexLayout } from '../geometry';
import type { LayoutSection } from '../../types/layout.types';
import _FlexEditGrid from './FlexEditGrid';

const FlexGridRenderer: React.FC<{
  section: LayoutSection;
  depth: number;
}> = ({ section, depth }) => {
  const flexStyle = flexLayout(section);
  // ── EDIT path ──────────────────────────────────────────────────────────
  return <_FlexEditGrid section={section} depth={depth} flexStyle={flexStyle} />;
};

export default FlexGridRenderer;
