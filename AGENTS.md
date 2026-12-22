# Hướng dẫn làm việc với Headless CMS

Trao đổi với người dùng bằng tiếng Việt. Giữ tên lớp, hàm và thông báo API theo quy ước của mã nguồn xung quanh.

## Khi nhận việc

1. Xem `git status -sb` và `git log -5 --oneline`. Giữ các thay đổi sẵn có của người dùng. Với phiên Cloud, kiểm tra nhánh đã chứa code cần tiếp tục.
2. Khi tiếp tục refactor, đọc [tiến độ](docs/PROGRESS.md) rồi mở đúng giai đoạn trong [kế hoạch](docs/REFACTOR_PLAN.md). Nếu Git và tài liệu khác nhau, đối chiếu code trước khi quyết định bước tiếp.
3. Khi cần hiểu dữ liệu, môi trường hoặc vị trí code, xem [bối cảnh dự án](docs/PROJECT_CONTEXT.md). Khi đổi dependency, quyền sở hữu hoặc truy vấn public, xem [kiến trúc](docs/ARCHITECTURE.md) và các nơi gọi thực tế.
4. Chia công việc thành các thay đổi nhỏ có thể review độc lập. Thực hiện trọn phạm vi được giao. Roadmap ghi thứ tự dự kiến, không tự động mở rộng phạm vi task.

## Khi sửa code

- Cài dependency bằng `npm ci` một lần ở gốc, dùng duy nhất `package-lock.json` ở gốc. Thêm dependency frontend bằng `npm install <tên> -w client`. Import package nội bộ qua các mục `exports` như `@cms/layout-core/geometry`, không đi xuyên thư mục bằng `../../packages`. Đặt các import tương đối nội bộ trong chính package.

- Trong đợt refactor, giữ nguyên route, DTO, response, mã lỗi, quyền truy cập, schema, index, định dạng layout và giao diện. Ghi vấn đề phát hiện vào [technical debt](docs/TECHNICAL_DEBT.md) để tách thay đổi nghiệp vụ khỏi refactor.
- Để module sở hữu dữ liệu quản lý các thao tác ghi. Dùng provider mà module đó export khi cần gọi từ module khác. Kiểm tra cả nơi đăng ký model phục vụ `populate`.
- Tránh đưa giá trị secret, file môi trường cá nhân hoặc log chứa thông tin xác thực vào Git và tài liệu.
- Tôn trọng yêu cầu kiểm thử của từng task. Khi người dùng bỏ qua build và test, rà diff, import, provider, query và tương thích API rồi ghi rõ những gì chưa chạy.
- Khi kiểm tra tích hợp, dùng dịch vụ thật đã được cấu hình. Không thêm mock hoặc dịch vụ giả lập. Nếu thiếu cấu hình, ghi rõ phần chưa kiểm chứng. Phân biệt kết quả kiểm tra hàm thuần và mốc dữ liệu mẫu M0 với kết quả tích hợp thật.

## UI và layout

- Khi thêm hoặc sửa điều khiển trong dashboard và editor, dùng [bộ UI chung](client/src/components/ui) với Radix UI, Tailwind và token màu của theme. Đặt HTML native bên trong component dùng chung. Chọn Select cho danh sách ngắn, Combobox cho tìm kiếm, SegmentedControl cho nhóm ít lựa chọn. Giữ nhãn, focus bàn phím, Escape, VI/EN và chế độ sáng/tối.
- Dùng ScrollArea cho panel. Giới hạn CSS ẩn thanh cuộn trong canvas. Đánh dấu portal bằng `data-editor-chrome` và ngăn phím tắt chỉnh block khi menu hay hộp thoại đang mở. Không để CSS editor thay đổi giao diện website công khai.
- Dùng [layout-core](packages/layout-core) cho định nghĩa block, kiểu layout, validation, breakpoint và compiler. Không import mã backend vào client hoặc đưa React/NestJS vào package này. Khi quy tắc biên dịch thay đổi, cập nhật [STYLE_VERSION](packages/layout-core/version.ts) để tránh dùng CSS cũ. Xem [hướng dẫn kiểm tra](docs/M6_2_1_EDITOR_UI.md).

## Khi bàn giao

- Sau mỗi công việc hoàn thành, tạo một file mới trong `task/` theo mẫu `task-<số>.md`. Lấy số nguyên lớn nhất đã có cộng một, bắt đầu từ 1, không ghi đè nhật ký cũ. Ghi mục tiêu, thay đổi chính, kết quả kiểm tra thực tế, giới hạn và việc tiếp theo. Mỗi phase độc lập có một file riêng. Dẫn đến file đó từ [tiến độ](docs/PROGRESS.md).
- Sau mỗi giai đoạn, cập nhật [PROGRESS.md](docs/PROGRESS.md) với thay đổi, việc còn lại và mức xác minh thực tế. Cập nhật [ARCHITECTURE.md](docs/ARCHITECTURE.md) nếu quan hệ giữa các module thay đổi.
- Trước khi commit, xem danh sách file đã stage và `git diff --cached --check`. Khi được yêu cầu push, dùng đúng branch được chỉ định và đối chiếu SHA trên remote. Tạo nhánh mới với tiền tố `codex/` nếu cần.
- Push vào `main` có thể kích hoạt triển khai Cloud Run. Để việc merge, deploy và migration cho yêu cầu riêng.
