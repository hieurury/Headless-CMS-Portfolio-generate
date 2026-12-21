# Phát triển sau refactor

Mục tiêu đầu tiên là để một tài khoản tạo được Collection độc lập với website, nhập Entry rồi chọn nội dung chia sẻ cho từng Project. Quyết định mô hình nằm ở [kiến trúc](ARCHITECTURE.md#mo-hinh-dich). [M0](M0_BASELINE.md) ghi lại hợp đồng Blog cũ. TD-01, TD-14, [M1](M1_COLLECTIONS.md), [M2](M2_SCHEMA_FORMS.md) và [M3](M3_PROJECT_SOURCES.md) đã hoàn thành. Đã xử lý TD-04, TD-13, TD-07 và TD-08. [M4](M4_BLOCKS_EDITOR.md) đã hoàn thành. Hoãn M5, tiếp theo là M6 và M7.

## Đợt đầu · Quyền truy cập và M1

| Thứ tự | Phạm vi một thay đổi | Điều kiện nghiệm thu |
| --- | --- | --- |
| 1 | TD-01. Lập bảng quyền theo hành động cho Post và PostType. Truyền ID tác giả từ JWT xuống các thao tác quản trị. Kiểm tra cả PostType được chọn khi tạo hoặc đổi loại. | Hai tài khoản riêng chỉ thao tác được trên nội dung của mình. Quyết định rõ phản hồi 403 hoặc 404, rà đường đọc public riêng. |
| 2 | TD-14. Liệt kê nơi trả customFieldsData, đề xuất danh sách field công khai và quyền xem trước. Đánh dấu trường cũ chưa có chính sách để chủ sở hữu duyệt. | Cùng quy tắc phía server cho list, detail và nguồn dữ liệu. Field nội bộ bị loại khỏi phản hồi công khai kể cả khi client yêu cầu trực tiếp. |
| 3 | TD-04 và TD-13. Tách hai thay đổi xử lý xóa loại nội dung và liên kết trang. Lập báo cáo dữ liệu mồ côi trước mọi thao tác sửa dữ liệu. | Có quy tắc chạy lại khi một bước thất bại. Ngắt kết nối không xóa dữ liệu dùng chung. |
| 4 | M1a. Vẽ bảng hai chiều giữa Posttype và CollectionDefinition, Post và Entry. Chốt ID, chủ sở hữu, khóa schema và cách lưu trường Blog. | Đối chiếu tên collection vật lý, index, ref, populate và lookup. Chưa đổi tên collection hay chạy migration. |
| 5 | M1b. Tạo kiểu chung và bộ chuyển đổi Blog. Dùng repository hiện có dưới lớp tương thích. Đưa title, excerpt, coverImage, tags và các quy tắc đặc thù Blog về đúng nơi. | Đọc rồi ghi ngược bài cũ giữ ID, slug, trạng thái, ngày, custom field và giá trị rỗng. Collection ngoài Blog có thể không có tiêu đề bài hoặc ảnh bìa. |
| 6 | M1c. Cho hợp đồng cũ đi qua bộ chuyển đổi. Rà API quản trị, public, SEO và kiểu client. So sánh dữ liệu trước khi bật đường đọc mới. | Các màn tạo, sửa và xem bài vẫn hoạt động với dữ liệu cũ. Có thể quay lại đường đọc cũ. Entry chưa cần một Project. |

Xem nhật ký [TD-01](../task/task-15.md), [TD-14](../task/task-16.md) và [M1](../task/task-17.md). Từng thay đổi quyền có tiêu chí riêng và cập nhật mục tương ứng trong [technical debt](TECHNICAL_DEBT.md). Giữ lịch sử M0 để phân biệt lỗi cũ với hành vi mới mong muốn.

## Tiến độ từ M2

| Mốc | Thứ tự triển khai | Kết quả cần trình diễn |
| --- | --- | --- |
| [M2 · Schema và form](M2_SCHEMA_FORMS.md) · Đã xong | Định nghĩa FieldDefinition đệ quy, kiểm tra server theo đường dẫn, rồi sinh form. Hỗ trợ schema phẳng khi mở bản ghi cũ. | Nhập object có mảng object, báo đúng phần tử lỗi, lưu được 0 và false. |
| [M3 · Project và nguồn dữ liệu](M3_PROJECT_SOURCES.md) · Đã xong | Mở rộng màn Collections đã có để quản lý kết nối Project. Ánh xạ Project và Page. Thêm ProjectDataSource cùng quyền, bộ lọc và field được đọc. Dùng chung phạm vi truy vấn cho hub, detail, Explore, sitemap và metadata. | Hai site cùng dùng một Collection với tập Entry khác nhau. Gỡ nguồn khỏi một site vẫn giữ dữ liệu và site kia. Project mới mặc định không có nguồn. Đóng TD-02 và TD-03 theo kết quả. |
| [M4 · Block và editor](M4_BLOCKS_EDITOR.md) · Đã xong | Đối chiếu 8 loại seed, 12 loại AI và 13 loại editor. Chốt khả năng của từng loại, đọc layout cũ, tách runtime khỏi thao tác editor và lịch sử. | Giữ ID và cây con khi mở, sửa, undo, redo, lưu và mở lại. Preview khớp trang công khai. |
| M5 · Phiên bản · Hoãn | Tách draft, revision và release. Xác định nội dung được chốt theo phiên bản và truy vấn trực tiếp. Kiểm tra lại quyền khi rollback. | Đổi nháp không tác động site đang chạy. Quay lại bản trước không khôi phục quyền đã thu hồi. |
| M6 · Nội dung động | Tạo query và binding trên nguồn đã cấp quyền. Hỗ trợ danh sách lặp, trang chi tiết và chuyển một card tĩnh thành mẫu. | Một mẫu hiển thị nhiều Entry. Cả luồng thiết kế trước và nhập liệu trước đều giữ nội dung khi đổi nguồn. |
| M7 · Hành vi | Thêm biến, event, điều kiện, hành động UI rồi hành động dữ liệu. Xác thực quyền ghi, giới hạn số bước và thêm trình xem trạng thái. | Chạy được quiz, xem thay đổi của biến, phát hiện tham chiếu hỏng và dừng vòng lặp. |

<a id="pham-vi-m5"></a>

## Phạm vi M5

Hoãn draft, revision và release độc lập. Không thêm kho lưu lịch sử Undo/Redo. M6 và M7 không yêu cầu khôi phục phiên bản.

- [Page](../src/pages/schemas/page.schema.ts) có một layout. [PublishedPages](../src/pages/published-pages.ts) đọc layout hiện tại của trang đã công khai. Bấm Lưu trên trang đó sẽ cập nhật nội dung khách đọc ở lần tải tiếp theo.
- M6 có thể lưu cấu hình Query và Binding trong layout, tra Entry theo nguồn được Project cấp quyền qua [PublishedEntries](../src/content/published-entries.ts). Cần kiểm tra lại quyền mỗi lần đọc. Không lưu bản sao dữ liệu đã cấp quyền vào cấu hình block.
- M7 có thể gắn sự kiện và hành động vào cây block hiện tại. Quyền ghi vẫn cần được kiểm tra trên server. Số revision dùng để chống ghi đè cấu hình nguồn của M3 vẫn giữ nguyên.
- Xem lại M5 khi cần lưu nháp mà vẫn giữ nguyên site đã công khai, duyệt trước khi phát hành hoặc khôi phục bản cũ.

## Điều kiện chuyển dữ liệu và phát hành

- Chỉ đối chiếu trên nguồn thật được cấp quyền. Không dùng mock thay dịch vụ. Ghi riêng kết quả đọc code, kiểm tra hàm, build và tích hợp thật.
- Lập danh sách site đang lấy bài theo tác giả. Chủ dữ liệu xác nhận từng liên kết trước khi bật ProjectDataSource. Không tự gán bài vào site đầu tiên hay mặc định chia sẻ cho mọi Project.
- Dùng bản sao được cấp quyền để so số bản ghi, liên kết, URL, phân quyền và giá trị trước/sau. Tách trường hợp mơ hồ khỏi danh sách đủ điều kiện. Chuẩn bị khôi phục và kiểm tra đường đọc cũ trước khi chuyển.
- Mỗi phần hoàn thành thêm một file mới trong [task](../task), cập nhật [tiến độ](PROGRESS.md) và bằng chứng nghiệm thu. Migration, đổi index, merge và deploy là các bước riêng.
