# Task 64 · M8.2 Điều hướng dashboard

## Mục tiêu

Giữ người dùng định hướng được khi đi từ Dự án sang Collections, tạo Collection, đọc dữ liệu và quản lý nguồn dự án. Xem [tài liệu và ba khung Figma](../docs/M8_2_DASHBOARD_NAVIGATION.md).

## Thay đổi

- Tạo ba khung Figma trước khi triển khai. Giữ nguyên các khung M8. Tham khảo Webflow, Framer, Vercel và Linear.
- Tái sử dụng DashboardLayout, Sidebar, PageHeader, Button, ScrollArea và các trạng thái dùng chung. Menu tài khoản, menu di động và tab dự án dùng Radix. Ghi nhớ trạng thái thu gọn cùng tùy chọn theme và ngôn ngữ.
- Tích hợp cho Dự án, trang chi tiết, hộp thư, Collections, nguồn dự án, Blog và Media. Giữ Page Editor, website công khai và preview độc lập. Giữ nguyên API và dữ liệu.
- agy chuẩn bị song song ca kiểm thử phân loại route và kịch bản trình duyệt. Đã đối chiếu route với router trước khi tích hợp. Đã sửa lỗi mất focus khi người dùng hủy rời màn hình quyền từ menu di động.

## Xác minh

- Build backend và frontend development đạt. ESLint không báo lỗi hay cảnh báo trên các tệp TS/TSX thay đổi. Vite vẫn cảnh báo kích thước bundle.
- 165 kiểm thử client đạt, gồm 128 trường hợp đường dẫn. 100 kiểm thử backend và 75 ca HTTP với MongoDB Docker đạt.
- Chrome với Nest và MongoDB riêng. Tại 1366 px, header cao 56 px, sidebar bắt đầu ở x = 0, breadcrumb và tiêu đề ở x = 308 trên cả ba màn hình chính. Kiểm tra chiều rộng trang dự án ở 320, 375, 768, 820, 1024, 1280 và 1920 px không thấy tràn ngang.
- Đã thử tab dự án, mở hộp tạo Portfolio, chuyển dự án, tạo Collection có trường thật (201), mở form viết Blog, xem hộp thư, tìm và chọn thư mục Media, thu gọn rồi tải lại, chuyển VI/EN và sáng/tối, kiểm tra focus với Escape. Đã thử bỏ thay đổi và lưu quyền (200), tải lại đúng bản ghi API và trường team. Editor và website công khai không có sidebar dashboard. Đã đóng Chrome kiểm thử và xóa database tạm.

## Giới hạn và bước tiếp theo

Gói Figma Starter hết lượt sau ba khung desktop. Chưa xác minh ảnh kết xuất đầy đủ, thêm liên kết prototype hay biến thể mobile và thu gọn trong Figma. Đã kiểm tra các trạng thái đó ở ứng dụng thật. Chưa kiểm thử Safari, Firefox, tải ảnh Cloudinary hay triển khai production. M8.2 chưa commit hoặc push. Chưa bắt đầu M9.
