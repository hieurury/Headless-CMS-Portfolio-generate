# Các vấn đề cần xử lý riêng

Mức ưu tiên dưới đây là đề xuất từ việc đọc code. [Kiểm thử M0](M0_BASELINE.md) đã tái hiện TD-01 (đọc chi tiết), TD-02, TD-03, TD-08, TD-10 và TD-14 trên dữ liệu mẫu. Chưa có kết luận về dữ liệu thật. Khi xử lý một mục, ghi lại quyết định, cách xác minh và commit liên quan.

## Lớp tương thích Blog

Dashboard đã dùng chung API Collection/Entry. [BlogAdapter](../src/content/blog.adapter.ts) vẫn gọi hai service cũ để không đổi ID, slug, lịch xuất bản, trường công khai và lượt xem. [M7.1 · Hợp nhất dữ liệu Blog](M7_1_CONTENT_MIGRATION.md) đã được xếp trước M8. Chưa chạy migration. Hai kho cũ còn hoạt động cho đến khi chuyển và nghiệm thu xong.

## Đã xử lý trong M4

- TD-15 đã hợp nhất danh mục cho 13 loại block, AI được tạo 12 loại. [Ma trận khả năng](M4_BLOCKS_EDITOR.md) và [task 25](../task/task-25.md) ghi quy tắc giữ layout cũ và mức xác minh.

## Đã xử lý trong M3

- TD-04 và TD-13 dùng transaction MongoDB khi xóa loại bài cùng bài viết và khi tạo hoặc xóa Page kèm liên kết. Chưa kiểm kê hoặc sửa dữ liệu cũ.
- TD-08 và TD-07 tách metadata chỉ đọc và đếm lượt xem nguyên tử. Xem [task 24](../task/task-24.md) và [ca HTTP](../test/m0/legacy.e2e-spec.ts).

## Quyền truy cập và tính nhất quán dữ liệu

| ID | Ưu tiên | Quan sát | Việc cần xác minh hoặc quyết định |
| --- | --- | --- | --- |
| TD-01 | Đã sửa | [PostsController](../src/posts/posts.controller.ts) lấy authorId từ JWT cho mọi thao tác dashboard. Trước đây chỉ create truyền ID này. | Xem [task 15](../task/task-15.md) về giới hạn truy cập, loại bài và xóa dây chuyền. |
| TD-14 | Đã sửa | [PublishedPosts](../src/posts/published-posts.ts) giới hạn trường theo ID được chủ loại bài cho phép. | [Task 16](../task/task-16.md) mô tả kiểm tra và cách mở quyền cho dữ liệu cũ. |
| TD-02 | Đã sửa | Sitemap dùng phạm vi của Project, không truy vấn theo trường portfolio bị thiếu trên Post. | [Kiểm tra M3](../test/m0/project-sources.ts) đối chiếu URL với hub và chi tiết của hai site. |
| TD-03 | Đã sửa | Explore dùng cùng điều kiện của PublishedPosts với hub. Mongoose đối chiếu authorId theo kiểu ObjectId. | [Kiểm tra M3](../test/m0/project-sources.ts) đối chiếu số bài, giới hạn bài nổi bật và phân trang. |

## Tính tương thích, số liệu và hiệu năng

| ID | Ưu tiên | Quan sát | Việc cần xác minh hoặc quyết định |
| --- | --- | --- | --- |
| TD-05 | Vừa | [PosttypeSchema](../src/posttype/schema/posttype.schema.ts) đặt slug unique toàn collection. | Xác định phạm vi duy nhất mong muốn. Đổi index cần kế hoạch riêng. |
| TD-06 | Vừa | Post và PostType xử lý ký tự đặc biệt và hậu tố slug khác nhau. | Xác định yêu cầu với tiếng Việt và URL cũ trước khi thống nhất. |
| TD-09 | Vừa | Hồ sơ đếm Page cho từng Portfolio. Sitemap truy vấn trang và bài trong vòng lặp. M3 đếm bài trên từng Project sau khi phân trang Explore, có thêm truy vấn kiểm tra chủ PostType. | Đo số query theo số portfolio và cân nhắc gom truy vấn, giữ thứ tự và quyền công khai. |
| TD-10 | Vừa | [CreatePosttypeDto](../src/posttype/dto/create-posttype.dto.ts) có `description?` và `@IsString()` nhưng thiếu `@IsOptional()`. | Đối chiếu payload thiếu field, null, chuỗi rỗng và ValidationPipe trước khi đổi. |
| TD-11 | Vừa | Đã khai báo kiểu của aggregation Explore, timestamp và metadata. Client còn dùng `any` cho layout và giá trị custom field. | Khai báo kiểu theo projection thực tế, rà field thiếu và dữ liệu cũ. |
| TD-12 | Vừa | Kiểu Post, PostType, Portfolio ở client và DTO backend thay đổi độc lập. | So sánh hợp đồng request và response, tách kiểu lưu trữ khỏi kiểu JSON trước khi chia sẻ type. |

