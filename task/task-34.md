# Task 34 · Package layout-core

## Mục tiêu và thay đổi

Tách hợp đồng layout khỏi source NestJS để frontend và backend đọc cùng kiểu dữ liệu. [Package riêng](../packages/layout-core) chứa 13 định nghĩa, catalog, quy tắc lồng block, kiểu truy vấn, layout, breakpoint, kiểm tra giá trị và phép tính lưới. NestJS, AI, registry, editor và renderer dùng các entry TypeScript của package qua đường dẫn tương đối. Cập nhật các import kiểm thử liên quan.

Điều chỉnh Vite, Dockerfile và TypeScript để đóng gói được source dùng chung. Entry sau khi build backend là `dist/src/main`. Script production đã đổi theo. Không có bước cài riêng cho package hay thay đổi env.

## Xác minh và bước tiếp

Cả hai ứng dụng qua `tsc --noEmit`. Đã rà đường dẫn, script start, phạm vi Vite và Docker context. Chưa build, chạy Docker, test hoặc triển khai. Khởi động lại NestJS và Vite trước khi [kiểm tra thủ công](../docs/M6_2_1_EDITOR_UI.md).
