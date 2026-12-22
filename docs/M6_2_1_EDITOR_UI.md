# M6.2.1 · Điều khiển editor và CSS khi xuất bản

## Chạy local

Dùng thư mục gốc của repo. Sau khi lấy source, chạy `npm.cmd ci` một lần ở gốc cho toàn bộ workspace. Vite dùng TypeScript của package nội bộ. Khi khởi động backend, TypeScript tự biên dịch package trước ứng dụng NestJS.

Với cấu hình [MongoDB local và môi trường hiện có](PROJECT_CONTEXT.md), mở hai terminal PowerShell. Nếu Nest hoặc Vite đang chạy từ trước khi chuyển package, khởi động lại chúng để nạp cấu hình đường dẫn mới.

```powershell
docker compose --profile local up -d --wait mongo
npm.cmd run start:dev
```

```powershell
npm.cmd run dev:client
```

Mở [frontend](http://localhost:5173), đăng nhập và vào **Dashboard → Portfolio → Trang → Chỉnh sửa**. API local thường ở cổng 3000. Dùng một trang riêng trên Portfolio local có thể công khai. Các bước xuất bản bên dưới thay đổi dữ liệu thật. Không cần gửi email, tải ảnh hay gọi Gemini.

## Kiểm tra giao diện

| Thao tác | Kết quả cần thấy |
| --- | --- |
| Thêm một block rồi mở menu phần trăm ở góc dưới. Dùng ↑ ↓, Enter và Escape. Thử 75%, 100%, 200%. | Menu nổi lên trên thanh công cụ, cùng màu với giao diện. Dấu ✓ đi theo mức zoom. Escape đóng menu và giữ lựa chọn. |
| Chọn một block nhỏ hoặc khoanh hai block. Bấm Shift+2 rồi Shift+1 khi con trỏ ở canvas. | Vùng chọn được căn vào giữa, sau đó cả trang vừa khung. Khi bỏ chọn, mục vừa vùng chọn bị vô hiệu hóa. Giới hạn zoom 10–400%. |
| Dùng con lăn, trackpad, Space + kéo và công cụ bàn tay. Dùng Tab tới khung vẽ rồi cuộn bằng bàn phím. | Canvas di chuyển được cả hai chiều mà không có hai dải cuộn mặc định. Tay nắm đổi chiều rộng trang vẫn còn. |
| Tạo nhiều block, cuộn Layers và Thuộc tính, rời chuột khỏi panel. | Thanh cuộn mảnh nằm trên nội dung, tự ẩn sau khoảng 800 ms. Khung vẽ không dịch ngang. |
| Chọn Heading, chỉnh căn chữ và kích cỡ. Thử đổi màu HEX, thanh màu, độ mờ, ẩn/hiện. Kéo ngang chữ Máy tính cạnh ô số chiều rộng rồi nhập 390 và nhấn Enter. | Nhóm nút, bộ chọn và nhãn số phản hồi đúng. Undo/Redo phục hồi thay đổi thuộc tính. Đổi chiều rộng canvas không sửa nội dung. |
| Nhấp phải block, dùng phím mũi tên và Escape. Mở Chèn, Dữ liệu, Cài đặt trang rồi mở một menu con. Thử gõ A và Delete vào ô tìm kiếm. | Menu nằm trong màn hình. Escape đóng lớp đang mở. Gõ phím trong ô nhập không chèn hoặc xóa block. |
| Đổi sáng/tối và VI/EN, thử cửa sổ hẹp. | Menu, biểu tượng, viền focus và các dòng đang chọn đọc được. Không xuất hiện danh sách trắng với chữ nhạt như ảnh cũ. |

## Đối chiếu CSS, nháp và bản công khai

1. Thêm **Columns** có ba ô, mỗi ô một Heading khác nhau. Trong **Chung** đặt cấu trúc ba ô. Trong **Kiểu → Bố cục → Số cột** đặt riêng tablet 2, điện thoại 1. Đổi khoảng cách, độ mờ, viền và hover để dễ nhận biết.
2. Chuyển **Xem trước**, nhập các độ rộng sau. Giữ cửa sổ trình duyệt ở desktop trong khi đổi chiều rộng khung.

   | Chiều rộng | Mong đợi |
   | --- | --- |
   | 1280 và 992 px | Ba cột |
   | 991 và 768 px | Hai cột, ô thứ ba xuống hàng |
   | 767 và 390 px | Một cột, vẫn đủ ba tiêu đề |

3. Đặt lại giá trị số cột trên điện thoại. Trang nhận hai cột từ tablet. Chọn **Tự động** để lấy lại tỷ lệ gốc, rồi đặt lại một cột. Thử ẩn một block riêng trên điện thoại. Nút mắt trong Layers chỉ ẩn khi chỉnh sửa.
4. **Lưu nháp → Xuất bản**. Mở URL của trang trong tab khác. Trong DevTools → Network, xem phản hồi API trang công khai. Tìm `page.compiledCss`, `page.styleVersion` và `page.layout`. Với lưới trên, CSS có `grid-template-columns`, `@media` và bộ chọn `data-cms-style`.
5. Dùng chế độ đổi kích thước của DevTools trên trang công khai. So sánh sáu độ rộng trên. Trong Elements → Computed xem `grid-template-columns` của lưới. Không có request tải lại layout chỉ vì resize. Trong editor, phần Xem trước dùng `@container cms-page` theo khung thiết kế.
6. Đổi mobile thành hai cột, chỉ lưu nháp. Tải lại tab công khai, vẫn phải là một cột. Hủy nháp, kiểm tra editor trở về một cột. Làm lại và xuất bản, tải lại tab công khai, lúc này phải là hai cột. `styleVersion` là phiên bản compiler, không tăng sau từng lần lưu.
7. Với trang có danh sách động, thử ít nhất hai Entry thật đã cấp quyền. Chỉnh viền và khoảng cách của block mẫu. Mỗi bản ghi phải có nội dung riêng nhưng dùng chung kiểu. Kiểm tra cả trạng thái danh sách rỗng và trang chi tiết.
8. Mở một trang cũ chưa xuất bản lại. API phải trả CSS được biên dịch từ layout đang công khai. Mở trang không ghi vào MongoDB. CSS có thể là chuỗi rỗng nếu không có quy tắc cần sinh.

## Phạm vi kỹ thuật

- [Điều khiển dùng chung](../client/src/components/ui) dùng Radix UI, Tailwind và màu của dashboard. Menu có nền riêng để đọc được trên canvas sáng lẫn tối. Nút cùng nhóm dùng viền focus, dấu chọn và nhãn. Chuyển động ngắn tôn trọng cài đặt giảm chuyển động. Thanh cuộn ẩn chỉ áp dụng cho khung thiết kế, không áp dụng toàn bộ website.
- [Layout Core](../packages/layout-core) chứa định nghĩa block, giới hạn lưới, kiểu dữ liệu, truy vấn, breakpoint và [compiler](../packages/layout-core/compiler.ts). NestJS và React đọc cùng mã TypeScript. Package không phụ thuộc React, NestJS hay DOM.
- [Khi xuất bản](../src/pages/pages.repository.ts), backend ghi CSS và phiên bản vào cùng lần cập nhật layout. [API công khai](../src/public/public.service.ts) trả CSS cho React đặt vào thẻ `style`. Không có file CSS riêng trên ổ đĩa. CSS chỉ dùng thuộc tính đã cho phép và ID đã xử lý cho selector.
- CSS điều khiển Grid, Flex, kích thước khung, hiển thị, viền, bóng, hiệu ứng và các thuộc tính chữ của Heading/Description như cỡ, căn, khoảng cách. Thuộc tính riêng của từng component như biến thể nút, biểu tượng hoặc gradient vẫn do React xử lý khi vượt breakpoint bằng `matchMedia`. Canvas đang chỉnh sửa dùng chiều rộng khung để giữ công cụ kéo thả và số đo đúng. Ẩn bằng CSS không phải cơ chế phân quyền.
