# Các vấn đề cần xử lý riêng

Mức ưu tiên dưới đây là đề xuất từ việc đọc code. Chưa có kết quả chạy thử để kết luận mức ảnh hưởng trên dữ liệu thật. Khi xử lý một mục, ghi lại quyết định, cách xác minh và commit liên quan.

## Quyền truy cập và tính nhất quán dữ liệu

| ID | Ưu tiên | Quan sát | Việc cần xác minh hoặc quyết định |
| --- | --- | --- | --- |
| TD-01 | Khẩn | [PostsController](../src/posts/posts.controller.ts) có JWT. Ngoài create, các route quản trị không truyền tác giả cho [PostsRepository](../src/posts/posts.repository.ts). | Xác định quyền theo tác giả, quyền dùng chung và hành vi khi truy cập chéo tài khoản. Rà cả quyền chọn PostType khi tạo hoặc đổi loại. |
| TD-02 | Cao | [Sitemap bài viết](../src/posts/published-posts.ts) lọc theo `portfolio`. [PostSchema](../src/posts/schemas/post.schema.ts) không khai báo trường này. Hub lấy bài theo tác giả. | Chốt bài thuộc tác giả hay từng portfolio. Đối chiếu sitemap và hub của chủ có nhiều portfolio trước khi đổi query. |
| TD-03 | Cao | [Explore](../src/public/public.service.ts) so sánh `authorId` với chuỗi từ `$toString`. Schema lưu ObjectId. | Xác định kiểu thực tế của dữ liệu cũ lẫn mới và so sánh số bài với hub. |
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
| TD-11 | Vừa | Public và client còn ép kiểu `any`, nhất là timestamp, aggregation và layout. | Khai báo kiểu theo projection thực tế, rà field thiếu và dữ liệu cũ. |
| TD-12 | Vừa | Kiểu Post, PostType, Portfolio ở client và DTO backend thay đổi độc lập. | So sánh hợp đồng request và response, tách kiểu lưu trữ khỏi kiểu JSON trước khi chia sẻ type. |
