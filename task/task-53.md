# Task 53 · M7, hành vi của Page

Mục tiêu là dựng được quiz bằng các khối thường, lưu cùng trang, theo dõi từng bước và có hành động dữ liệu được kiểm soát. [Hướng dẫn M7](../docs/M7_LOGIC.md) mô tả sự kiện, điều kiện và quyền.

- Layout-core kiểm tra biến, luồng, giới hạn và vòng gọi. Editor thêm Hành vi, quiz và trình gỡ lỗi trong Xem trước. Runtime dùng chung với trang công khai. Agy hỗ trợ phần giao diện gỡ lỗi.
- Chủ sở hữu có thể xác nhận tạo Entry nháp cho nguồn custom qua ProjectsModule. Không hỗ trợ khách ghi dữ liệu.
- Build backend và frontend development thành công. Vite cảnh báo chunk chính khoảng 3,64 MB. Đạt 99 ca backend, 29 ca client và 66 ca HTTP trên Docker MongoDB, gồm các ca Blog của [task 54](task-54.md). Một lượt HTTP khi build đồng thời chỉ đạt 64/66. Chạy lại với timeout 30 giây và sau đó chạy riêng `npm.cmd run test:m0` với thiết lập mặc định đều đạt 66/66.
- Chrome chạy ở 1366 px với database tách biệt. Chèn quiz, xem điểm 2/2 và 0/2, xem nhật ký biến, làm lại, đặt lại, lưu nháp, tải lại và chạy 1/2. Xuất bản vào website thử trả 200. Trên trang công khai 375 px đã đạt 2/2, không có trình gỡ lỗi và không tràn ngang. Database thử đã được dọn.
- Chưa kiểm tra mọi tổ hợp khối, ngôn ngữ và theme trên trình duyệt. Tạo Entry nháp qua hành vi đã kiểm tra bằng HTTP. Không triển khai lên môi trường bên ngoài. Tiếp theo là M8.
