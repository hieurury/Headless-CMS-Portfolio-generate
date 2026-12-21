# Task 28 · M6 · Query, Binding, danh sách và trang chi tiết động

## Mục tiêu

Cho phép thiết kế một mẫu cho nhiều Entry, dùng được cả Collection có sẵn và thẻ tĩnh đã thiết kế. Giữ quyền chia sẻ theo Project của M3 và nháp Page của M5.

## Đã làm

- Thêm **Dữ liệu** trong editor để chọn mẫu, lọc, giới hạn, sắp xếp, nối trường, xem trước bằng Entry thật và gỡ liên kết. Giữ giá trị tĩnh và ID của block trong editor.
- Dùng chung [hợp đồng Query](../src/blocks/query.ts) giữa hai ứng dụng. [DynamicLayouts](../src/dynamic/dynamic-layouts.ts) dựng danh sách, liên kết và chi tiết từ dữ liệu được phép. Page lưu cấu hình đường dẫn chi tiết khi xuất bản. Metadata và sitemap đọc theo quyền hiện tại.
- Xử lý tạo Collection từ thẻ trong một transaction. Yêu cầu xác nhận công khai và kiểm tra revision. Xem [cách sử dụng và API](../docs/M6_DYNAMIC_CONTENT.md).

## Đã kiểm tra

- Nest build, Vite build và build image client với Docker Compose thành công. ESLint đạt trên các tệp kiểm tra thuộc luồng nội dung động. Vite vẫn cảnh báo gói chính khoảng 3,40 MB sau minify.
- 63/63 ca Jest backend, 19/19 ca Node client và 50/50 ca HTTP trên MongoDB Docker. [Ca M6](../test/m0/dynamic-pages.ts) kiểm tra quyền Blog, Collection tùy chỉnh, thu hồi nguồn, slug trùng, sitemap và hai giao dịch cạnh tranh tạo dữ liệu từ thẻ.
- Chrome với API và database riêng của `test:manual`. Đổi tiêu đề SEO, slug và bố cục Fluid trong nháp, xác minh trang cũ vẫn truy cập được. Tạo Collection từ thẻ “Dự án” rồi xuất bản. Dùng lại nguồn cho mẫu khác và hủy nháp, số thẻ trở về một. Xuất bản mẫu chi tiết theo ID, kiểm tra nội dung, tiêu đề và canonical. Đã dừng phiên và dọn database kiểm thử.

## Giới hạn và tiếp theo

- Xác nhận tạo Collection từ thẻ sẽ công khai dữ liệu độc lập với nháp Page. Hủy nháp không xóa Entry. Cần cấp lại quyền Blog khi chuyển website cũ sang quản lý nguồn tường minh.
- TD-19 ghi việc đọc toàn bộ phần dữ liệu được cấp trước khi lọc danh sách. Chưa đo trên Collection lớn. Chưa chạy dịch vụ AI, email, upload hay deploy.
- M5 đã push tại `22d515e`. M6 giữ trong thư mục làm việc để review. Mốc tiếp theo theo [kế hoạch](../docs/DEVELOPMENT_PLAN.md) là M7 về biến, sự kiện và hành động.
