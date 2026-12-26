# Task 51 · M6.6 · Thư viện mẫu

## Mục tiêu

Lưu Page hoặc nhóm khối rồi dùng lại trong editor, tạo Page và tạo Project mới. Mọi bản sao độc lập với mẫu và nguồn dữ liệu cũ. Xem [hướng dẫn và API](../docs/M6_6_TEMPLATES.md).

## Thay đổi

- TemplatesModule lưu bản chụp theo chủ tài khoản trong MongoDB. Tách thành phần dùng chung và xóa kết nối động. Tạo Project, trang chủ và liên kết qua một transaction. Cập nhật ERD và roadmap.
- Thêm thư viện có tìm kiếm, xem trước theo chiều rộng khung, đổi tên, xóa và chèn vào trang. Dashboard hỗ trợ tạo trống hoặc chọn mẫu. Tích hợp biểu mẫu lưu do agy thực hiện song song. Dùng Impeccable, UI UX Pro Max và antislop cho cách hiển thị điều khiển, trạng thái trống, lỗi và đáp ứng màn hình nhỏ.
- Thêm hàm sao chép ở `@cms/layout-core/template` để cấp ID mới và đổi đích neo, kể cả khi chèn cùng mẫu hai lần. Giữ vị trí ô lưới và cấu hình responsive. Tăng giới hạn đọc JSON lên 1 MB cho route mẫu, Page và Preview để mở, sửa và lưu được bản chụp lớn.

## Xác minh

- Backend và frontend development build thành công. Đạt 99 kiểm thử backend, 22 client và 58 HTTP trên MongoDB Docker. Sửa lỗi khai báo kiểu ObjectId của chủ mẫu sau lần kiểm tra HTTP đầu rồi chạy lại toàn bộ.
- Dùng Chrome chạy ẩn với dữ liệu riêng, kiểm tra lưu Page, lưu nhóm, mở mẫu, đổi tên, từ chối tên trùng, chèn, Undo, xóa nhóm. Tạo Project riêng tư có trang chủ, tạo tiếp Page từ mẫu trong Project đó và mở editor. Kiểm tra hộp thoại tạo Page và xem trước ở độ rộng 375 px. Đã đóng phiên và xóa database test.
- Git diff không báo lỗi khoảng trắng. Vite cảnh báo tệp JS chính khoảng 3,66 MB sau thu gọn. ESLint trên frontend đã sửa còn bốn cảnh báo trên các dòng cũ thuộc PortfolioDetailPage và PageEditorPage.

## Giới hạn và bước tiếp theo

Thư viện riêng cho từng tài khoản. Tạo Project từ một mẫu trang chủ, giữ URL tài sản và để trống trường gắn với Entry. Chưa kiểm thử production, các trình duyệt khác hoặc toàn bộ giao diện tiếng Anh. M6.6 chưa commit hay push. Giai đoạn tiếp theo theo roadmap là M7 về biến, sự kiện và điều kiện.
