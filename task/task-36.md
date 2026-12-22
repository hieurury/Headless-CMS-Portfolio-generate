# Task 36 · Dọn bản build của backend

## Mục tiêu và thay đổi

Dọn `dist/` ở gốc repo vì đang có cả đầu ra cũ `main.js` và đầu ra mới `src/main.js`. Chuyển riêng thư mục build vào Thùng rác. Giữ nguyên source, `client/dist/`, cấu hình và package dùng chung.

## Xác minh và bước tiếp

Đã xác minh đường dẫn, loại file và trạng thái Git trước khi dọn. Sau khi dọn, `dist/` không còn, `src/main.ts` và `packages/layout-core/compiler.ts` vẫn còn. Chưa chạy build hoặc test. Nest sẽ tạo lại thư mục khi chạy dev hoặc build.

Tiếp tục giữ các định nghĩa layout, kiểm tra giá trị và compiler trong package chung. Giữ cấu hình bí mật và quyết định phân quyền ở backend. Có thể chuyển các import tương đối sang tên package khi chuẩn hóa workspace.