## Quyết định sau Phase 12

Mỗi dòng là một thay đổi riêng có thể kiểm tra độc lập. Kết quả M0 chỉ mô tả dữ liệu mẫu. Các kết luận ghi “đọc code” cần kiểm tra trên môi trường thật trước khi đánh giá ảnh hưởng. Chưa sửa quyền, index hoặc dữ liệu ở phase này.

| ID | Bằng chứng | Quyết định và tiêu chí đóng |
| --- | --- | --- |
| TD-01 | M0 đọc chéo và kiểm tra filter repository | Ưu tiên đầu. Ràng buộc tác giả cho list, detail, update, delete, tăng view và kiểm tra quyền với loại bài đích. Người thứ hai không đọc hoặc thay đổi được dữ liệu riêng. |
| TD-14 | M0 trả internalNote | Trước khi chia sẻ nguồn, thêm quy tắc cho phép công khai từng field. Xác nhận danh sách field cũ với chủ dữ liệu, kiểm tra cả chi tiết, preview và metadata. |
| TD-02 | M0 thiếu bài trong sitemap | Gắn với M3. Sitemap dùng cùng phạm vi đọc nguồn với hub, không thêm portfolioId vào mọi bài. Kiểm tra URL của cả hai site khi ngắt một nguồn. |
| TD-03 | M0 trả số bài khác hub | Rà kiểu BSON thực trước khi đổi lookup. So tổng, danh sách và phân trang Explore với tập bài được cấp quyền ở M3. |
| TD-05 | Đọc unique index được khai báo trên slug | Giữ index hiện tại trong M1. Chỉ đổi sau khi thống kê xung đột và duyệt phạm vi slug cùng cách phục hồi index. |
| TD-06 | Đọc post-write.ts và PosttypeService.create | Đề xuất một quy tắc cho slug mới. Đối chiếu tiếng Việt, ký tự đặc biệt và trùng tên. URL cũ phải tiếp tục hoạt động. |
| TD-09 | Đọc vòng lặp trong PublicService và SitemapService | Đo query theo số site trước khi gom. Giữ phân quyền, thứ tự, ngày lastmod và nội dung XML khi so sánh. |
| TD-10 | M0 thiếu description trả 400 | Xác nhận hợp đồng optional, kiểm tra riêng trường thiếu, null, rỗng và sai kiểu. Thay đồng thời DTO và tài liệu. |
| TD-11 | Đọc kiểu giá trị trong PostFields, public/types và section | Hoàn tất từng phần. Kiểm tra biên JSON với unknown và bộ chuyển đổi theo schema M2 trước khi loại ép kiểu còn lại. |
| TD-12 | Đọc các type client độc lập với DTO | M1 lập bảng ánh xạ request và response, kiểm tra sự khác nhau của ID, ngày, kiểu optional và dữ liệu populate. |
| TD-15 | So sánh ba registry ở [task 7](../task/task-7.md) | Đã xử lý trong [M4](M4_BLOCKS_EDITOR.md). Giữ image và badge khi đồng bộ, chỉ xóa loại built-in đã loại bỏ. |
| TD-16 | Đọc [SST](../sst.config.ts) và cấu hình Nest | Kiểm tra đường cấp hai khóa JWT theo từng môi trường trước phát hành. Không in giá trị hoặc thay khóa khi refactor. |
| TD-17 | M4 đã tải riêng editor. Gói JS chính còn khoảng 3,40 MB sau minify. | Đã kiểm tra mở trực tiếp và tải lại trang. Cần đo thời gian hiển thị đầu và phân tích các thư viện lớn còn trong gói chính. |
| TD-18 | Khi kiểm tra M4, `npm.cmd audit --omit=dev` trong client báo 21 cảnh báo, gồm 1 critical ở Vite, 19 high và 1 moderate. | Rà [manifest](../client/package.json) và lockfile. Phân biệt công cụ build, dev server và mã tới trình duyệt. Đánh giá cập nhật Vite, Axios, React Router và phụ thuộc gián tiếp trong thay đổi riêng, chạy lại audit, build và các luồng trình duyệt. |
| TD-19 | [M6.5](M6_5_VISITOR_LISTS.md) đã chuyển lọc, sắp xếp và phân trang danh sách sang MongoDB, giữ kiểm tra slug trên toàn nguồn. [Đã đo với 10.000 Entry](../task/task-49.md). | Theo dõi chi phí đếm và tìm kiếm chuỗi với tải đồng thời. Mỗi thao tác còn đọc cả Page. Bảng chọn Entry, sitemap và mẫu chi tiết vẫn có thể đọc toàn bộ nguồn. |
