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

## Tài liệu liên quan

Xem [tiến độ](PROGRESS.md) và [kế hoạch chung](REFACTOR_PLAN.md) để tiếp tục.
Các vấn đề quyền truy cập, sitemap và đếm bài nằm ở TD-01 đến TD-03 trong
[danh sách technical debt](TECHNICAL_DEBT.md).
