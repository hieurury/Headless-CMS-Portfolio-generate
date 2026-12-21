# Task 4 · Phase 5 · Client PostType và Post

Tách API và type theo feature, hàm đọc BlockNote và sections, upload ảnh, custom field và payload dùng chung. Tách slice PostType, giữ trạng thái tải và reset chung.

## Đối chiếu

TypeScript client đạt trước và sau thay đổi. Dashboard vẫn gọi fetchPostTypes rồi fetchPosts, màn sửa và preview đọc post trước khi lấy schema. Tạo bài gửi postTypeId, cập nhật giữ nguyên liên kết. Chưa kiểm tra tương tác trình duyệt.

## Bàn giao

Kiểm tra lại form có ảnh, markdown, lịch đăng khi chạy smoke test giao diện.
