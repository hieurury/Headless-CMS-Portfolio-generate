# Task 21 · M3 · Project, Page và quyền đọc nguồn dữ liệu

Đã triển khai [đặc tả M3](../docs/M3_PROJECT_SOURCES.md) và cập nhật [ERD](../docs/ARCHITECTURE.md#erd-hien-tai). Giữ NestJS, React và Vite. Project và Page dùng dữ liệu Portfolio và Page hiện có. ProjectDataSource lưu trong sourcePolicy trên Portfolio, thay quyền theo phiên bản. Website cũ cần xác nhận trước khi đổi chế độ. Website mới không nhận nguồn tự động.

- Dashboard có Quản lý Blog và Nguồn dữ liệu Project. Form custom cho phép đổi trạng thái. Cấp quyền theo từng bản ghi, bài nổi bật, toàn bộ bản đã xuất bản hoặc giá trị trường custom đã duyệt. Gỡ kết nối giữ dữ liệu gốc.
- Kiểm tra quyền trên API công khai, lọc đến trường con trong mảng object, kết hợp quyền Blog toàn tài khoản và từng Project. Đã xử lý TD-02 và TD-03 bằng phạm vi Blog dùng chung cho hub, chi tiết, sitemap, Explore và metadata.
- NestJS và Vite build đạt. Vite còn cảnh báo bundle chính 3,61 MB. ESLint đạt trên các file nghiệp vụ backend đã rà và nhóm Collections, PublicFields, PostTypeModal. 32/32 ca HTTP đạt trên NestJS và MongoDB Docker thật với JWT, dữ liệu kiểm tra trong database riêng. 8/8 ca hàm chuyển đổi phía client đạt. Đã kiểm tra quyền chéo, xung đột phiên bản, thu hồi nguồn, hai website có quyền khác nhau, điều kiện false và 0, CRUD Page qua hai API.

Chưa chạy thao tác giao diện trên trình duyệt, chưa kiểm kê hay chuyển dữ liệu người dùng, chưa render Mermaid. Entry custom chưa tự sinh trang. M6 xử lý Query và Binding. TD-08 về tăng view khi đọc metadata và TD-09 về số truy vấn vẫn mở. Mốc tiếp theo là M4 về block và editor.
