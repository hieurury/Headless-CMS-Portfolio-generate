# Hướng dẫn làm việc với Headless CMS

Trao đổi với người dùng bằng tiếng Việt. Giữ tên lớp, hàm và thông báo API theo quy ước của mã nguồn xung quanh.

## Khi nhận việc

1. Xem `git status -sb` và `git log -5 --oneline`. Giữ các thay đổi sẵn có của người dùng. Với phiên Cloud, kiểm tra nhánh đã chứa code cần tiếp tục.
2. Khi tiếp tục refactor, đọc [tiến độ](docs/PROGRESS.md) rồi mở đúng giai đoạn trong [kế hoạch](docs/REFACTOR_PLAN.md). Nếu Git và tài liệu khác nhau, đối chiếu code trước khi quyết định bước tiếp.
3. Khi cần hiểu dữ liệu, môi trường hoặc vị trí code, xem [bối cảnh dự án](docs/PROJECT_CONTEXT.md). Khi đổi dependency, quyền sở hữu hoặc truy vấn public, xem [kiến trúc](docs/ARCHITECTURE.md) và các nơi gọi thực tế.
4. Chia công việc thành các thay đổi nhỏ có thể review độc lập. Thực hiện trọn phạm vi được giao. Roadmap ghi thứ tự dự kiến, không tự động mở rộng phạm vi task.

## Khi sửa code

- Trong đợt refactor, giữ nguyên route, DTO, response, mã lỗi, quyền truy cập, schema, index, định dạng layout và giao diện. Ghi vấn đề phát hiện vào [technical debt](docs/TECHNICAL_DEBT.md) để tách thay đổi nghiệp vụ khỏi refactor.
- Để module sở hữu dữ liệu quản lý các thao tác ghi. Dùng provider mà module đó export khi cần gọi từ module khác. Kiểm tra cả nơi đăng ký model phục vụ `populate`.
- Tránh đưa giá trị secret, file môi trường cá nhân hoặc log chứa thông tin xác thực vào Git và tài liệu.
- Tôn trọng yêu cầu kiểm thử của từng task. Khi người dùng bỏ qua build và test, rà diff, import, provider, query và tương thích API rồi ghi rõ những gì chưa chạy.
- Khi kiểm tra tích hợp, dùng dịch vụ thật đã được cấu hình. Không thêm mock hoặc dịch vụ giả lập. Nếu thiếu cấu hình, ghi rõ phần chưa kiểm chứng. Phân biệt kết quả kiểm tra hàm thuần và mốc dữ liệu mẫu M0 với kết quả tích hợp thật.

## Khi bàn giao

- Sau mỗi công việc hoàn thành, tạo một file mới trong `task/` theo mẫu `task-<số>.md`. Lấy số nguyên lớn nhất đã có cộng một, bắt đầu từ 1, không ghi đè nhật ký cũ. Ghi mục tiêu, thay đổi chính, kết quả kiểm tra thực tế, giới hạn và việc tiếp theo. Mỗi phase độc lập có một file riêng. Dẫn đến file đó từ [tiến độ](docs/PROGRESS.md).
- Sau mỗi giai đoạn, cập nhật [PROGRESS.md](docs/PROGRESS.md) với thay đổi, việc còn lại và mức xác minh thực tế. Cập nhật [ARCHITECTURE.md](docs/ARCHITECTURE.md) nếu quan hệ giữa các module thay đổi.
- Trước khi commit, xem danh sách file đã stage và `git diff --cached --check`. Khi được yêu cầu push, dùng đúng branch được chỉ định và đối chiếu SHA trên remote. Tạo nhánh mới với tiền tố `codex/` nếu cần.
- Push vào `main` có thể kích hoạt triển khai Cloud Run. Để việc merge, deploy và migration cho yêu cầu riêng.
