# Task 17 · M1 · Collection và Entry, giữ tương thích Blog

Mục tiêu là đọc và ghi bài cũ qua mô hình chung, đồng thời tạo được dữ liệu độc lập với website. [Bảng ánh xạ và API](../docs/M1_COLLECTIONS.md) ghi chi tiết từng trường và cách dùng.

- ContentModule cung cấp API theo tài khoản. BlogAdapter dùng lại service và repository hiện có. Cố định tên vật lý posts và posttypes, giữ ID, slug, index, trạng thái, ngày và quyền công khai.
- Collection custom và Entry lưu riêng. Schema phẳng hỗ trợ text, number và boolean. Sửa Entry chỉ cập nhật khóa được gửi. Các query theo ID kiểm tra cả chủ sở hữu và Collection.
- Dashboard dùng bộ chuyển đổi khi liệt kê loại bài và lọc bài theo loại. Giữ API cũ cho trình sửa và public. Không tự cấp quyền website.

Backend và client build thành công. Vite cảnh báo gói JS chính khoảng 3,61 MB sau minify. 22/22 ca HTTP đạt với Nest, JWT thật và dữ liệu kiểm tra trong database riêng trên MongoDB Docker. Đã kiểm tra hai chiều qua API cũ và mới, truy cập chéo, sai Collection, ID trường, trạng thái, ngày, giá trị rỗng, 0 và false. Chưa chạy trình duyệt hay kiểm kê dữ liệu người dùng. Không gọi AI, email hoặc upload. Không migration hoặc deploy.

Tiếp theo là M2 về schema lồng nhau và sinh form. Việc thêm màn Collections riêng và cấp quyền từng Project thuộc M3. TD-02, TD-03, TD-04 và TD-13 vẫn mở.
