# Task 26 · Hoàn thiện M4 và xác định phạm vi phiên bản

Mục tiêu là tách các phần còn dồn trong PageEditorPage và catalog, để block hiển thị độc lập với EditorContext. Xem [đặc tả M4](../docs/M4_BLOCKS_EDITOR.md).

- Tách toolbar, sidebar, viewport và khung AI. PageEditorPage còn 485 dòng so với 1.191 dòng sau [task 25](task-25.md). Mỗi trang có một phiên chỉnh sửa riêng. Tách phím tắt, vị trí chèn, lưu trang và hàng đợi upload. Dùng uploadService hiện có.
- Tách 13 file định nghĩa block, quy tắc lồng block và kiểu dùng chung. Cập nhật danh sách file cho Docker. Trang công khai và preview không cần EditorProvider. Gỡ yêu cầu lấy ảnh thay thế từ placehold.co khi URL ảnh lỗi.
- Đã rà luồng lưu và đọc layout, import, quy tắc chèn, các nơi gọi provider và quyền của Project. Kiểm tra tĩnh TypeScript `--noEmit` cho client và backend đạt. Theo yêu cầu, không chạy lại bộ test, kiểm tra trình duyệt hoặc build Docker ở lần tách này. Số ca trong task 25 thuộc phiên bản trước đó.
- [M5 được hoãn](../docs/DEVELOPMENT_PLAN.md#pham-vi-m5). Không thêm lưu trữ Undo/Redo, draft, revision hay release. Lưu trên trang đã công khai vẫn cập nhật nội dung của trang. Mốc tiếp theo là M6. Chưa thay đổi schema, di chuyển dữ liệu hay deploy.
