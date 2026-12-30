# Phát triển sau refactor

Mục tiêu đầu tiên là để một tài khoản tạo được Collection độc lập với website, nhập Entry rồi chọn nội dung chia sẻ cho từng Project. Quyết định mô hình nằm ở [kiến trúc](ARCHITECTURE.md#mo-hinh-dich). [M0](M0_BASELINE.md) ghi lại hợp đồng Blog cũ. TD-01, TD-14, [M1](M1_COLLECTIONS.md), [M2](M2_SCHEMA_FORMS.md) và [M3](M3_PROJECT_SOURCES.md) đã hoàn thành. Đã xử lý TD-04, TD-13, TD-07 và TD-08. [M4](M4_BLOCKS_EDITOR.md) đã hoàn thành. [M5 rút gọn](M5_PAGE_DRAFTS.md) và [M6](M6_DYNAMIC_CONTENT.md) đã hoàn thành. M6.1 đã push. M6.2 và M6.2.1 đã triển khai cùng [npm Workspaces](../task/task-37.md). [M6.3](M6_3_COMPONENT_LIBRARY.md) đã triển khai. [M6.4](M6_4_GLOBAL_COMPONENTS.md) đã push. [M6.5](M6_5_VISITOR_LISTS.md) đã push. [M6.6](M6_6_TEMPLATES.md) đã push. [M7](M7_LOGIC.md) đã push. [M7.1](M7_1_CONTENT_MIGRATION.md) đã push sau khi chuyển dữ liệu local. [M8](M8_FORMS.md) đã push cùng điều hướng Collections. [M8.1](M8_1_DESIGN_SYSTEM.md) đã push. [M8.2](M8_2_DASHBOARD_NAVIGATION.md) đã hoàn thành trên nhánh refactor. [M8.3](M8_3_PRODUCT_UX.md) đã hoàn thành trên nhánh refactor. Tiếp theo là M9.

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
| [M5 · Nháp và xuất bản](M5_PAGE_DRAFTS.md) · Đã xong | Một nháp cho mỗi Page, gồm cả slug, SEO, AIO và giao diện. | Lưu và hủy nháp giữ nguyên trang công khai. Xuất bản cập nhật toàn bộ nội dung cùng lúc. |
| [M6 · Nội dung động](M6_DYNAMIC_CONTENT.md) · Đã xong | Tạo query và binding trên nguồn đã cấp quyền. Hỗ trợ danh sách lặp, trang chi tiết và chuyển một card tĩnh thành mẫu. | Một mẫu hiển thị nhiều Entry. Cả luồng thiết kế trước và nhập liệu trước đều giữ nội dung khi đổi nguồn. |
| [M6.1 · Trình thiết kế](M6_1_EDITOR.md) | Cải thiện thanh công cụ, Layers, Insert, canvas, đường dẫn block, menu, phím tắt, thuộc tính và kéo thả. | Thao tác trên cây và canvas đồng bộ. Chỉnh sửa được trang cũ và mẫu động. |
| [M6.2 · Responsive và Style System](M6_2_RESPONSIVE.md) | Thiết lập CSS theo breakpoint, khoảng cách, kích thước và hiệu ứng. | Một trang có thể có kiểu khác nhau ở desktop, tablet và mobile. |
| [M6.2.1 · UI editor, Layout Core và CSS Compiler](M6_2_1_EDITOR_UI.md) | Chuẩn hóa điều khiển Radix UI + Tailwind, tách package dùng chung và biên dịch CSS khi xuất bản. | Preview theo khung thiết kế, public theo viewport. CSS bản công khai độc lập với nháp. |
| [M6.3 · Thư viện component](M6_3_COMPONENT_LIBRARY.md) | Đã triển khai 45 loại block cùng thư viện chèn, chờ nghiệm thu thủ công. | Chèn và cấu hình được các block mới trong cả editor và runtime. |
| [M6.4 · Global Component và Theme](M6_4_GLOBAL_COMPONENTS.md) | Đã triển khai thư viện, vị trí chung và theme theo Project. Chờ nghiệm thu thủ công. | Cập nhật một thành phần dùng chung trên các Page sử dụng nó. |
| [M6.5 · Tìm kiếm, lọc và phân trang](M6_5_VISITOR_LISTS.md) | Đã triển khai cục bộ và kiểm tra trên MongoDB Docker, Chrome. | Tìm và chuyển trang trong đúng phạm vi nguồn đã cấp. |
| [M6.6 · Template](M6_6_TEMPLATES.md) | Đã push thư viện riêng, tạo Page và Project từ mẫu. | Bản sao độc lập, chưa xuất bản và không tự cấp quyền đọc dữ liệu gốc. |
| [M7 · Hành vi](M7_LOGIC.md) | Đã push biến, luồng sự kiện, điều kiện, hành động UI, tải danh sách và tạo Entry nháp với quyền chủ sở hữu. | Quiz chạy trên Preview và trang công khai. Có nhật ký biến, kiểm tra tham chiếu, phát hiện vòng gọi và giới hạn bước. |
| [M7.1 · Hợp nhất dữ liệu Blog](M7_1_CONTENT_MIGRATION.md) | Đã chuyển dữ liệu MongoDB local và gỡ hai module cũ. Backend và client đã dùng API mới. | Đã thử khôi phục, kiểm tra quyền, lượt xem và URL. DB đích chạy độc lập với kho cũ. |
| [M8 · Form Builder và Submission](M8_FORMS.md) | Đã push form, kiểm tra dữ liệu và hộp thư theo dự án. | Gửi được form thật, báo lỗi theo trường và kiểm soát quyền xem phản hồi. |
| [M8.1 · UI dùng chung](M8_1_DESIGN_SYSTEM.md) | Dùng shadcn/ui, Radix UI và Tailwind cho điều hướng, bảng, trạng thái và xác nhận. | Collections và hộp thư dùng chung khung trang. Dashboard, editor và block công khai dùng chung Breadcrumb. |
| [M8.2 · Điều hướng dashboard](M8_2_DASHBOARD_NAVIGATION.md) | Giữ thanh trên, thanh bên và đường dẫn nhất quán ở Dự án, Collections, Blog, hộp thư và Media. | Chuyển mục trên desktop và mobile, giữ cảnh báo khi rời trang quyền dự án. |
| [M8.3 · Trải nghiệm quản lý và xuất bản](M8_3_PRODUCT_UX.md) | Hướng dẫn tạo website, xem trước trang chủ, thống kê Collections, bảo vệ nội dung đang sửa và kiểm tra hiển thị. | Xem đúng dữ liệu theo tài khoản, sửa quyền từ cảnh báo, lưu nháp và xuất bản độc lập. |
| M9 · AI Website Builder | Tạo nhiều trang, schema, kết nối và giao diện từ yêu cầu. | Người dùng xem lại kết quả, xác nhận quyền và chọn khi nào xuất bản. |

<a id="pham-vi-m5"></a>

## Phạm vi M5

[M5 rút gọn](M5_PAGE_DRAFTS.md) đã thêm nháp và xuất bản theo Page. Chưa lưu lịch sử Undo/Redo, revision nội dung hay release riêng. M6 và M7 không yêu cầu khôi phục phiên bản.

- M6 lưu cấu hình Query và Binding trong layout, tra Entry theo nguồn được Project cấp quyền qua [PublishedEntries](../src/content/published-entries.ts). Server kiểm tra lại quyền mỗi lần đọc. Không lưu bản sao dữ liệu đã cấp quyền vào cấu hình block.
- M7 có thể gắn sự kiện và hành động vào cây block hiện tại. Quyền ghi vẫn cần được kiểm tra trên server. Số revision dùng để chống ghi đè cấu hình nguồn của M3 vẫn giữ nguyên.
- Xem lại M5 khi cần duyệt trước khi phát hành hoặc khôi phục bản cũ.

## Điều kiện chuyển dữ liệu và phát hành

- Chỉ đối chiếu trên nguồn thật được cấp quyền. Không dùng mock thay dịch vụ. Ghi riêng kết quả đọc code, kiểm tra hàm, build và tích hợp thật.
- Lập danh sách site đang lấy bài theo tác giả. Chủ dữ liệu xác nhận từng liên kết trước khi bật ProjectDataSource. Không tự gán bài vào site đầu tiên hay mặc định chia sẻ cho mọi Project.
- Dùng bản sao được cấp quyền để so số bản ghi, liên kết, URL, phân quyền và giá trị trước/sau. Tách trường hợp mơ hồ khỏi danh sách đủ điều kiện. Chuẩn bị khôi phục và kiểm tra đường đọc cũ trước khi chuyển.
- Mỗi phần hoàn thành thêm một file mới trong [task](../task), cập nhật [tiến độ](PROGRESS.md) và bằng chứng nghiệm thu. Migration, đổi index, merge và deploy là các bước riêng.
