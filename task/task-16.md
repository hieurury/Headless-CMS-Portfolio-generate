# Task 16 · TD-14 · Chủ tài khoản chọn trường được công khai

Bổ sung danh sách cho phép theo ID trường của PostType. Chọn loại bài trên dashboard rồi mở Trường công khai để lưu hoặc thu hồi quyền cho tất cả website dùng chung. Mặc định trường tùy chỉnh cũ và mới đều riêng tư. API bỏ dữ liệu ngoài danh sách và lọc cả hai vị trí schema trong response. Từ chối quan hệ PostType khác chủ.

17/17 ca HTTP đạt trên MongoDB Docker, gồm hai tài khoản, dữ liệu cũ, khóa lạ, 0, false, thu hồi quyền và quan hệ sai chủ. TypeScript client và backend đạt. Chưa kiểm tra bằng trình duyệt. M1 sẽ giữ nguyên chính sách này khi chuyển đổi Blog.
