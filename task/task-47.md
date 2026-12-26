# Task 47 · M6.4 · Thiết kế dùng chung theo Project

## Mục tiêu

Dùng lại một thành phần trên nhiều Page, cho phép sửa chữ riêng ở từng vị trí và kiểm soát thời điểm cập nhật website.

## Thay đổi

- Thêm cấu trúc thiết kế, bản liên kết và cách tạo cây khối với ID riêng vào `@cms/layout-core/design`. Thêm màu theo theme và tăng STYLE_VERSION lên 3.
- Lưu bản nháp và bản công khai trên Portfolio. API giới hạn theo chủ sở hữu, kiểm tra revision và rà Page đang công khai trước khi xuất bản thiết kế. API public chỉ lấy các bản gốc cần dùng và theme đã xuất bản.
- Thêm tab Chung, chỉnh bản gốc trên canvas riêng, chèn, ghi đè chữ, đặt lại, tách và lưu trữ. Cho phép đặt Header và Footer tự động và ẩn riêng theo Page.
- agy làm song song phần ThemeFields. Đã rà và tích hợp với editor, Preview và trang công khai. Cập nhật kiến trúc, ERD, roadmap và [hướng dẫn M6.4](../docs/M6_4_GLOBAL_COMPONENTS.md).

## Kiểm tra và giới hạn

Đã build backend và frontend development thành công, rà diff và khoảng trắng. Vite cảnh báo tệp JS chính khoảng 3,64 MB sau khi thu gọn. Chưa chạy test tự động, kiểm thử MongoDB, kiểm tra giao diện trên trình duyệt hoặc build production cho M6.4. Thay đổi ở local.

Bản gốc hiện chỉ chứa khối tĩnh. Phạm vi áp dụng là các Page của Project. Trang chi tiết Blog cũ giữ cách hiển thị hiện tại.

## Tiếp theo

[Kiểm tra thủ công](../docs/M6_4_GLOBAL_COMPONENTS.md#tự-kiểm-tra) với hai trang, đặc biệt là lưu nháp, xuất bản, tách bản liên kết và xung đột giữa hai tab. Mốc tiếp theo theo roadmap là M6.5.
