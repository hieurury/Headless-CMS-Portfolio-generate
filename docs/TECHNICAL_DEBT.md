# Các vấn đề cần xử lý riêng

Mức ưu tiên dưới đây là đề xuất từ việc đọc code. [Kiểm thử M0](M0_BASELINE.md) đã tái hiện TD-01 (đọc chi tiết), TD-02, TD-03, TD-08, TD-10 và TD-14 trên dữ liệu mẫu. Chưa có kết luận về dữ liệu thật. Khi xử lý một mục, ghi lại quyết định, cách xác minh và commit liên quan.

## Quyền truy cập và tính nhất quán dữ liệu

| ID | Ưu tiên | Quan sát | Việc cần xác minh hoặc quyết định |
| --- | --- | --- | --- |
| TD-01 | Khẩn | [PostsController](../src/posts/posts.controller.ts) có JWT. Ngoài create, các route quản trị không truyền tác giả cho [PostsRepository](../src/posts/posts.repository.ts). | Xác định quyền theo tác giả, quyền dùng chung và hành vi khi truy cập chéo tài khoản. Rà cả quyền chọn PostType khi tạo hoặc đổi loại. |
| TD-14 | Cao | [Chi tiết bài công khai](../src/posts/published-posts.ts) trả cả customFieldsData, bao gồm trường mẫu internalNote. Schema cũ chưa có chính sách ẩn trường. | Xác định danh sách field được công khai cho từng nguồn. Áp dụng ở backend cho cả danh sách lẫn chi tiết. Không suy ra quyền chỉ từ tên trường. |
| TD-02 | Cao | [Sitemap bài viết](../src/posts/published-posts.ts) lọc theo `portfolio`. [PostSchema](../src/posts/schemas/post.schema.ts) không khai báo trường này. Hub lấy bài theo tác giả. | [Mô hình đích](ARCHITECTURE.md#mo-hinh-dich) đã chốt Entry thuộc Collection, Project kết nối qua Data Source. Còn xác định phạm vi chia sẻ bài cũ cho từng website và đối chiếu hub, chi tiết, sitemap, Explore, metadata trước khi đổi query. |
| TD-03 | Cao | [Explore](../src/public/portfolio-discovery.ts) so sánh `authorId` với chuỗi từ `$toString`. Schema lưu ObjectId. | Xác định kiểu thực tế của dữ liệu cũ lẫn mới và so sánh số bài với hub. |
| TD-04 | Cao | [Xóa PostType](../src/posttype/posttype.service.ts) rồi xóa các Post là hai thao tác riêng. | Xác định cách phục hồi nếu bước sau thất bại, kiểm tra hỗ trợ transaction và quy tắc với bài của tác giả khác. |
| TD-13 | Cao | [PagesService](../src/pages/pages.service.ts) ghi Page và thay đổi `portfolio.pages` ở hai bước. | Xác định nguồn dữ liệu chuẩn và cách khôi phục tham chiếu thiếu hoặc thừa khi gián đoạn. Đánh giá ghi đồng thời trước khi đổi cách cập nhật. |

## Tính tương thích, số liệu và hiệu năng

| ID | Ưu tiên | Quan sát | Việc cần xác minh hoặc quyết định |
| --- | --- | --- | --- |
| TD-05 | Vừa | [PosttypeSchema](../src/posttype/schema/posttype.schema.ts) đặt slug unique toàn collection. | Xác định phạm vi duy nhất mong muốn. Đổi index cần kế hoạch riêng. |
| TD-06 | Vừa | Post và PostType xử lý ký tự đặc biệt và hậu tố slug khác nhau. | Xác định yêu cầu với tiếng Việt và URL cũ trước khi thống nhất. |
| TD-07 | Vừa | Mở bài public đọc, tăng rồi lưu `viewCount`. Route tăng view quản trị dùng `$inc`. | Xác minh mất lượt khi đọc đồng thời và yêu cầu với giá trị trả về. |
| TD-08 | Vừa | `getMetadataByPath` gọi `findPublicPost`, sau đó `openBySlug` lưu lượt xem. | Chốt cách tính lượt với bot, preview và người đọc trước khi tách đường đọc metadata. |
| TD-09 | Vừa | Hồ sơ đếm Page cho từng Portfolio. Sitemap truy vấn trang và bài trong vòng lặp. | Đo số query theo số portfolio và cân nhắc gom truy vấn, giữ thứ tự và quyền công khai. |
| TD-10 | Vừa | [CreatePosttypeDto](../src/posttype/dto/create-posttype.dto.ts) có `description?` và `@IsString()` nhưng thiếu `@IsOptional()`. | Đối chiếu payload thiếu field, null, chuỗi rỗng và ValidationPipe trước khi đổi. |
| TD-11 | Vừa | Đã khai báo kiểu của aggregation Explore, timestamp và metadata. Client còn dùng `any` cho layout và giá trị custom field. | Khai báo kiểu theo projection thực tế, rà field thiếu và dữ liệu cũ. |
| TD-12 | Vừa | Kiểu Post, PostType, Portfolio ở client và DTO backend thay đổi độc lập. | So sánh hợp đồng request và response, tách kiểu lưu trữ khỏi kiểu JSON trước khi chia sẻ type. |

## Quyết định sau Phase 12

Mỗi dòng là một thay đổi riêng có thể kiểm tra độc lập. Kết quả M0 chỉ mô tả dữ liệu mẫu. Các kết luận ghi “đọc code” cần kiểm tra trên môi trường thật trước khi đánh giá ảnh hưởng. Chưa sửa quyền, index hoặc dữ liệu ở phase này.

| ID | Bằng chứng | Quyết định và tiêu chí đóng |
| --- | --- | --- |
| TD-01 | M0 đọc chéo và kiểm tra filter repository | Ưu tiên đầu. Ràng buộc tác giả cho list, detail, update, delete, tăng view và kiểm tra quyền với loại bài đích. Người thứ hai không đọc hoặc thay đổi được dữ liệu riêng. |
| TD-14 | M0 trả internalNote | Trước khi chia sẻ nguồn, thêm quy tắc cho phép công khai từng field. Xác nhận danh sách field cũ với chủ dữ liệu, kiểm tra cả chi tiết, preview và metadata. |
| TD-04 | Đọc PosttypeService.remove | Tách luồng xóa nhiều bản ghi. Chốt chính sách giữ hoặc xóa Entry và khả năng transaction. Khi thử lại sau lỗi giữa hai bước, không mất bài ngoài phạm vi. |
| TD-13 | Đọc PagesService.create và remove | Lập báo cáo tham chiếu hai chiều, đề xuất nguồn chuẩn, sau đó mới xử lý khôi phục. Kiểm tra tạo song song và xóa lặp. |
| TD-02 | M0 thiếu bài trong sitemap | Gắn với M3. Sitemap dùng cùng phạm vi đọc nguồn với hub, không thêm portfolioId vào mọi bài. Kiểm tra URL của cả hai site khi ngắt một nguồn. |
| TD-03 | M0 trả số bài khác hub | Rà kiểu BSON thực trước khi đổi lookup. So tổng, danh sách và phân trang Explore với tập bài được cấp quyền ở M3. |
| TD-05 | Đọc unique index được khai báo trên slug | Giữ index hiện tại trong M1. Chỉ đổi sau khi thống kê xung đột và duyệt phạm vi slug cùng cách phục hồi index. |
| TD-06 | Đọc post-write.ts và PosttypeService.create | Đề xuất một quy tắc cho slug mới. Đối chiếu tiếng Việt, ký tự đặc biệt và trùng tên. URL cũ phải tiếp tục hoạt động. |
| TD-08 | M0 ghi nhận một view khi gọi metadata | Tách truy vấn chỉ đọc sau khi chốt chính sách bot. Đếm trước và sau GET meta, không tính lại khi preview. |
| TD-07 | Đọc openBySlug và PostsRepository | Sau TD-08, dùng cập nhật nguyên tử cho lượt hợp lệ. Đo N lượt đồng thời và kiểm tra số trả về còn đúng hợp đồng. |
| TD-09 | Đọc vòng lặp trong PublicService và SitemapService | Đo query theo số site trước khi gom. Giữ phân quyền, thứ tự, ngày lastmod và nội dung XML khi so sánh. |
| TD-10 | M0 thiếu description trả 400 | Xác nhận hợp đồng optional, kiểm tra riêng trường thiếu, null, rỗng và sai kiểu. Thay đồng thời DTO và tài liệu. |
| TD-11 | Đọc kiểu giá trị trong PostFields, public/types và section | Hoàn tất từng phần. Kiểm tra biên JSON với unknown và bộ chuyển đổi theo schema M2 trước khi loại ép kiểu còn lại. |
| TD-12 | Đọc các type client độc lập với DTO | M1 lập bảng ánh xạ request và response, kiểm tra sự khác nhau của ID, ngày, kiểu optional và dữ liệu populate. |
| TD-15 | So sánh ba registry ở [task 7](../task/task-7.md) | M4 thêm ma trận khả năng render, edit, generate và lưu. Rà riêng image, badge trước khi thay danh sách purge. |
| TD-16 | Đọc [SST](../sst.config.ts) và cấu hình Nest | Kiểm tra đường cấp hai khóa JWT theo từng môi trường trước phát hành. Không in giá trị hoặc thay khóa khi refactor. |
| TD-17 | Build Vite báo JS chính khoảng 3,61 MB sau minify | Đo tải trang khách, cân nhắc lazy-load editor. Đối chiếu route trực tiếp và thời gian hiển thị đầu. |
