# Task 11 · Môi trường thật và xử lý lỗi

Bổ sung sau Phase 11 theo yêu cầu dùng dịch vụ thật. Đây là thay đổi hành vi khi cấu hình thiếu hoặc nhà cung cấp lỗi. Các mô tả cũ ở task 3, 5, 8 và 10 chỉ phản ánh thời điểm trước quyết định này.

- Chuyển code sang nhánh codex/refactor-posttype-post tại bản D. Giữ khóa JWT sẵn có, bổ sung cấu hình local còn thiếu. Ấn định 15m và 7d trong môi trường local. Backend yêu cầu cả hai biến và hai khóa riêng.
- MongoDB 8.0 dùng volume Docker và chỉ mở cổng 27017 trên loopback. Cấu hình Vite dùng cổng 5173 và API local cổng 3000. Build yêu cầu VITE_API_URL.
- SMTP dùng tên biến trong [file mẫu](../.env.example), kiểm tra STARTTLS, xác thực khi khởi động và chờ kết quả gửi. Không ghi OTP vào log. Cloudinary phải xác nhận xóa trước khi xóa bản ghi.
- Gemini dùng trực tiếp GEMINI_MODEL cho bốn vai trò. Đã bỏ nhánh suy đoán intent khi lỗi, thay copywriter bằng layout, thử lại với prompt khác và chèn block rỗng khi số con sai. Không trả kết quả thành công khi dữ liệu layout không hợp lệ. Spec gọi trực tiếp hàm của ứng dụng.
- Không trả sitemap, robots hoặc HTML mẫu khi backend lỗi. Giữ quy tắc hiển thị dữ liệu hợp lệ như slug home, tiêu đề và ảnh mặc định của website.
- Lỗi truy vấn danh mục và lỗi agent con được chuyển lên nơi gọi. Đồng bộ source và tài liệu giữa hai bản local, giữ riêng các file chứa secret.

## Kết quả

Đã xác thực MongoDB bằng MONGODB_URI, ping trả 1 cả sau khi tạo lại container. SMTP verify thành công trên cổng 587, Cloudinary ping trả ok, Gemini trả HTTP 200 cho model cấu hình và có generateContent. Chưa gửi mail, tải ảnh, xóa file hay tạo nội dung tính phí.

## Bàn giao

Cấu hình CI và SST đã cập nhật tên biến. Cần cấp riêng biến và secret khi phát hành. Chưa cập nhật secret trên GitHub hoặc chạy deploy. Xem [hướng dẫn local](../docs/PROJECT_CONTEXT.md).
