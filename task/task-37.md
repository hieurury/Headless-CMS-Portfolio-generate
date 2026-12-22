# Task 37 · Chuẩn hóa import qua npm Workspaces

## Mục tiêu và thay đổi

Giữ NestJS ở gốc, React trong `client/` và thư viện dùng chung trong `packages/layout-core/`. Thay 35 đường dẫn import hoặc export ở 26 file bằng tên `@cms/layout-core/...`. Cả hai ứng dụng khai báo dependency nội bộ. npm liên kết tới cùng thư mục và dùng một `package-lock.json` ở gốc.

Vite đọc TypeScript qua điều kiện `browser`. Node nạp JavaScript từ `packages/layout-core/dist/`. TypeScript project references biên dịch thư viện trước API. `tsc-watch` theo dõi cả hai khi chạy dev. Đã cập nhật Dockerfile, hướng dẫn và quy tắc cho agent. Ba thư mục build được Git bỏ qua.

## Sử dụng

Chạy `npm.cmd ci` từ gốc sau khi lấy code. Mở hai terminal ở gốc và chạy `npm.cmd run start:dev` và `npm.cmd run dev:client`. Khi chỉ cần build thư viện cho script Node, dùng `npm.cmd run build:core`. Xem [các bước thử editor](../docs/M6_2_1_EDITOR_UI.md).

## Xác minh và giới hạn

- Đã cài bằng npm, kiểm tra lockfile bằng `npm ci --dry-run --ignore-scripts`, đối chiếu liên kết hai workspace và nạp thành công chín mục exports qua Node.
- `npm run build` thành công. `npm run build:client -- --mode development` thành công với cấu hình development đang có. Vite cảnh báo có chunk trên 500 kB.
- Build client ở chế độ production dừng vì chưa cấp `VITE_API_URL` cho môi trường này. Không thay đổi env, không triển khai. Chưa chạy test chức năng, chế độ watch hay Docker.
- Gộp các thay đổi chưa đẩy trên nhánh refactor thành các commit về log Gemini, mã nguồn M6.2 và M6.2.1 với workspace, và tài liệu. Bước tiếp theo là kiểm tra thủ công editor trước M6.3.
