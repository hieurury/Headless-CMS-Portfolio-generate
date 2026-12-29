import { createContext } from 'react';
import type { FieldError } from '@cms/layout-core/forms';

export interface Destination {
  projectId: string;
  pageId: string;
}
export const FormDestination = createContext<Destination | undefined>(undefined);
export const FormErrors = createContext<{
  errors: Record<string, FieldError>;
  clear: (name: string) => void;
} | null>(null);

export const formStyle = 'mx-auto grid w-full max-w-2xl min-w-0 gap-4 px-5 py-6 wrap-anywhere';
export const submitStyle =
  'min-h-11 w-fit max-w-full rounded-md bg-[var(--color-text)] px-5 py-2 text-sm font-semibold text-[var(--color-bg)] wrap-anywhere enabled:hover:opacity-85 disabled:cursor-wait';

const messages: Record<FieldError, [string, string]> = {
  required: ['Vui lòng điền hoặc chọn trường này.', 'Complete this field.'],
  type: ['Kiểm tra định dạng.', 'Check the format.'],
  length: ['Nội dung vượt giới hạn ký tự.', 'This value is too long.'],
  email: ['Nhập địa chỉ email hợp lệ.', 'Enter a valid email address.'],
  url: ['Nhập đường dẫn bắt đầu bằng http:// hoặc https://.', 'Enter an HTTP or HTTPS URL.'],
  date: ['Ngày không hợp lệ.', 'Enter a valid date.'],
  option: ['Chọn một giá trị trong danh sách.', 'Choose an available option.'],
  range: ['Giá trị nằm ngoài phạm vi cho phép.', 'Choose a value in range.'],
  step: ['Chọn một mức hợp lệ.', 'Choose a valid step.'],
  unknown: ['Kiểm tra lại trường này.', 'Check this field.'],
};

export function fieldMessage(error: FieldError, vi: boolean) {
  return messages[error][vi ? 0 : 1];
}
