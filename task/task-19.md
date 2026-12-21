# Task 19 · ERD · Đối chiếu MongoDB hiện tại với kiến trúc đích

Mục tiêu là cho thấy quan hệ dữ liệu đang chạy và tách rõ các khái niệm dự kiến. [Đặc tả kiến trúc](../docs/ARCHITECTURE.md#erd-hien-tai) đã có ERD đích. Bổ sung ERD hiện tại gồm 10 collection MongoDB, khóa liên kết, chỉ mục ghép và quan hệ tùy chọn của Entry. Ghi rõ Post chưa có liên kết trực tiếp với Portfolio.

Đã đối chiếu tên 10 collection với kiểm tra Mongoose, xác nhận hai đầu của từng quan hệ đều có trong sơ đồ và các liên kết tài liệu hợp lệ. Chưa xem kết quả render Mermaid bằng trình duyệt. Sơ đồ mô tả mã nguồn, chưa kiểm kê dữ liệu người dùng. Khi làm M3 cần cập nhật các quan hệ ProjectDataSource theo quyết định thực tế.
