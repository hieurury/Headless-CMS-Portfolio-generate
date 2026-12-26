import { CircleHelp, PanelsTopLeft } from 'lucide-react';
import { buildSection } from '../../features/editor/sections';
import type { LayoutSection } from '../types/layout.types';

function compose(type: string, children: LayoutSection[]) {
  return { ...buildSection(type), children };
}

function stack(children?: LayoutSection[]) {
  const node = children ? compose('flex', children) : buildSection('flex');
  return { ...node, props: { ...node.props, direction: 'column', align: 'stretch', wrap: 'nowrap' } };
}

export function stackPreset() {
  return stack();
}

// Presets expand into independent editable blocks. They have no runtime identity.
export function sectionLibrary(vi: boolean) {
  return [
    {
      id: 'faq-section',
      name: vi ? 'Câu hỏi thường gặp' : 'Frequently asked questions',
      description: vi ? 'Tiêu đề và danh sách câu trả lời thu gọn.' : 'Heading and expandable answers.',
      icon: <CircleHelp />,
      build: () => {
        const heading = buildSection('heading');
        heading.props.text = vi ? 'Câu hỏi thường gặp' : 'Frequently asked questions';
        return compose('section', [stack([heading, buildSection('accordion')])]);
      },
    },
    {
      id: 'card-grid-section',
      name: vi ? 'Lưới thẻ' : 'Card grid',
      description: vi
        ? 'Ba thẻ độc lập, mỗi thẻ gồm tiêu đề, mô tả và liên kết.'
        : 'Three editable cards with a heading, description and link.',
      icon: <PanelsTopLeft />,
      build: () => {
        const grid = compose(
          'grid',
          Array.from({ length: 3 }, () =>
            stack([buildSection('heading'), buildSection('description'), buildSection('link')]),
          ),
        );
        grid.responsive = { tablet: { tracks: '2' }, mobile: { tracks: '1' } };
        return compose('section', [grid]);
      },
    },
  ];
}
