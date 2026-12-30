# Task 67 · M8.3 Hoàn thiện trải nghiệm quản lý và xuất bản

## Phạm vi

- Dựng [bốn khung SVG](../docs/design/M8_3.svg) trước khi triển khai và kiểm tra kết xuất trên Chrome. Figma Starter từ chối thao tác do hết lượt MCP. Chưa có khung M8.3 trên Figma.
- Đã tham khảo tài liệu Webflow và Framer. agy cung cấp ma trận kiểm thử. Xem [quyết định thiết kế và hướng dẫn](../docs/M8_3_PRODUCT_UX.md).
- Chuẩn hóa nhãn Dự án và Tạo website, ẩn tab chưa hoàn thiện, bổ sung hướng dẫn, ảnh thu nhỏ từ bản lưu, thời gian cập nhật, menu thẻ và trạng thái lỗi. Thêm thống kê Collection theo tài khoản, bảo vệ thay đổi chưa lưu, kiểm tra xuất bản và liên kết đến nơi sửa.
- Tách tải mã theo route và kiểu nội dung Blog. Giữ API xuất bản, quyền nguồn và dữ liệu hiện có. Không migration, thay env, deploy hoặc triển khai M9.

## Kết quả

- Build backend và frontend với cấu hình Vite development đạt. Gói JS chính gzip từ 1.126,74 xuống 497,17 kB. Vite còn cảnh báo chunk lớn. ESLint trên các tệp ứng dụng thay đổi của M8.3 có 0 lỗi và 4 cảnh báo React hooks có sẵn trong PageEditorPage và useProjectDesign.
- `node --test client/test/*.test.mjs` đạt 179/179. `npm test -- --runInBand` đạt 100/100. `npm run test:m0` đạt 78/78 với MongoDB Docker, gồm quyền xem thống kê, cập nhật dữ liệu và giới hạn thông tin trang được trả trong danh sách dự án.
- Chrome, NestJS và MongoDB Docker riêng. Kiểm tra hai tài khoản, trạng thái trống, tạo dự án và trang, bản nháp và hiển thị công khai, thống kê, menu, VI/EN và sáng/tối. Kiểm tra tại các chiều rộng 320, 375 và 1366 px theo từng màn hình. Xác nhận tài khoản khác nhận 403/404 khi thử mở dự án và danh sách trang.
- Đã kiểm tra tạo Collection, thêm và sửa Entry, tạo và sửa Blog, quyền trường và nguồn, cảnh báo khi rời form, đóng modal, lưu và tải lại. Lần tải trình viết Blog đầu tiên quá 30 giây trên Vite. Thử lại đã đạt.
- Đã kiểm tra chuyển từ cảnh báo nguồn trống đến đúng quyền, cấp quyền cho một bản ghi đã xuất bản và đọc lại. Kiểm tra liên kết SEO, xác nhận xuất bản trang từ chi tiết và editor, công khai dự án và mở website. Đã đóng trình duyệt và xóa database tạm.

## Giới hạn và việc tiếp theo

Chưa đo production, thử Firefox/Safari hoặc kiểm tra từng tổ hợp bộ lọc động. Khung thu nhỏ không chạy video hay tương tác. Cần hoàn thiện file Figma khi có quyền công cụ. M9 vẫn chờ duyệt. Chưa commit hoặc push.
