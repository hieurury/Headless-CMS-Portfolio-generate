# Task 14 · Lưu mốc refactor và tắt triển khai tự động

Đã so sánh hai bản local trước khi commit mốc d450766. Cây Git trùng nhau, chỉ file mẫu môi trường được đưa vào commit. Đổi phần mở rộng workflow Cloud Run và tắt triển khai Git trong client/vercel.json.

Kiểm tra bằng git diff --cached --check và đọc lại JSON. Không tác động main, không đổi cài đặt dịch vụ bên ngoài. Bước tiếp theo giới hạn quyền truy cập bài của từng tài khoản.
