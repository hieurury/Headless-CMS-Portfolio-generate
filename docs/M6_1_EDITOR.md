# M6.1 · Sử dụng Page Editor

Mở **Dashboard → Portfolio → Trang → Chỉnh sửa**. Dùng hai nút bảng bên trên thanh công cụ để mở hoặc đóng cây lớp bên trái và thuộc tính bên phải. Nút máy tính, máy tính bảng và điện thoại đổi chiều rộng hiển thị. Từ [M6.2](M6_2_RESPONSIVE.md), ba nút dùng khung 1280, 768 và 390 px. Có thể kéo cạnh phải và chỉnh kiểu riêng theo chiều rộng.

## Từ thẻ tĩnh đến mẫu động

1. Nhấn **A** để mở bảng chèn. Tìm theo tên hoặc mô tả, có thể nhập tiếng Việt không dấu. Dùng ↑, ↓ để xem các kết quả, Enter để chèn hoặc Esc để đóng. Dùng nút cộng của một nhóm hoặc ô trống nếu muốn chèn đúng vào vị trí đó.
2. Trong **Layers**, mở nhóm và chọn một block. Canvas cuộn đến block, hiển thị nhãn và đường viền. Chọn một tổ tiên trong đường dẫn cuối canvas để sửa cả nhóm. Nhấn **Trang** để bỏ chọn.
3. Khi kéo, đường kẻ chỉ vị trí trước hoặc sau block. Viền bao nhóm cho biết có thể thả vào trong. Với hàng và cột cố định, chọn ô trống để đưa block từ nhóm khác vào. Không thể thả một nhóm vào chính con của nó.
4. Trong bảng thuộc tính, tìm theo tên trường hoặc mở từng nhóm. Trường được gắn dữ liệu động có dấu nhận biết. Dùng **Dữ liệu** để đổi nguồn hoặc liên kết theo [M6](M6_DYNAMIC_CONTENT.md).
5. Dùng **Xem trước** để xem nội dung của trang. Chọn **Lưu nháp** để lưu thay đổi bố cục, sau đó **Xuất bản** để cập nhật bản công khai theo [M5](M5_PAGE_DRAFTS.md).

## Thao tác trong phiên

| Thao tác | Cách dùng |
| --- | --- |
| Đổi tên neo | Nhấp đúp tên trong cây hoặc nhấn F2 khi mục có tiêu điểm. Tên là neo URL. Nếu đổi, rà lại các liên kết `#ten-cu`. ID block vẫn giữ nguyên. |
| Mở và thu gọn | Dùng mũi tên bên cạnh nhóm hoặc nút mở và thu gọn tất cả. |
| Khóa hoặc ẩn | Biểu tượng khóa ngăn chỉnh sửa trực tiếp trong nhánh. Biểu tượng mắt chỉ ẩn trên canvas đang sửa. Mở khóa hoặc hiện lại từ cây lớp. |
| Chọn nhiều | Giữ Shift khi chọn hoặc dùng công cụ khoanh vùng. Khi sao chép cả cha lẫn con, mỗi nhánh chỉ được sao chép một lần. |
| Thao tác với block | Nhấp chuột phải trên canvas hoặc cây. Dùng Ctrl+C, X, V, D để sao chép, cắt, dán, nhân đôi. Delete hoặc Backspace xóa lựa chọn. Bàn phím Mac dùng ⌘ thay Ctrl. |
| Sắp xếp | Kéo trên canvas hoặc cây. Trong cây dùng Alt+↑ và Alt+↓ để đổi thứ tự với mục kề bên. |
| Điều hướng | Giữ Space và kéo hoặc chọn bàn tay. Dùng Ctrl và con lăn, Ctrl +/− hoặc menu tỷ lệ để zoom từ 10% đến 400%. Ctrl+0 về 100%. Hai nút cuối thanh dưới dùng để thu vừa và căn giữa. Từ [M6.2.1](M6_2_1_EDITOR_UI.md), Shift+1 thu vừa trang và Shift+2 thu vừa vùng chọn. |
| Lịch sử | Ctrl+Z hoàn tác, Ctrl+Y hoặc Ctrl+Shift+Z làm lại. Ctrl+S lưu nháp. Khi nhập chữ, thao tác chỉnh sửa văn bản thuộc ô nhập. |

Mức zoom, trạng thái khóa và ẩn không được ghi vào Page. Chúng không kiểm soát quyền truy cập và không làm ẩn nội dung công khai. Undo/Redo dùng lịch sử layout trong phiên. Bộ nhớ sao chép block dùng khóa `cms-editor-clipboard` đã có của trình duyệt. Lưu ảnh đang chờ tải lên trước khi sao chép. Khi nhân đôi, các block nhận ID mới và tên neo trùng được thêm hậu tố.

## Tham khảo thiết kế

- Tổ chức cây và đồng bộ lựa chọn với canvas dựa trên [Webflow Navigator](https://help.webflow.com/hc/en-us/articles/33961320786451-Navigator). Tìm kiếm bằng bàn phím và chia nhóm thuộc tính tham khảo [Quick find](https://help.webflow.com/hc/en-us/articles/33961382093587-Quick-find) và [Style panel overview](https://help.webflow.com/hc/en-us/articles/33961362040723-Style-panel-overview).
- Thanh điều khiển dưới canvas, kéo bằng Space và điều khiển tỷ lệ tham khảo [Framer – Using the canvas](https://www.framer.com/help/articles/how-to-use-the-canvas/).

Các bước trên mô tả cách dùng dự kiến. Chưa chạy thử M6.1. Xem [task 29](../task/task-29.md).
