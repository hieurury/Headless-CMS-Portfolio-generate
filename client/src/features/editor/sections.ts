import type { LayoutSection } from '../../core/types/layout.types';
import { componentRegistry } from '../../core/registry/ComponentRegistry';
import { useUIStore } from '../../store/uiStore';

export function buildSection(type: string): LayoutSection {
  const entry = componentRegistry.getEntry(type);
  if (!entry) throw new Error('Unknown block type: ' + type);
  const section: LayoutSection = {
    id: `section-${type}-${crypto.randomUUID()}`,
    type,
    name: '',
    props: componentRegistry.getDefaultProps(type),
    children: entry.defaultChildren ? entry.defaultChildren() : [],
  };
  const vi = useUIStore.getState().language === 'vi';
  if (vi && entry.category === 'forms' && 'label' in section.props) {
    const labels: Record<string, string> = {
      'text-input': 'Văn bản',
      textarea: 'Lời nhắn',
      checkbox: 'Ô đánh dấu',
      'radio-group': 'Lựa chọn',
      select: 'Danh sách chọn',
      switch: 'Công tắc',
      slider: 'Giá trị',
      'date-picker': 'Ngày',
      label: 'Nhãn',
    };
    if (labels[type]) section.props.label = labels[type];
  }
  if (type === 'form') {
    if (vi)
      section.props = {
        name: 'Liên hệ',
        submitLabel: 'Gửi lời nhắn',
        successMessage: 'Cảm ơn bạn. Lời nhắn đã được gửi.',
        errorMessage: 'Chưa gửi được lời nhắn. Vui lòng thử lại.',
      };
    section.children = [
      { name: 'name', label: vi ? 'Họ tên' : 'Name', inputType: 'text' },
      { name: 'email', label: 'Email', inputType: 'email' },
      { name: 'message', label: vi ? 'Lời nhắn' : 'Message' },
    ].map((props) => {
      const field = buildSection(props.name === 'message' ? 'textarea' : 'text-input');
      field.props = { ...field.props, ...props, required: true };
      return field;
    });
  }
  return section;
}
