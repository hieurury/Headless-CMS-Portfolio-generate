# M6.3 · Thư viện component

Editor có 45 loại block, gồm 13 loại đã có và 32 loại mới. Stack là cấu hình Flex xếp dọc. FAQ và lưới thẻ được ghép từ các block thông thường. Mỗi lần chèn tạo ID mới và có thể sửa riêng từng bản. M6.4 sẽ xử lý đồng bộ thành phần giữa các trang.

## Phạm vi

| Nhóm mới | Loại lưu trong layout | Cách dùng |
| --- | --- | --- |
| Bố cục | `section`, `grid`, `spacer`, `divider` | Section có tên trợ năng. Grid tự xuống hàng theo số cột. Rows và Columns cũ vẫn giữ vị trí từng ô. |
| Điều hướng | `navigation-menu`, `dropdown-menu`, `mobile-menu`, `breadcrumb`, `tabs` | Cấu hình danh sách liên kết hoặc nội dung chữ trong từng thẻ. Dùng thiết lập hiển thị theo breakpoint cho menu di động. |
| Nội dung | `rich-text`, `list`, `quote`, `code`, `accordion`, `progress`, `rating`, `avatar` | Rich Text dùng Markdown, bỏ qua HTML thô. Rating hiển thị số sao đã cấu hình. |
| Đa phương tiện | `video`, `audio`, `gallery`, `carousel`, `youtube`, `map` | Cần URL thật. Gallery và Carousel nhận URL từng ảnh, văn bản thay thế và chú thích. |
| Biểu mẫu | `text-input`, `textarea`, `select`, `checkbox`, `radio-group`, `switch`, `slider`, `date-picker`, `label` | Thử nhập trong Preview hoặc trang công khai. M8 sẽ cung cấp quy trình gửi và lưu phản hồi. |

## Định nghĩa và dữ liệu

[Catalog](../packages/layout-core/catalog.ts) ghép metadata của từng nhóm. Tên type là khóa lưu trong layout. Quy tắc con lấy từ `childRule`, AI đọc `generate` và `generationRule`. Có 16 loại được phép sinh gồm 12 loại cũ và 4 loại bố cục mới. Các trường có `bindable` mới được gắn với Entry. Cờ `responsive` xác định trường có thể ghi đè ở tablet và mobile. Sửa quy tắc CSS cần tăng [STYLE_VERSION](../packages/layout-core/version.ts). Phiên bản này là 2.

[React registry](../client/src/core/registry/index.tsx) ghép từng type với icon và component. Backend dùng cùng danh mục để thêm định nghĩa còn thiếu khi khởi động, bao gồm schema mảng đối tượng. Cơ chế seed giữ nguyên tài liệu đã có cùng type để bảo toàn tùy chỉnh. Metadata của các bản ghi cũ trong MongoDB có thể khác catalog. Không cần đổi JSON trang cũ.

## Cách thử thủ công

Dùng hai terminal ở gốc dự án với dịch vụ thật đã cấu hình theo [hướng dẫn chạy](PROJECT_CONTEXT.md). Cài bằng `npm ci` ở gốc khi cần đồng bộ lockfile. Chạy `npm run start:dev` và `npm run dev:client`. Đăng nhập tại [localhost:5173](http://localhost:5173), vào Project, mở một Page thử nghiệm và ghi lại trạng thái trước khi sửa.

1. **Chèn block**. Mở bảng chèn, tìm `luoi`, `faq` và `markdown`. Di chuyển bằng ↑ ↓, Enter để chèn, Esc để đóng. Đánh dấu sao rồi kiểm tra Yêu thích và Gần đây sau khi tải lại. Hai danh sách lưu theo trình duyệt. Thử cả VI, EN và hai giao diện sáng, tối.
2. **Kéo thả**. Giữ nút Kéo vào trang ở khung xem trước, di chuột lên vùng trống của trang, ô trống, vùng chứa hoặc cạnh một khối rồi thả. Kiểm tra vị trí được đánh dấu. Thả ngoài canvas hoặc trên lớp khóa phải giữ nguyên cây. Thử Undo, Redo và xóa một khối con.
3. **Bố cục**. Chèn mẫu lưới thẻ. Đổi khung từ 1200 xuống 900 rồi 390 px, kiểm tra 3, 2 và 1 cột. Đổi khoảng cách riêng trên mobile, thêm Divider và Spacer, lưu nháp rồi tải lại. Đổi số cột của Grid phải giữ nguyên các phần tử con. Đối chiếu với trang cũ có Columns và Rows.
4. **Liên kết**. Chọn trang đã xuất bản cùng Project, điểm neo, email, điện thoại, URL và tệp có thật. Thử Link, Button và liên kết trong menu. Trong Preview thử mở menu, Esc và chuyển thẻ bằng bàn phím. Kiểm tra một trang có slug riêng trong URL công khai. Tệp lưu bằng URL, khi mở lại URL không có đuôi tệp có thể hiện dưới loại URL bên ngoài.
5. **Nội dung**. Nhập Markdown có tiêu đề và liên kết, xác nhận HTML thô không chạy. Thử sao chép đoạn mã, đổi thứ tự List và Accordion, đổi tác giả Quote, đặt Rating 4.5 trên 5, Progress 75 trên 100, cấu hình ảnh đại diện bằng URL thật. Kiểm tra liên kết Entry bằng trường văn bản công khai cho Quote và URL ảnh cho Avatar.
6. **Media**. Cấp URL video và audio trực tiếp, thêm nhiều ảnh hơn số ảnh mỗi hàng cho Carousel. Thử chuyển bằng phím, vuốt, tự phát và tạm dừng. Dùng URL YouTube hợp lệ và giá trị `src` từ Google Maps → Chia sẻ → Nhúng bản đồ dạng `https://www.google.com/maps/embed?pb=…`. Kiểm tra URL từ tên miền khác không tạo iframe.
7. **Form**. Đặt tên lớp cho ô nhập rồi nhập cùng tên vào Label. Thêm các cặp nhãn và giá trị duy nhất cho Select và Radio. Thử các trạng thái bắt buộc và vô hiệu hóa, giới hạn Slider, ngày dạng YYYY-MM-DD, checkbox và công tắc. Chuyển sang Preview để nhập. Tải lại sẽ mất dữ liệu người xem vừa nhập.
8. **Lưu và xuất bản**. Kiểm tra bản công khai giữ nguyên khi lưu nháp. Chỉ xuất bản Page thử khi muốn thay đổi nội dung đang hiển thị. So sánh Preview với trang công khai ở ba độ rộng và kiểm tra CSS của các Entry lặp. Thử riêng AI bằng cấu hình Gemini thật nếu cần kiểm chứng sinh bố cục.

Các bước trên là hướng dẫn nghiệm thu. Nhật ký [task 45](../task/task-45.md) ghi phạm vi kiểm tra thực tế.
