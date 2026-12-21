# Task 12 · Phase 12 và kiểm tra cuối

Đối chiếu [danh sách nợ kỹ thuật](../docs/TECHNICAL_DEBT.md) với nơi gọi hiện tại. Từng mục có bằng chứng, hướng xử lý riêng và điều kiện đóng. Đã ghi thêm độ lệch registry, kiểm tra biến khi phát hành và kích thước gói Vite.

## Kết quả

- TypeScript backend đạt với `tsc --noEmit --incremental false`. Nest build đạt với `npm run build`. Client qua `npm --prefix client run build` khi truyền VITE_API_URL đã khai báo cho local. Vite cảnh báo gói JS chính khoảng 3,61 MB sau minify.
- 45 kiểm tra hàm AI đạt trong ai.modification.spec.ts và layout-helpers.spec.ts. Sau khi bỏ bản sao logic cũ, ca tiêu đề lồng sâu được đối chiếu theo đúng giới hạn 35 ký tự của layout-map. Đây là kiểm tra code xử lý, không đo chất lượng nội dung do Gemini sinh.
- 15 ca M0 đã đạt trước thay đổi cấu hình. Không chạy lại bộ dữ liệu mẫu sau yêu cầu dùng dịch vụ thật. Kiểm tra kết nối thực được ghi trong [task 11](task-11.md).
- Chưa kiểm tra trình duyệt, thao tác kéo thả, vòng đời OTP, AI sinh layout hoàn chỉnh, upload và xóa file thật hay môi trường triển khai.

## Bàn giao

Ưu tiên TD-01 về quyền quản trị Post và TD-14 về trường dữ liệu public. Cả hai còn tồn tại. Chưa áp dụng migration hoặc thay đổi quyền trong đợt refactor.
