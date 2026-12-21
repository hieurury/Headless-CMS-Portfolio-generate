# Task 27 · M5 rút gọn · Lưu nháp, xuất bản và hủy bản nháp từng trang

Mục tiêu là bảo vệ bản đang công khai khi tác giả sửa layout, slug, tiêu đề, SEO, AIO hoặc giao diện. [Đặc tả và hướng dẫn](../docs/M5_PAGE_DRAFTS.md) mô tả hai nhóm API JWT, giới hạn và cách tự kiểm tra.

- Một snapshot nhúng trong Page. Lưu nháp và hủy giữ nguyên thời gian sửa bản công khai. Xuất bản đổi dữ liệu và gỡ nháp trong cùng một lần ghi. Chuẩn hóa slug mới và kiểm tra trùng khi xuất bản.
- Editor, trang preview của chủ sở hữu và dashboard đọc nháp. SEO trong editor chỉ sửa Page. Preview và trang khách dùng PageSurface. Metadata kiểm tra đúng trang công khai.
- Build NestJS và React/Vite đạt. 45/45 ca HTTP trên MongoDB Docker thật, 60/60 ca backend và 15/15 ca client đạt. Năm ca mới ở [page-drafts.ts](../test/m0/page-drafts.ts). Vite cảnh báo gói JS chính khoảng 3,39 MB.
- Chưa thử tay trình duyệt trong bước này. Không gửi email, upload ra ngoài, gọi Gemini, migrate hay deploy. Có kiểm tra tranh chấp trong một lần ghi, chưa có khóa chỉnh sửa giữa hai tab mở lâu. Không lưu lịch sử phiên bản. Tiếp theo là M6.
