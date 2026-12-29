# M8.1 · Bộ UI dùng chung

Khi làm màn hình mới, tìm thành phần trong [UI](../client/src/components/ui), [layout](../client/src/components/layout) và [shared](../client/src/components/shared) trước. Ví dụ tích hợp nằm ở [Collections](../client/src/features/collections/CollectionsPage.tsx) và [hộp thư](../client/src/features/submissions/Inbox.tsx).

## Chọn thành phần

| Nhu cầu | Thành phần | Cách dùng |
| --- | --- | --- |
| Nút và liên kết | Button | Chọn variant `default`, `outline`, `ghost`, `link` hoặc `destructive`. Dùng `asChild` bọc Link khi chuyển trang. Chỉ dùng `type="submit"` cho nút gửi form. |
| Nhập liệu | Input, Textarea, Select, Combobox, SegmentedControl | Select cho danh sách ngắn, Combobox khi cần tìm, SegmentedControl khi chỉ có vài lựa chọn. Cung cấp nhãn VI/EN và giữ nguyên giá trị API. |
| Điều hướng dashboard | DashboardLayout, PageBreadcrumb, Sidebar, PageContainer, PageHeader | Trang truyền nhãn và đường dẫn. Sidebar nhận nhóm liên kết, trạng thái chọn và từ khóa bổ sung. Tên hiện tại nằm cuối breadcrumb. |
| Editor và website | Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage | Editor dùng nút chọn lớp và `aria-current="location"`. Website dùng đường dẫn công khai và màu của block. Không ghép router dashboard vào block. |
| Dữ liệu dạng bảng | DataTable | Truyền `label`, `rows`, `rowKey`, `columns`. Dùng ID làm khóa. Đặt liên kết hoặc nút trong ô để truy cập được bằng bàn phím. Cột thao tác cần tên dễ hiểu cho trình đọc màn hình. |
| Phản hồi | LoadingState, EmptyState, ErrorState | Phân biệt đang tải, danh sách rỗng và lỗi. Chỉ hiển thị danh sách rỗng sau khi API trả kết quả thành công. |
| Hộp thoại | Dialog, ConfirmDialog | Dialog cho form. ConfirmDialog cho quyết định như bỏ thay đổi và xóa. Khi mở, focus vào nút hủy. Khi đang xử lý, khóa cả hai nút và Escape. |

## Nguồn và cách mở rộng

Dự án tích hợp theo [hướng dẫn cài thủ công của shadcn/ui](https://ui.shadcn.com/docs/installation/manual). Mã của Button, Breadcrumb, Table và Alert Dialog được điều chỉnh từ registry `new-york-v4` theo token màu trong `client/src/theme.css`. Xem [giấy phép](../client/src/components/ui/LICENSE-shadcn.md). Cấu hình nằm trong [components.json](../client/components.json). Dùng `cn` từ `@/lib/utils` để gộp lớp Tailwind và xử lý lớp xung đột.

Giữ API của Input, Select, Combobox, Dialog và ScrollArea hiện có. Radix có thể tạo một select ẩn để đồng bộ giá trị với form. Menu nhìn thấy do Radix hiển thị. Nút cũ chưa truyền variant hay size vẫn giữ CSS của nơi gọi. Khi thêm biến thể, sửa `button-variants.ts` và dùng token của theme. Kiểm tra diff trước khi cập nhật từ registry để giữ nhãn, cơ chế portal và `data-editor-chrome`.

React và React DOM cùng phiên bản 19.2.6. Khi nâng, cập nhật cả cặp trong client, override React ở gốc và lockfile. Vite khử trùng lặp hai package này. Chạy `npm ci` ở gốc khi cài lại. Khởi động lại Vite sau khi đổi dependency.

## Kiểm tra lại

1. Chạy `node --test client/test/*.test.mjs` và `npm run build:client -- --mode development` ở gốc.
2. Với MongoDB Docker local, chạy `npm run test:manual`. Script in địa chỉ và thông tin đăng nhập tạm. Nhập `q` khi xong để xóa cơ sở dữ liệu của phiên.
3. Trong Collections, tạo một trường số, thêm Entry, sửa và tải lại. Trên màn hình hẹp, tìm Collection trong menu, chọn mục rồi kiểm tra breadcrumb và chiều rộng bảng.
4. Vào Nguồn dự án, kết nối một Collection, đổi quyền rồi chọn dự án khác. Thử Escape và xác nhận bỏ thay đổi. Lưu lại một lựa chọn, tải lại để kiểm tra.
5. Trong editor, chọn lớp con, chọn lớp cha qua breadcrumb rồi về Trang. Thêm block đường dẫn trang và biểu mẫu liên hệ, lưu nháp và xuất bản trong phiên kiểm thử. Gửi từ trang công khai. Trong hộp thư thử hủy xóa trước khi xóa thật.
6. Đổi ngôn ngữ và theme ở trang dự án. Kiểm tra các nút liên kết, Select, phím Enter và Escape.
