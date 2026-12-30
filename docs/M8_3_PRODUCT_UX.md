# M8.3 · Từ dự án đầu tiên đến xuất bản

## Thiết kế

[Phác thảo SVG gồm bốn màn hình](design/M8_3.svg) được dựng trước khi sửa giao diện. Mỗi màn hình nằm trong một nhóm riêng. Figma Starter đã hết lượt MCP khi mở [tệp M8.2](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw/?node-id=7-438). Chưa cập nhật trực tiếp tệp đó. Dữ liệu minh họa trong SVG chỉ dùng để thiết kế.

- [Framer · Review Changes](https://www.framer.com/help/articles/publishing-your-framer-website/) cho người dùng duyệt thay đổi và mở nơi cần sửa. CMS đặt kiểm tra ở cả màn hình dự án và trình chỉnh sửa.
- [Webflow · Trạng thái bản ghi CMS](https://help.webflow.com/hc/en-us/articles/33961230697107-Save-and-publish-Collection-items) giúp người dùng phân biệt xuất bản website với xuất bản từng bản ghi. CMS giữ nguyên các bước xác nhận riêng của dự án, trang và dữ liệu.

## Hành vi

1. **Dự án**. Tài khoản mới có hướng dẫn ba bước. Thẻ mở quản lý khi bấm vào tên hoặc ảnh. Menu Radix chứa thao tác với website và xóa có xác nhận. Ẩn tab trình chiếu đang phát triển. Tên dự án gợi ý slug tiếng Việt không dấu. Đổi tên dự án đã lưu giữ URL cũ. Tên trang “Trang chủ” hoặc “Home” gợi ý đường dẫn `/`.
2. **Ảnh thu nhỏ**. Dashboard tìm trang chủ từ slug chủ dự án đang chỉnh sửa. Khi thẻ gần vùng nhìn, client lấy trang và thiết kế đúng quyền chủ sở hữu, mở rộng component, gọi API xem trước khi có danh sách động. Trình hiển thị dùng khung 1280 × 720 riêng, vô hiệu tương tác, script, video và hành vi chạy khi mở trang. Đây là bản xem trước thu nhỏ tạo khi xem Dashboard. Không lưu ảnh trên ổ đĩa. Nếu chưa có trang chủ, trang trống hoặc tải lỗi, thẻ giải thích trạng thái. Nhãn bản nháp chỉ nội dung người chỉnh sửa đang xem. Thời điểm cập nhật lấy lần sửa gần nhất của dự án và các trang đang liên kết.
3. **Collections**. `GET /api/v1/collections?summary=true` trả thêm `summary.entryCount`, `publishedCount` và `lastUpdatedAt` cho chủ sở hữu. MongoDB giới hạn theo người tạo trước khi nhóm theo Collection. Ngày lấy từ định nghĩa và các bản ghi còn tồn tại. Danh sách dự án đã kết nối được đếm riêng từ quyền nguồn. Không suy ra số bản ghi khách truy cập có thể đọc từ tổng số đã xuất bản. Trên màn hình hẹp, các số liệu nằm dưới tên.
4. **Chưa lưu**. [useUnsavedChanges](../client/src/hooks/useUnsavedChanges.tsx) quản lý yêu cầu rời trang, hủy form và tải lại. Trình duyệt quyết định nội dung hộp thoại khi tải lại. Áp dụng cho các form dự án, trang, Collection, Entry, Blog, quyền và thay đổi của trang hoặc thiết kế trong editor. Giữ nguyên dữ liệu khi người dùng chọn ở lại. Chuyển tab nguồn trong cùng dự án vẫn giữ form.
5. **Xuất bản**. [PublishReview](../client/src/features/publishing/PublishReview.tsx) đọc dữ liệu thật trước khi cho phép xác nhận. Trang được kiểm tra trên phiên bản sắp xuất bản. Dự án được kiểm tra trên các trang đang xuất bản. Các cảnh báo có thể bao gồm thiếu trang chủ, thiết kế hoặc trang có bản nháp, SEO, liên kết chi tiết, nguồn riêng tư, trường thiếu quyền và không còn bản ghi trong phạm vi chia sẻ. Mở liên kết để sửa. Dự án công khai có nút **Kiểm tra hiển thị**. Cảnh báo mang tính hướng dẫn, lỗi tải buộc thử lại. Backend vẫn quyết định quyền và tính hợp lệ khi ghi. Số lượng đọc được tính trước bộ lọc bổ sung trên từng block.
6. **Tải mã theo nhu cầu**. Router tải trang theo đường dẫn. Trường Markdown và BlockNote chỉ tải trình hiển thị tương ứng khi cần. Dùng cùng cấu hình Vite `--mode development` để so sánh. Kích thước file JS chính từ 3.708,29 xuống 1.705,79 kB, gzip từ 1.126,74 xuống 497,17 kB. Những số này không đo tổng lưu lượng của mọi route hoặc tốc độ tải thực tế. Vite còn cảnh báo chunk lớn.

## Kiểm tra thủ công

Chạy `npm run test:manual` tại gốc khi MongoDB Docker của dự án đang hoạt động. Dùng tài khoản thử do lệnh hiển thị. Gõ `q` để xóa cơ sở dữ liệu của phiên. Các tình huống dưới đây tổng hợp từ ma trận QA của agy và các luồng thực tế trong ứng dụng.

| Ca | Thao tác | Kỳ vọng |
| --- | --- | --- |
| 01 | Dùng tài khoản chưa có dự án, chọn Tạo website | Có hướng dẫn, mở được form |
| 02 | Nhập Công ty Đồ Họa, chọn danh mục và lưu. Tạo trang Trang chủ | Slug dự án là `cong-ty-do-hoa`, trang là `/` |
| 03 | Thêm nội dung trang chủ rồi lưu nháp | Dashboard có ảnh thật và nhãn bản nháp. Website giữ bản đã xuất bản |
| 04 | Tài khoản khác mở đường dẫn quản lý dự án trên dashboard của chính họ | Không thể xem dữ liệu hoặc thao tác sửa. Có thông báo và thử lại |
| 05 | Vào Collections, tạo thêm bản ghi, trở lại bảng | Số bản ghi, số đã xuất bản và thời gian cập nhật được đọc lại |
| 06 | So sánh Collections giữa hai tài khoản | Tổng chỉ tính dữ liệu thuộc tài khoản đang dùng |
| 07 | Đổi ngôn ngữ, theme, thu hẹp chiều rộng 320 và 375 px | Thao tác và số liệu vẫn đọc được |
| 08 | Sửa form, bấm Media, nhấn Escape. Thử tải lại và thử lưu thành công | Hủy rời trang giữ dữ liệu, tải lại có cảnh báo, sau lưu không bị hỏi lại |
| 09 | Chọn nguồn công khai nhưng chưa chọn bản ghi. Mở kiểm tra hiển thị | Có chỉ dẫn đến đúng nguồn. Chọn một bản đã xuất bản, lưu, kiểm tra lại số được đọc |
| 10 | Thử kiểm tra dự án riêng tư và trang chưa có SEO | Có cảnh báo, liên kết chỉnh SEO mở đúng trang |
| 11 | Xuất bản trang, sau đó công khai dự án. Sửa và chỉ lưu nháp | Khách chỉ thấy bản đã xuất bản. Công khai dự án không tự xuất bản bản nháp |
| 12 | Mở editor, sửa SEO, thử rời trang rồi ở lại, lưu và xuất bản | Nội dung khi ở lại còn nguyên. Khách thấy phiên bản mới sau xác nhận |
