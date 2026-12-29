# Task 59 · M8 · Biểu mẫu và phản hồi

Mục tiêu là cấu hình form trong editor, nhận phản hồi trên trang đã xuất bản và chỉ cho chủ dự án quản lý. [Hướng dẫn và API](../docs/M8_FORMS.md).

- Thêm block thứ 46 là biểu mẫu liên hệ. Tái sử dụng 8 loại trường, nút gửi, nhãn, thông báo, kiểm tra trước khi lưu nháp và lỗi từng trường. Chế độ xem trước chỉ kiểm tra dữ liệu.
- agy xử lý bộ kiểm tra giá trị song song với phần tích hợp. Cùng hợp đồng trong `@cms/layout-core/forms` cho cả trình duyệt và Nest.
- Thêm module Submissions, giới hạn lượt gửi, kiểm tra bản công khai, chặn ghi trùng và hộp thư riêng của dự án. Cập nhật ERD và kế hoạch.
- Tham khảo Webflow và Framer. Dùng bộ UI chung và Tailwind, không thêm CSS riêng cho M8.

## Kết quả trên máy local

| Kiểm tra | Kết quả |
| --- | --- |
| `npm.cmd run build` và `npm.cmd run build:client -- --mode development` | Đạt. Vite cảnh báo kích thước bundle. |
| `npm.cmd test -- --runInBand` | 100/100 |
| `node --test client/test/*.test.mjs` | 32/32 |
| `npm.cmd run test:migration` | 1/1 trên DB test M7.1 |
| `npm.cmd run test:m0` | 75/75 trên Nest và MongoDB Docker, gồm 6 ca M8 |
| ESLint phần client đã rà | 0 lỗi, 18 cảnh báo React Fast Refresh và hooks. Impeccable detect trả danh sách rỗng. |

Lần đầu M0 đạt 74/75. Chủ dự án xóa phản hồi nhận 404 vì bộ lọc xóa dùng chuỗi thay cho ObjectId. Đã sửa kiểu schema, dùng ObjectId cho cả hai truy vấn xóa và chạy lại bộ HTTP thành công. Các ca M8 bao gồm truy cập chéo, ngừng công khai, phiên bản cũ, yêu cầu trùng đồng thời, dữ liệu sai, giới hạn lượt gửi và xóa dự án.

Chrome chạy với Nest, Vite và MongoDB thật trên DB thử riêng. Đã chèn form, thêm checkbox và thanh trượt, chỉnh lỗi chèn trường ra ngoài form, thử lỗi bắt buộc và email sai, xác nhận xem trước không POST, lưu nháp và xuất bản. Khách ẩn danh ở 390 px gửi một POST nhận 201. Chủ dự án thấy đúng văn bản, giá trị Có và số 51, lọc theo form, hủy bằng Escape và xóa nhận 200. Đã xác nhận danh sách trống và dọn DB thử.

Giới hạn tốc độ áp dụng theo tiến trình. Chưa thử hết tổ hợp trường, thiết bị, hai ngôn ngữ và theme trên trình duyệt. Không chạy Gemini, email hay upload. M8 đang trong working tree. Bước sau theo roadmap là M9, chưa triển khai.
