# Task 31 · Sửa TS2339 khi kiểm tra khoảng cách M6.2

## Mục tiêu và thay đổi

Sửa lỗi TypeScript tại `startsWith` và `slice` trong [validSpacing](../src/blocks/responsive.ts). Hàm kiểm tra độ dài CSS trả về boolean vì một chuỗi vẫn có thể sai định dạng. Kiểm tra kiểu chuỗi trực tiếp trước khi gọi `endsWith` cho độ dày viền. Giữ nguyên quy tắc margin và padding.

## Xác minh và bước tiếp theo

Kiểm tra kiểu bằng `tsc --noEmit` với `tsconfig.build.json` của backend và `client/tsconfig.app.json` của frontend đều kết thúc mã 0. Chưa chạy build hoặc kiểm thử chức năng. M6.2 còn ở local để người dùng thử giao diện.
