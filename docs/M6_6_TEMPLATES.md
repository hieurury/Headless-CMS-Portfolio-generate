# M6.6 · Thư viện mẫu riêng

Mẫu là bản chụp tại lúc lưu. Mỗi lần sử dụng tạo ra một bản sao độc lập. Nếu muốn sửa một lần và cập nhật mọi vị trí đang dùng trong cùng Project, hãy dùng [thành phần dùng chung M6.4](M6_4_GLOBAL_COMPONENTS.md).

## Lưu và dùng mẫu

1. Mở Page Editor. Muốn lưu một nhóm, chọn một hoặc nhiều khối. Khi chọn cả cha và con, chỉ nhánh cha được lưu một lần. Có thể lưu cả trang mà không cần chọn khối.
2. Chọn **Mẫu → Lưu mẫu mới**. Nhập tên, chọn **Cả trang** hoặc **Khối đã chọn** và lưu. Tên từ 1 tới 80 ký tự và không trùng trong cùng tài khoản, kể cả khác chữ hoa, chữ thường. Thay đổi bố cục trên canvas có thể đưa thẳng vào mẫu. Nếu có ảnh đang chờ hoặc thiết kế chung chưa lưu, hãy lưu nháp trước.
3. Chọn mẫu để xem trước, đổi tên, xóa hoặc **Chèn vào cuối trang**. Thao tác chèn chỉ thêm các khối vào trang hiện tại, giữ thiết lập của trang đích và hỗ trợ Undo. Lưu nháp rồi xuất bản theo quy trình của Page.
4. Để tạo Page trong Project có sẵn, chọn **Trang mới → Mẫu trang**, nhập tiêu đề và slug. Hệ thống mở bản sao trong editor. Kiểm tra theme của Project đích và thiết lập lại dữ liệu trước khi xuất bản.
5. Để tạo Project, vào Dashboard, tạo Portfolio và chọn **Mẫu trang chủ**. Điền tên, slug, danh mục. Hệ thống tạo một Project riêng tư và một trang chủ `/` chưa xuất bản. Nếu mẫu có theme, theme trở thành bản nháp thiết kế. Hãy xem lại và xuất bản thiết kế, trang và Project khi sẵn sàng. Có thể chọn tạo trống như trước.

## Những gì được sao chép

| Thành phần | Hành vi |
| --- | --- |
| Bố cục, nội dung tĩnh, kiểu responsive | Giữ lại. Mỗi bản có ID mới. Liên kết neo nội bộ và đích của nhãn được đổi theo ID mới, kể cả giữa hai nhánh. |
| Component dùng chung | Tách thành khối tĩnh với phần chữ đã chỉnh riêng. Không tham chiếu đến thư viện gốc. |
| Header và Footer tự động | Mẫu trang lấy vị trí đang hiển thị trong thiết kế đã lưu, tách thành khối tĩnh và ẩn vị trí tự động tương ứng để tránh trùng. Mẫu nhóm chỉ lấy phần được chọn. |
| Theme và thiết lập trang | Project mới có bản sao theme nếu có. Tạo Page dùng màu, font, bố cục trang của mẫu trong theme Project đích. Chèn vào trang đang mở giữ giao diện trang đích. |
| Hình ảnh và liên kết ngoài | Giữ URL. Không nhân đôi tệp lưu trữ. Nếu URL bị thu hồi, các bản cùng dùng URL bị ảnh hưởng. |
| Danh sách, trang chi tiết và bộ lọc | Giữ cấu trúc thẻ. Bỏ query, binding, giá trị động và điều khiển gắn với danh sách. Trường động để trống. Vào **Dữ liệu** để kết nối lại sau khi cấp quyền. |
| Dữ liệu và trạng thái công khai | Không chuyển Entry, quyền đọc Collection, SEO, AIO, trạng thái xuất bản, lịch sử hoặc tài khoản sang bản mới. |

Thư viện riêng không có đường dẫn công khai hoặc chia sẻ chéo tài khoản. Mẫu trang dùng để tạo một trang chủ, không sao chép toàn bộ website nhiều trang. Mẫu lưu tối đa 900.000 byte JSON sau khi tách component. Mẫu quá lớn hoặc chỉ gồm điều khiển danh sách không được lưu.

## API

Mọi route dưới `/api/v1/templates` yêu cầu JWT. Server lấy chủ sở hữu từ JWT, kiểm tra Project gốc khi lưu và kiểm tra Project đích khi tạo Page.

| Phương thức và đường dẫn | Tác dụng |
| --- | --- |
| GET / | Danh sách tóm tắt riêng tài khoản, mới nhất trước |
| POST / | Lưu `name`, `kind` bằng `page` hoặc `blocks`, `projectId`, `layout` và `meta` tùy chọn |
| GET /:id | Đọc bản chụp để xem trước hoặc chèn vào editor |
| PATCH /:id | Đổi tên |
| DELETE /:id | Xóa mẫu. Các bản sao vẫn tồn tại |
| POST /:id/pages | Tạo Page độc lập từ mẫu trang trong Project có sẵn bằng `projectId`, `title`, `slug` và `order` tùy chọn |
| POST /:id/projects | Tạo Project từ mẫu trang với thông tin tạo Portfolio. Project, Page và liên kết được ghi trong cùng transaction |

Lỗi 400 cho mẫu không hợp lệ, 401 khi thiếu JWT, 404 khi không sở hữu mẫu hay Project, 409 khi trùng tên mẫu hoặc slug. [Hàm tách dữ liệu](../src/templates/snapshot.ts) và [hàm sao chép](../packages/layout-core/template.ts) xử lý cây trước khi ghi. Không phải thêm biến môi trường. MongoDB phải hỗ trợ transaction như cấu hình Docker hiện tại.

## Kiểm tra

- Lưu Section có hai lớp con, tên neo, liên kết và Label. Chèn hai lần trên cùng trang. Kiểm tra từng liên kết nhảy đến đúng bản, Undo và Redo.
- Tạo Project từ Page có Header chung và danh sách. Đổi Header của Project gốc, xóa mẫu và kiểm tra trang mới vẫn độc lập. Xác nhận chưa có nguồn dữ liệu hoặc URL công khai mới.
- Dùng tài khoản thứ hai và kiểm tra không xem, đổi tên, xóa hay tạo bản sao từ mẫu tài khoản đầu. Xem [kiểm thử HTTP](../test/m0/templates.ts) và [kiểm thử client](../client/test/templates.test.mjs).

## Nguồn tham khảo

[Webflow](https://help.webflow.com/hc/en-us/articles/39499063125011-How-do-I-create-a-new-site-from-a-purchased-template) hướng dẫn chọn mẫu ngay khi tạo website từ Dashboard. [Framer](https://www.framer.com/help/articles/how-templates-work/) cho phép sao chép mẫu vào workspace để chỉnh sửa độc lập. M6.6 áp dụng hai cách làm này cho thư viện riêng của từng tài khoản.
