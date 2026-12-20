# Kế hoạch refactor PostType và Post

Đợt đầu tập trung vào backend NestJS. Giữ nguyên hợp đồng HTTP với client,
tên model, collection, index, dữ liệu MongoDB và các quy tắc hiện hành.
Không cần migration hay cấu hình AI.

## Đợt 1 đã triển khai

1. **PostType và danh tính tác giả.** Dùng `@CurrentUser()` như Pages và
   Portfolios. Đưa các truy vấn theo `authorId` vào `PosttypeRepository`.
   Giữ quy tắc tạo slug trong PostType.
2. **Xóa kèm bài viết.** Chỉ khi xóa được PostType của tác giả, gọi
   `PostsService.removeByPostType`. Bỏ đăng ký model Post ở PosttypeModule.
3. **Quy tắc của Post.** Dùng chung `POST_STATUS` cho DTO và schema. Tách cách
   tạo slug, khởi tạo layout và tính `publishedAt` cho tạo mới và cập nhật.
4. **Truy vấn Post.** Gom CRUD, lọc, sắp xếp và tăng lượt xem vào
   `PostsRepository`. Giữ cách xử lý lỗi trong `PostsService`.
5. **Đọc bài công khai.** Chuyển việc lấy danh sách, mở bài và đọc dữ liệu
   sitemap vào `PublishedPosts`. Giữ phần ghép portfolio, trang và hồ sơ ở Public.
6. **Rà soát diff.** Đối chiếu route, DTO, query, provider và các nơi gọi
   với source cũ. Không chạy build, test hay gọi dịch vụ bên ngoài.

## Các hành vi cần giữ

| Luồng | Hành vi hiện tại |
| --- | --- |
| PostType | Lọc theo tác giả. Tìm, sửa hoặc xóa không khớp trả về `null`. |
| Tạo Post | Mặc định `draft`, slug có hậu tố thời gian, layout có `sections` rỗng. |
| PATCH Post | Chỉ tính lại ngày khi có status. Giữ giá trị gửi lên nếu không tính được ngày mới. |
| Quản lý Post | Danh sách mới nhất trước, lọc tùy chọn theo `postTypeId`. Tìm, sửa, xóa không khớp trả 404. Tăng view không phát sinh 404. |
| Public | Chỉ đọc bài `published`. Khi mở bài, lấy kèm PostType và lưu lượt xem trước khi trả kết quả. |

## Các việc cần quyết định riêng

- Hiện các thao tác quản lý Post sau khi tạo chưa lọc theo tác giả.
  Bổ sung giới hạn này sẽ thay đổi quyền truy cập.
- Sitemap lọc theo `portfolio` dù schema Post chỉ khai báo `authorId`. Truy vấn
  đếm bài trong danh sách portfolio so sánh tác giả với chuỗi. Cần thống nhất
  quan hệ và kiểu ID trước khi sửa hai truy vấn này.

## Các đợt đề xuất tiếp theo

Mỗi dòng là một thay đổi độc lập để review. Đợt 1 chưa sửa các phần dưới đây.

| Thứ tự | Phạm vi | Kết quả mong muốn |
| --- | --- | --- |
| 2 | Portfolios | Đưa truy vấn và chuyển đổi ObjectId vào một nơi. Giữ nguyên phân biệt 403, 404 và lỗi trùng slug. |
| 3 | Pages | Dùng truy vấn của Portfolios để xác định chủ sở hữu. Chuyển việc cập nhật `portfolio.pages` về Portfolios và giữ nguyên lỗi 404 của Pages. |
| 4 | Public | Tách truy vấn tổng hợp danh sách portfolio khỏi xử lý URL, sitemap và metadata. Giữ nguyên phân trang. |
| 5 | Client | Tách PostType và upload khỏi `client/src/services/post.service.ts`, sau đó tách phần quản lý trạng thái tương ứng trong `postStore.ts`. |
| 6 | AI | Tách lần lượt phân loại yêu cầu, dựng prompt và tính khác biệt layout khỏi `AiService`. Giữ nguyên dữ liệu trao đổi với nhà cung cấp. |
