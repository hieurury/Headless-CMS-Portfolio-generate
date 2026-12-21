# Task 25 · M4 · Dùng chung định nghĩa block và tách trình chỉnh sửa

Mục tiêu của [M4](../docs/M4_BLOCKS_EDITOR.md) là giữ nguyên dữ liệu trang cũ khi sửa và dùng cùng một bộ render cho preview lẫn trang công khai. Trước khi bắt đầu M4, đã push M3 lên `codex/refactor-posttype-post` và đối chiếu SHA [a80ea2a](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/a80ea2a84b30fb2d993d1b14a96b1a7634707083) với GitHub.

## Thay đổi

- Giải quyết TD-15 bằng một danh mục 13 loại block cho backend và React. AI chỉ tạo 12 loại, loại trừ bảng. Kiểm tra lựa chọn thuộc tính trong ví dụ của prompt và sửa các mẫu dùng lựa chọn sai.
- Tách canvas kéo thả, các lệnh thay đổi cây, lịch sử theo phiên và bộ render. Giữ ID, ô trống, wrapper cũ và cây con. Chặn thả vào đích đã mất hoặc cây con của chính block. Sửa nút tách ô sau khi gộp.
- Cập nhật Vite và ngữ cảnh build Docker để client đọc được file TypeScript dùng chung. Docker chỉ cần mã client và danh mục block.

## Kết quả thực tế

- Build server và client đạt. Vite cảnh báo gói JavaScript chính khoảng 3,40 MB trước gzip. Đã ghi kết quả audit client vào [TD-18](../docs/TECHNICAL_DEBT.md). Chưa nâng phiên bản các gói npm.
- Docker Compose build client đạt với Node 22. Đã chạy Nginx trong container tạm không mở cổng ra máy chủ. Đường dẫn trang Home trả HTTP 200 và file JS của editor có mặt trong image. npm báo 37 cảnh báo khi tính cả gói phát triển, 21 khi chạy audit với `--omit=dev`.
- 60/60 ca backend, 15/15 ca client và 40/40 ca HTTP trên MongoDB Docker đạt. API lưu, mở lại và trả layout công khai với đầy đủ 13 loại. Đã kiểm tra riêng logic xử lý ví dụ trong prompt, chưa gọi Gemini.
- Chrome đã thử sửa tiêu đề, undo, redo, lưu rồi mở lại, kéo bảng lên trước container, đối chiếu preview với trang công khai và gộp, tách ô hàng. Kiểm tra qua API xác nhận ID cũ và danh mục 13 loại. Đã xóa database của phiên thử.
- Chưa chạy migration cho các định nghĩa có sẵn. Không gửi email, tải ảnh lên dịch vụ ngoài hoặc deploy. M4 giữ ở máy. M5 dự kiến xử lý bản nháp, phiên bản và phát hành.
