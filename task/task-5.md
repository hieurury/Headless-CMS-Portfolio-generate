# Task 5 · Phase 6 · Điều phối AI

Tách phân loại, ngôn ngữ, prompt, context sửa, cây layout, chuẩn hóa node, diff và tóm tắt. Fast ưu tiên currentLayout, tiếp đến copy-only, còn lại dùng layout. Copy lỗi thì quay về layout. Think đi qua Administrator và kết quả tool.

## Đối chiếu

Prompt ghép lịch sử, thiết kế, blueprint, ngữ cảnh, phần sửa và yêu cầu. Chỉ full-redesign cho phép dựng lại. Kết quả trống thử sửa một lần rồi báo lỗi nếu vẫn trống. Giữ cách lưu history và diff theo ID cấp đầu. 45 kiểm tra Jest đạt, gồm ba ca gọi code thật. Chưa gọi Gemini.

## Bàn giao

Xem xét thay các hàm mô phỏng trong spec cũ bằng fixture thực. Giữ lịch sử và prompt khi kiểm tra với nhà cung cấp.
