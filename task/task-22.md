# Task 22 · Kiểm tra M2 và M3 trên MongoDB Docker và dashboard

Mục tiêu là kiểm tra các chức năng thay đổi và để người dùng tự lặp lại từng bước. Xem [checklist M2 và M3](../docs/TEST_M2_M3.md). Chạy `npm.cmd run test:manual` để mở NestJS và Vite tại cổng 5187, đăng nhập bằng mật khẩu ngẫu nhiên của phiên. Lệnh dùng dữ liệu kiểm tra trong database MongoDB riêng, không thay đổi file môi trường.

- Build server và client đạt. 35/35 ca HTTP đạt, gồm ba ca mới cho tranh chấp phiên bản, đổi slug và quyền sửa Project, vòng đời xuất bản bản ghi custom. 8/8 ca hàm client và 45/45 ca hàm backend đạt.
- Đã thử trên Chrome chạy ẩn với tài khoản An. Tạo Collection và bản ghi, kiểm tra lỗi cấp độ và lưu lại 0, false. Tạo và sửa bài nháp, duyệt trường Blog, cấp quyền theo bài nổi bật và giá trị trường custom, thu hồi nguồn. Kiểm tra lại JSON public, Explore, sitemap và phản hồi 404 sau khi gỡ nguồn.
- Phiên thứ hai đăng nhập qua API cho cả hai tài khoản. An đọc Work 1 qua API quản lý được 200, Bình nhận 404. Đã dừng cả hai phiên bằng q và xác nhận xóa hai database tạm.
- Chưa thao tác tay toàn bộ checklist, chưa thử trình duyệt khác, chưa gọi Gemini, gửi email hay tải ảnh. Vite cảnh báo dung lượng bundle và React Router cảnh báo thiếu HydrateFallback khi tải trực tiếp. Không chuyển dữ liệu website thật, commit hay deploy.

Tiếp theo người dùng có thể thử các bước trong checklist, nhất là hai tab lưu quyền, màn hình tạo loại bài, Page và website mới.
