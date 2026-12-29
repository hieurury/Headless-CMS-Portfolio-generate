# M8.2 · Điều hướng chung cho dashboard

Mở Dự án, chọn Collections rồi chọn Tạo Collection. Thanh trên, thanh bên, đường dẫn và vị trí tiêu đề giữ nguyên. Vùng nội dung và nhóm liên kết theo ngữ cảnh thay đổi.

## Bản thiết kế

Ba khung trong cùng tệp Figma được tạo trước phần triển khai giao diện. Mỗi khung có lớp chữ Inter, biểu tượng và nội dung chỉnh sửa được.

- [01 · Dự án](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw/?node-id=7-438)
- [02 · Collections](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw/?node-id=7-526)
- [03 · Tạo Collection](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw/?node-id=7-636)

Figma Starter hết lượt công cụ sau khi tạo ba khung. Đã xác nhận cấu trúc và font qua API. Chưa kiểm tra ảnh kết xuất của cả ba khung, chưa bổ sung liên kết prototype và các biến thể mobile, thu gọn trên Figma. Các trạng thái này đã được triển khai và kiểm tra trên Chrome.

## Quyết định thiết kế

- [Webflow](https://help.webflow.com/hc/en-us/articles/33961237782163-Switch-between-Workspaces) đặt lối chuyển không gian làm việc bên trái. CMS giữ nhóm Dự án, Collections và Media ở cùng vị trí.
- [Framer](https://www.framer.com/help/articles/organizations-workspaces-and-folders/) phân cấp dự án và thư mục. CMS tách danh sách dự án, nguồn đọc dữ liệu và thư mục media theo màn hình đang mở.
- [Vercel](https://vercel.com/changelog/dashboard-navigation-redesign-rollout) duy trì điều hướng nhất quán giữa các cấp. CMS giữ breadcrumb thẳng hàng với tiêu đề ở mọi kích thước desktop.
- [Linear](https://linear.app/changelog/unpublished-collapsible-sidebar) cho phép thu gọn thanh bên. CMS nhớ lựa chọn này trên máy và dùng menu trượt trên điện thoại.

## Áp dụng trong mã

[DashboardLayout](../client/src/components/layout/DashboardLayout.tsx) cung cấp header 56 px, thanh bên cố định sát mép trái và PageContainer rộng tối đa 1200 px. Ở desktop, thanh bên rộng 236 hoặc 260 px, thu gọn còn 64 px. Dưới 768 px, người dùng mở menu bằng nút ở góc trái. Menu chỉ đóng khi chuyển trang thành công hoặc người dùng đóng nó.

| Khu vực | Ngữ cảnh bên trái |
| --- | --- |
| Dự án, trang chi tiết, phản hồi | Tìm và chuyển dự án theo tên hoặc slug |
| Collections, Blog, cấu trúc, bản ghi, nguồn dự án | Tìm và chọn Collection hoặc dự án cần cấp quyền |
| Media | Tất cả file, thư mục và tạo thư mục |

Khi thêm route quản lý, dùng PageHeader, truyền breadcrumb và khai báo mục đang chọn ở [dashboardNavigation.ts](../client/src/components/layout/dashboardNavigation.ts). Cập nhật [kiểm thử đường dẫn](../client/test/dashboard-navigation.test.mjs) tương ứng. Giữ Page Editor, preview và website công khai ngoài khung dashboard. Không đưa quyền truy cập vào logic chọn mục.

## Kiểm tra thủ công

Dùng `npm run test:manual` với MongoDB Docker riêng của dự án. Đăng nhập bằng thông tin tạm từ terminal. Nhập `q` khi xong.

1. Mở Dự án → Collections → Tạo Collection. Kiểm tra vị trí header, breadcrumb và tiêu đề. Tạo một trường rồi lưu.
2. Thu gọn thanh bên và tải lại. Chuyển sang Media, mở rộng thanh bên, tìm ảnh hoặc chọn thư mục.
3. Chuyển ngôn ngữ và theme. Kiểm tra menu tài khoản, tab dự án và hộp thư.
4. Ở chiều rộng 375 px, mở menu, tìm PORTFOLIO trong Nguồn dự án. Sửa quyền rồi chọn Media. Nhấn Escape để ở lại. Kiểm tra focus ở mục Media và thay đổi chưa bị mất. Thử lại và xác nhận bỏ thay đổi.
5. Lưu một lựa chọn quyền và tải lại. Mở trang chỉnh sửa bố cục và website công khai để kiểm tra khung dashboard không xuất hiện.
