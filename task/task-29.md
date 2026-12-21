# Task 29 · Chốt M6 và triển khai M6.1

## Mục tiêu

Push M6 lên nhánh refactor hiện tại. Cập nhật [lộ trình](../docs/DEVELOPMENT_PLAN.md) và hoàn thiện mười phần của [Page Editor](../docs/M6_1_EDITOR.md).

## Thay đổi

| Mục | Triển khai |
| --- | --- |
| M6.1.1 | Thanh công cụ, bảng hai bên, trạng thái nháp và chọn chiều rộng canvas. |
| M6.1.2 | Cây lớp, thu gọn, đổi tên neo, kéo thả, khóa và ẩn trong phiên. |
| M6.1.3 | Chèn block và mẫu qua tìm kiếm, bộ lọc và xem trước. |
| M6.1.4 | Zoom tại con trỏ, kéo, thu vừa và căn giữa. |
| M6.1.5 | Đồng bộ hover, viền và nhãn block theo ID. |
| M6.1.6 | Đường dẫn chọn lớp cha từ canvas. |
| M6.1.7 | Menu chuột phải trong cây và trên canvas. |
| M6.1.8 | Phím tắt, bộ nhớ sao chép chung, nhân đôi, xử lý chọn nhiều và lịch sử. |
| M6.1.9 | Nhóm thuộc tính, tìm kiếm và nhận diện Binding. |
| M6.1.10 | Chỉ báo vị trí thả theo trục, xử lý thả vào nhóm, giữ quy tắc ô lưới và dữ liệu động. |

## Trạng thái bàn giao

- Đã rà danh sách stage và `git diff --cached --check` cho M6. Đã push [d55dbe6](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/d55dbe6061b1e3a048b93204d7b6ff1a0228ff28) và đối chiếu SHA với `origin/codex/refactor-posttype-post`. Kết quả thử M6 ở [task 28](task-28.md).
- M6.1 và roadmap nằm trong thư mục làm việc, chưa commit. Đã rà tĩnh điểm nối giữa editor, context và cây block. Theo yêu cầu của người dùng, chưa chạy build, lint, kiểm thử hay mở trình duyệt cho M6.1. Không thay đổi API, MongoDB, cấu hình môi trường hay triển khai website.
- Khóa và ẩn là công cụ chỉnh sửa theo phiên. Tên lớp dùng neo hiện có. M6.2 sẽ bổ sung CSS theo breakpoint. Khi thử thủ công, lưu ý các thao tác trong hàng và cột ở nhiều mức zoom, chọn nhiều và hủy nháp của mẫu M6.
