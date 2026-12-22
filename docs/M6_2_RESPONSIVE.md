# M6.2 · Bố cục và kiểu theo chiều rộng

Một Page giữ chung nội dung, cây block, liên kết, Query và Binding. Mỗi block có thể đổi kiểu theo chiều rộng. Một thay đổi trên màn hình lớn truyền xuống màn hình nhỏ cho đến khi gặp giá trị được đặt riêng.

| Chế độ | Phạm vi trên website | Nút chọn nhanh | Kế thừa |
| --- | --- | --- | --- |
| Máy tính | Từ 992 px | 1280 px | Thuộc tính gốc |
| Máy tính bảng | 768–991 px | 768 px | Máy tính |
| Điện thoại | Dưới 768 px | 390 px | Máy tính bảng rồi máy tính |

Đây là ba khoảng do dự án chọn. Cách kế thừa, đặt lại từng thuộc tính và kéo cạnh khung tham khảo [Webflow Breakpoints](https://help.webflow.com/hc/en-us/articles/33961300305811-Breakpoints-overview). Cách dùng chung cấu trúc và thay đổi riêng kích thước, hướng, khoảng cách hoặc hiển thị tham khảo [Framer Academy](https://www.framer.com/academy/lessons/framer-fundamentals-breakpoints).

## Ví dụ với ba thẻ dự án

1. Mở editor, chọn **Máy tính** và thêm block Columns. Vào **Chung** để tạo ba ô, đặt mỗi thẻ vào một ô. Số ô và thứ tự thuộc về cấu trúc chung.
2. Chuyển sang **Máy tính bảng**. Vào **Kiểu → Bố cục → Số cột**, chọn 2. Thẻ thứ ba xuống hàng. Có thể giảm khoảng cách ở nhóm Khoảng cách.
3. Chuyển sang **Điện thoại** và đặt số cột là 1. Nếu dùng Flex, đổi hướng sang `column`. Tiêu đề, ảnh và nguồn động vẫn dùng chung với desktop.
4. Nhập chiều rộng từ 240 đến 3840 px hoặc kéo cạnh phải canvas. So sánh 767 với 768 và 991 với 992. Zoom chỉ thay đổi tỷ lệ quan sát. Điều chỉnh chiều rộng mới đổi chế độ.
5. Đặt lại số cột ở điện thoại để nhận hai cột từ tablet. Chọn **Tự động** nếu muốn dùng lại tỷ lệ gốc của các ô thay vì nhận hai cột từ tablet.
6. Xem trước, **Lưu nháp**, sau đó **Xuất bản** khi sẵn sàng. Bản nháp lưu chung cả ba chế độ. Xem [M5](M5_PAGE_DRAFTS.md) và [M6](M6_DYNAMIC_CONTENT.md).

## Tìm và chỉnh kiểu

- Tab **Chung** sửa nội dung, đích liên kết, số ô và các thuộc tính chung. Tên neo và JSON cũng dùng chung. Kéo đổi thứ tự sẽ tác động đến mọi chiều rộng.
- Tab **Kiểu** cho biết chế độ đang chỉnh. Có thể tìm theo tên thuộc tính hoặc nhóm. Dấu chấm ở nút thiết bị báo block đang có giá trị riêng. Số ở cây Layers cho biết số giá trị riêng của chế độ hiện tại.
- Các trường tùy block gồm kiểu chữ, màu, căn chỉnh, khoảng cách, hướng Flex, độ rộng ảnh và kiểu hiển thị. Dùng nút đặt lại của trường để bỏ một ghi đè. Nút **Xóa ghi đè** chỉ bỏ các giá trị trong lớp responsive hiện tại của block. Ở desktop, các trường gốc trong `props` vẫn giữ nguyên.
- Khung ngoài hỗ trợ kích thước, giới hạn min/max, viền, góc, bóng, độ đậm và hiệu ứng khi rê chuột. Có thể chọn kích thước tự động, vừa nội dung, lấp đầy hoặc nhập độ dài. Các hiệu ứng nâng, phóng và mờ tuân theo tùy chọn giảm chuyển động của trình duyệt.
- **Mắt trong Layers** chỉ ẩn tạm khi thiết kế. **Kiểu → Hiển thị** được lưu và tác động tới trang xuất bản. Chọn lại từ Layers để hiện block. Nếu lớp cha bị ẩn thì các lớp con cũng không xuất hiện. Ẩn theo chiều rộng không bảo vệ dữ liệu. Muốn chặn truy cập, chỉnh quyền nguồn theo [M3](M3_PROJECT_SOURCES.md).
- Ẩn một phần tử Flex giải phóng chỗ của nó. Lưới cố định giữ vị trí ô. Khi đặt số cột hiển thị, lưới chia đều các cột và giữ tỷ lệ cũ để dùng lại ở chế độ tự động.

## Dữ liệu và giới hạn

Cấu hình nằm trên từng `LayoutSection`. Ví dụ rút gọn dưới đây mô tả một lưới ba ô, bỏ qua cây con.

```json
{
  "id": "works",
  "type": "columns",
  "props": { "columns": "3", "gap": "lg" },
  "responsive": {
    "desktop": { "maxWidthCss": "1200px" },
    "tablet": { "gridColumns": 2, "gap": "md" },
    "mobile": { "gridColumns": 1, "padding": "8px 12px" }
  }
}
```

- [Hợp đồng dùng chung](../packages/layout-core/responsive.ts) giới hạn khóa, kiểu, giá trị và đơn vị. Server kiểm tra qua [inspectLayout](../src/dynamic/layout-contract.ts). Giá trị sai trong `responsive` bị từ chối. Trường này là tùy chọn, không cần chuyển đổi Page cũ.
- [Lệnh sửa kiểu](../client/src/features/editor/styleCommands.ts) ghi từng thay đổi vào lịch sử layout. Các thuộc tính component gốc tiếp tục nằm trong `props`. Khung ngoài dùng `responsive.desktop`. Hai chế độ nhỏ chỉ lưu phần thay đổi. Xóa lớp rỗng thay vì ghi đè bằng giá trị kế thừa.
- [M6.2.1](M6_2_1_EDITOR_UI.md) thêm CSS khi publish, media query trên trang công khai và container query khi xem trước. Các thuộc tính riêng cần React nhận thông báo khi vượt breakpoint.
- [Bộ dựng trang](../client/src/core/renderer/responsive.tsx) dùng chiều rộng của canvas trong editor và chiều rộng cửa sổ trên trang công khai. Điều chỉnh chiều rộng không giả lập hệ điều hành, chiều cao thiết bị hay thao tác cảm ứng. Đơn vị vh vẫn theo chiều cao cửa sổ trình duyệt.
- Chưa chạy build hoặc kiểm thử M6.2 theo yêu cầu. Xem [task 30](../task/task-30.md).
