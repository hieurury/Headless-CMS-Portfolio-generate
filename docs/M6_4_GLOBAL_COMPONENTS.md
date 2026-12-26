# M6.4 · Thành phần và thiết kế dùng chung

Một Project có một thư viện riêng. Chọn khối trên trang, tạo bản gốc rồi chèn bản liên kết vào các trang khác. Khi xuất bản thiết kế, mọi bản đang liên kết nhận cấu trúc và kiểu mới. Người xem thấy thay đổi ở lần tải trang tiếp theo.

## Cách sử dụng

1. Trong editor, chọn một khối tĩnh hoặc một Section chứa nhiều khối. Nếu còn ảnh chờ tải, hãy lưu trang trước.
2. Mở **Dùng chung** trên thanh công cụ hoặc tab **Chung** ở cột trái. Đặt tên và bấm **Tạo và liên kết khối đã chọn**. Khối đang chọn trở thành bản liên kết, vẫn giữ vị trí và tên lớp.
3. Bấm **Lưu nháp thiết kế**. Lưu nháp trang để giữ liên kết trên trang này. Nút lưu chính của trang cũng lưu thay đổi thiết kế đang chờ trước khi lưu trang.
4. Chọn **Xuất bản thiết kế** để công khai phiên bản chung. Khi thêm liên kết mới vào một Page, xuất bản cả Page đó để công khai vị trí mới. Nếu một thành phần mới chưa được xuất bản, backend từ chối xuất bản trang tham chiếu tới nó.
5. Trên Page thứ hai, tìm theo tên trong bảng chèn hoặc bấm dấu cộng ở tab Chung. Bảng chèn hỗ trợ kéo thả, tìm kiếm và đánh dấu yêu thích. Biểu tượng bút mở bản gốc trên canvas riêng.
6. Chọn một bản liên kết. Ở cột phải, đổi một trường chữ để chỉ thay đổi bản đó. **Đặt lại** cho phép trường tiếp tục theo bản gốc. **Tách thành khối độc lập** giữ nội dung và kiểu đang dùng. Những màu liên kết theme vẫn tiếp tục theo theme. Lưu và xuất bản Page để áp dụng các thay đổi riêng.
7. Để sửa toàn dự án, bấm **Sửa bản gốc**. Có thể thêm, xóa và sắp lại các khối con. Giữ một khối gốc duy nhất. Canvas bản gốc có lịch sử Undo/Redo, lựa chọn và hàng đợi tải ảnh riêng. **Lưu nháp thiết kế** ở đây lưu toàn bộ thiết kế đang chỉnh. Bấm **Xuất bản thiết kế** sau khi xem trước.

## Phạm vi lưu và xuất bản

| Tác vụ | Nơi lưu | Khi nào khách thấy |
| --- | --- | --- |
| Chèn, di chuyển, tách bản liên kết hoặc chỉnh chữ riêng | Bản nháp Page | Khi xuất bản Page |
| Chỉnh bản gốc, theme, chỉ định Header và Footer | Bản nháp thiết kế của Project | Khi xuất bản thiết kế |
| Ẩn vị trí Header hoặc Footer tự động trên một trang | Bản nháp Page | Khi xuất bản Page |
| Lưu trữ thành phần | Thư viện Project | Liên kết cũ vẫn hoạt động. Mục đã lưu trữ được ẩn khỏi bảng chèn. |

**Đầu trang và chân trang.** Chọn hai bản gốc khác nhau tại tab Chung. Nếu trang đã có một bản liên kết tới thành phần được chỉ định, hệ thống giữ vị trí đã đặt và không tự chèn thêm. Tùy chọn ẩn theo Page chỉ tác động vị trí tự động. Nếu trang cũ có header tĩnh tự xây, hãy kiểm tra và bỏ bản tĩnh trùng trước khi áp dụng cho toàn dự án.

**Theme.** Có bốn màu liên kết, phông tiêu đề, phông nội dung, cỡ chữ nền và bán kính góc cho Button kiểu mặc định. Chọn một màu đã đặt trong bảng thuộc tính block để tạo liên kết. Phím chọn màu riêng cho phép bỏ liên kết. Màu chủ đạo áp dụng cho nút solid chưa đặt nền riêng. Chủ đề hiển thị trong phạm vi Page. Xóa một màu chung sẽ bỏ giá trị của biến đó, nên kiểm tra các trường còn dùng màu trước khi xuất bản.

## Hợp đồng dữ liệu

