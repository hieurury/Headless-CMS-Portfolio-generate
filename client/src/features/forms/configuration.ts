import { formsOf } from '@cms/layout-core/forms';
import type { PageLayout } from '@cms/layout-core/layout';

const explanations: Record<string, string> = {
  'Invalid field name':
    'Tên trường cần bắt đầu bằng chữ cái, chỉ dùng chữ không dấu, số, gạch dưới hoặc gạch ngang. Tối đa 64 ký tự.',
  'Duplicate field name': 'Tên trường bị trùng. Hãy đặt tên khác.',
  'Invalid field label': 'Nhập nhãn trường, tối đa 200 ký tự.',
  'Invalid form name': 'Nhập tên biểu mẫu, tối đa 100 ký tự.',
  'Invalid submit label': 'Nhập nhãn nút gửi, tối đa 100 ký tự.',
  'Invalid success message': 'Nhập lời báo gửi thành công, tối đa 500 ký tự.',
  'Invalid error message': 'Nhập lời báo lỗi, tối đa 500 ký tự.',
  'Add options': 'Thêm từ 1 đến 100 lựa chọn.',
  'Duplicate options': 'Các lựa chọn phải có giá trị khác nhau.',
  'Invalid option label': 'Nhập nhãn lựa chọn, tối đa 200 ký tự.',
  'Invalid option value': 'Nhập giá trị lựa chọn, tối đa 200 ký tự.',
  'Remove spaces around option values': 'Bỏ khoảng trắng ở đầu và cuối giá trị lựa chọn.',
  'Invalid default value': 'Kiểm tra giá trị mặc định.',
  'Invalid input type': 'Chọn kiểu nhập được hỗ trợ.',
  'Invalid date limits': 'Kiểm tra khoảng ngày và định dạng YYYY-MM-DD.',
  'Invalid slider range': 'Kiểm tra giới hạn và bước của thanh trượt.',
  'Use 1–30 enabled fields per form': 'Mỗi biểu mẫu cần từ 1 đến 30 trường đang bật.',
  'Forms cannot be nested': 'Đưa biểu mẫu con ra ngoài biểu mẫu cha.',
  'Use up to 10 unique forms per page': 'Dùng tối đa 10 biểu mẫu với ID riêng trên mỗi trang.',
  'Use static blocks inside a form': 'Chỉ dùng khối tĩnh trong biểu mẫu.',
  'Place forms outside dynamic content': 'Đưa biểu mẫu ra ngoài nội dung động.',
};

export function formIssue(layout: PageLayout, vi: boolean) {
  try {
    formsOf(layout);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid form';
    if (!vi) return message;
    const [reason, ...detail] = message.split(' · ');
    return [explanations[reason] ?? 'Kiểm tra cấu hình biểu mẫu.', ...detail].join(' · ');
  }
}
