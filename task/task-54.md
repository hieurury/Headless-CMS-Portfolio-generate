# Task 54 · Hợp nhất Dashboard Blog vào Collections

- Mục tiêu là quản lý mọi loại nội dung từ Dashboard → Collections. Gỡ tab Posts trong Portfolio, bỏ store, service và form Post/PostType cũ. Project giữ phần chọn nguồn.
- [BlogLibrary](../client/src/features/collections/BlogLibrary.tsx) liệt kê Entry và quản lý trường công khai. [BlogEntryPage](../client/src/features/collections/BlogEntryPage.tsx) nhận cả URL cũ. [API](../docs/M1_COLLECTIONS.md) bổ sung tạo, xóa Collection Blog, cấp quyền trường và đọc theo chủ sở hữu cho hồ sơ và liên kết cũ.
- Đã kiểm tra trên Chrome ở 375 px với tài khoản và MongoDB riêng. Mở URL cũ `?type=`, tạo bài qua API Entry trả 201, sửa, xóa và xác nhận số bài trở về 5. URL cũ thiếu Collection ID mở đúng bài “Work 1”. Đã kiểm tra mở phần Trường công khai. Ghi quyền đã được kiểm tra qua HTTP.
- Ba ca client Blog và ba ca HTTP Blog mới đều đạt. Chưa chạy migration. Bài viết và loại bài vẫn thuộc `posts` và `posttypes`, một bản duy nhất cho từng đối tượng. Đường dẫn công khai giữ nguyên. Liên kết xem công khai gắn mặc định với một Portfolio đã bỏ cùng tab cũ vì một Blog có thể xuất hiện ở nhiều Project.
- Nếu cần bỏ module lưu trữ cũ, tách việc đó thành thay đổi riêng có đối chiếu dữ liệu và kế hoạch khôi phục. Xem [kiến trúc](../docs/ARCHITECTURE.md).
