# Task 18 · M2 · Schema đệ quy và form nhập Entry

Mục tiêu là tạo object chứa mảng object, báo đúng vị trí dữ liệu sai và giữ nguyên giá trị khi mở lại. Xem [đặc tả và ví dụ M2](../docs/M2_SCHEMA_FORMS.md).

- Backend sinh ID cho từng trường, kiểm tra text, number, boolean, object, array, JSON và liên kết. Trả fieldPath khi dữ liệu sai. Kiểm tra đích của liên kết theo tài khoản và Collection khi ghi. PATCH giữ các khóa gốc chưa gửi và cho phép unset trường tùy chọn.
- Dashboard dùng React và Vite, nạp màn Collections khi truy cập. Có thể tạo schema rồi nhập và sửa Entry. Giữ form Blog cũ. Màn này được đưa vào M2 để sử dụng ngay phần sinh form. Kết nối Project vẫn thuộc M3.
- Build NestJS và client đạt. ESLint đạt cho các module backend đã sửa và thư mục Collections phía client. 26/26 ca HTTP đạt với JWT và MongoDB Docker trên database riêng. 4/4 ca hàm chuyển đổi form đạt với Node. Đối chiếu ví dụ trong tài liệu với validator, mức 6 báo lỗi tại profile.skills[1].level.

Chưa thao tác trên trình duyệt. Vite cảnh báo gói chính 3,61 MB sau minify. Form chỉ thay đổi dữ liệu, chưa chỉnh schema đã tạo hoặc xử lý xóa liên kết dây chuyền. Không đổi SSR, migration hay deploy. Tiếp theo là M3 về nguồn dữ liệu theo Project.
