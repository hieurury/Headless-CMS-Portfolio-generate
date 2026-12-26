# M6.5 · Tìm kiếm, lọc và phân trang trên website

Mỗi danh sách lặp trên một Page có bộ điều khiển riêng. Khách dùng trực tiếp trên website. Các danh sách M6 chưa bật tính năng này vẫn hiển thị theo giới hạn và thứ tự cũ.

## Cấu hình trong editor

1. Cấp quyền cho Project đọc các Entry và trường công khai theo [M3](M3_PROJECT_SOURCES.md). Với Collection dự án có tên, công nghệ, năm và trạng thái nổi bật, chỉ cấp những trường khách được phép thấy.
2. Mở **Dữ liệu**, chọn **Thẻ mẫu**, nguồn và **Danh sách lặp**. Nối tên vào Heading theo [M6](M6_DYNAMIC_CONTENT.md). Nếu chỉ muốn hiển thị dự án nổi bật, chọn bộ lọc cố định theo trường boolean đó.
3. Bật **Tìm kiếm, lọc và phân trang cho khách**. Chọn tìm theo tên, lọc nhiều lựa chọn theo công nghệ, lọc một giá trị theo năm. Bật sắp xếp và chọn thêm trường năm nếu cần. Chọn ngôn ngữ VI hoặc EN, nhập gợi ý và thông báo khi không tìm thấy kết quả.
4. Chọn **Số trang** hoặc **Tải thêm**, đặt số mục mỗi trang từ 1 tới 50. Nếu tắt phân trang, giới hạn chỉ lấy nhóm đầu tiên. Bấm **Áp dụng vào mẫu**.
5. Mặc định các ô tìm kiếm, lọc và sắp xếp nằm trước danh sách, thanh chuyển trang nằm sau. Muốn đặt riêng, mở **Thêm → Danh sách động** và chèn hoặc kéo điều khiển của đúng danh sách tới vị trí cần dùng. Không đặt bên trong thẻ lặp. Xóa điều khiển đã kéo ra thì nó trở lại vị trí mặc định. Để tắt hẳn, sửa cấu hình trong **Dữ liệu**.
6. Vào **Xem trước**, chọn **Cả danh sách**. Lưu nháp, sau đó xuất bản Page khi đã sẵn sàng. Các thay đổi dùng quy trình xuất bản Page, độc lập với xuất bản thiết kế M6.4.

## Quy tắc

- Tìm chuỗi theo văn bản, không phân biệt hoa thường, có phân biệt dấu. Trình duyệt đợi 300 ms sau khi gõ hoặc gửi ngay khi nhấn Enter. Các ký tự như dấu chấm và dấu sao được tìm theo nghĩa đen.
- Tối đa 5 trường tìm kiếm và 5 bộ lọc. Trong một nhóm, có thể chọn tối đa 10 giá trị cho loại nhiều lựa chọn. Giữa các nhóm, Entry phải đáp ứng mọi điều kiện. Thứ tự mới nhất và cũ nhất dùng thời gian tạo. Có thể chọn một trường chữ hoặc số để sắp xếp tăng hoặc giảm.
- Tùy chọn lọc công khai lấy tối đa 100 giá trị phân biệt theo thứ tự tăng dần trên nguồn được cấp quyền sau bộ lọc cố định. Giá trị chuỗi dài hơn 200 ký tự không được đưa vào danh sách lựa chọn. Nên chọn trường phân loại ngắn, ít giá trị. Xem lại các trường trước khi xuất bản vì khách có thể thấy giá trị lọc ngay cả khi thẻ không hiển thị trường đó.
- Thay đổi điều kiện đưa danh sách về trang đầu. **Đặt lại** bỏ điều kiện của khách. Các danh sách giữ trạng thái riêng trong phiên xem trang. Tải lại trang sẽ xóa lựa chọn. Khi sao chép cả thẻ và điều khiển cùng lúc, bản sao điều khiển trỏ tới danh sách mới.

## Luồng dữ liệu

[BlockQuery.controls](../packages/layout-core/query.ts) lưu cấu hình. GET trang công khai nhận tham số `lists` dưới dạng JSON đã mã hóa URL. POST `/api/v1/projects/:projectId/preview-layout` nhận cùng đối tượng trong body. Ví dụ sau áp dụng cho thẻ có ID `works`, lọc theo công nghệ và năm.

```json
{
  "works": {
    "search": "studio",
    "filters": [["React", "Vue"], [2026]],
    "sort": "desc",
    "page": 2
  }
}
```

[DynamicLayouts](../src/dynamic/dynamic-layouts.ts) tra điều khiển theo ID thẻ. Trình duyệt chỉ gửi giá trị theo thứ tự trường mà chủ trang đã cấu hình. [List reader](../src/dynamic/list-reader.ts) kiểm tra kiểu và quyền hiện tại. [Truy vấn MongoDB](../src/content/list-query.ts) áp phạm vi đọc, bộ lọc cố định, điều kiện của khách, sắp xếp kèm khóa phụ ID và chỉ trả các Entry của trang yêu cầu. Kiểm tra trùng slug dựa trên toàn nguồn được cấp trước các bộ lọc của danh sách.

Danh sách tương tác được trả trong nút `_list` có tổng số kết quả, lựa chọn, kích thước trang và các thẻ ở `children`. [ListScope](../client/src/features/dynamic/ListScope.tsx) hủy yêu cầu cũ cùng ID, thay kết quả hoặc nối thêm theo ID. Mỗi lần đổi điều kiện vẫn dùng API đọc toàn Page, nên các danh sách còn lại trên Page cũng được server tính lại. Client chỉ cập nhật danh sách đã thao tác. Các truy vấn riêng cho sitemap, trang chi tiết và bảng chọn Entry trong editor vẫn có thể cần đọc cả nguồn.

## Kiểm tra

- Với hai danh sách, đổi trang ở A rồi tải thêm ở B. Kiểm tra A giữ đúng trang. Tìm chuỗi không có trong dữ liệu, đặt lại, lọc nhiều mục rồi chuyển thứ tự. So sánh Preview và trang công khai ở desktop và điện thoại.
- Thử thu hồi quyền một trường và tải lại trang. Xác nhận không có dữ liệu đã thu hồi trong thẻ, lựa chọn hoặc tổng số. Tạo hai slug trùng nhưng khác trang kết quả và kiểm tra liên kết không được sinh.
- Chạy `npm.cmd test -- --runInBand`, `node --test client/test/*.test.mjs` và `npm.cmd run test:m0`. Kiểm tra HTTP cần MongoDB Docker đã cấu hình. Lệnh `node --expose-gc -r ts-node/register/transpile-only test/m0/list-performance.cjs` đo truy vấn với 10.000 Entry trên database local riêng rồi xóa database đó. Xem [nhật ký](../task/task-49.md) để biết kết quả.

## Tham khảo

[Webflow](https://help.webflow.com/hc/en-us/articles/33961242538259-Filter-Collection-lists) mô tả bộ lọc gắn với Collection List. [Framer](https://www.framer.com/help/articles/how-to-add-dynamic-filters/) hướng dẫn liên kết điều khiển với trường dữ liệu và phối hợp với phân trang, trạng thái trống và đặt lại.