- [Portfolio](../src/portfolios/schemas/portfolio.schema.ts) giữ `design.revision`, `design.draft` và `design.published`. Chủ dự án đọc qua `GET /api/v1/portfolios/:portfolioId/design`. Khi dự án chưa có thiết kế, revision là 0.
- Ghi nháp qua `PUT /api/v1/portfolios/:portfolioId/design/draft` với `{ revision, design }`. Xuất bản qua `POST /api/v1/portfolios/:portfolioId/design/publish` với `{ revision }`. Cả hai lần ghi đối chiếu revision và chủ sở hữu. Lỗi 409 yêu cầu tải lại trước khi ghi tiếp.
- [Layout Core](../packages/layout-core/design.ts) mở rộng tham chiếu `global-component` chứa `componentId` và danh sách thay đổi chữ theo `nodeId` và `field`. Mỗi bản có ID và điểm neo riêng. Xóa khối con rồi tạo lại sẽ sinh ID mới. Nội dung riêng gắn với ID cũ không tự chuyển sang khối mới.
- [PublicService](../src/public/public.service.ts) chỉ đọc theme và các bản gốc cần dùng từ thiết kế đã xuất bản. Các trang có liên kết biên dịch CSS từ cây đã mở rộng trước khi nhân dữ liệu Entry. Các trang còn lại dùng CSS đã lưu theo cơ chế hiện tại. Phiên bản kiểu là 3.
- Mỗi bản gốc có tối đa 300 nút và độ sâu 24 tính từ gốc 0. Một thiết kế có tối đa 100 bản gốc và 900.000 byte JSON. Không cho lồng bản liên kết trong bản gốc, gắn query hoặc binding Entry vào bản gốc. Chỉ các trường chữ được cho phép mới có thể sửa riêng. Thiết kế dùng chung áp dụng cho Page của Project, chưa bao gồm màn hình chi tiết Blog cũ.
- Khi xuất bản thiết kế, [ProjectDesignService](../src/portfolios/project-design.service.ts) kiểm tra các layout công khai bằng cursor trước khi ghi. Không sửa từng Page và không tự xuất bản bản nháp Page. Kiểm tra revision của thiết kế và thao tác xuất bản Page là các thao tác riêng.

## Tự kiểm tra

Dùng Project có hai Page A và B, làm theo [hướng dẫn chạy](PROJECT_CONTEXT.md). Không cần thêm biến môi trường cho M6.4. Khởi động lại backend để nạp API mới và chạy giao diện development.

1. Tạo một Section có Heading, Description và Button trên A. Liên kết với B theo các bước trên. Đổi tiêu đề riêng trên B. Lưu và xuất bản cả hai trang.
2. Sửa nội dung mô tả và tiêu đề của bản gốc rồi chỉ lưu nháp thiết kế. Xem Preview của A và B, đối chiếu với tab công khai đã tải lại. Sau khi xuất bản thiết kế, hai mô tả phải đổi và tiêu đề riêng trên B phải giữ nguyên. Thử đặt lại tiêu đề, tách B và sửa bản gốc thêm lần nữa.
3. Gán Header và Footer rồi kiểm tra một trang đã chèn thủ công. Thử ẩn tự động trên B và xuất bản B. Kiểm tra menu, điểm neo và hai bản liên kết cùng trang ở ba độ rộng.
4. Đặt màu chính, màu phụ, màu chữ, nền và phông. Đổi màu chính đã liên kết trong một khối, kiểm tra cả hai trang. Chuyển VI/EN, sáng/tối và thử điều hướng bằng bàn phím.
5. Mở hai tab editor cùng Project, lưu thiết kế từ tab thứ nhất rồi thử ghi từ tab thứ hai. Tab cũ phải báo xung đột. Thử một tài khoản khác và kiểm tra không đọc được thiết kế của chủ Project. Xem response API công khai để xác nhận không chứa thư viện gốc hay bản nháp.
6. Kiểm tra một Page cũ chưa có thiết kế, trang danh sách Entry và trang chi tiết. Kiểm tra trạng thái bản nháp khi chuyển qua lại giữa sửa bản gốc và sửa trang.

## Nguồn tham khảo

Luồng chỉnh bản gốc và tách bản liên kết tham khảo [Webflow Components overview](https://help.webflow.com/hc/en-us/articles/33961303934611-Components-overview). Việc cho phép từng bản đổi một số trường và quản lý kiểu chữ trong dự án tham khảo [Framer Component Variables](https://www.framer.com/academy/lessons/component-variables-in-framer) và [Framer Text Styles](https://www.framer.com/academy/lessons/framer-fundamentals-text-styles).
