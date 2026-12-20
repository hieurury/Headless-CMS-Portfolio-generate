# Kiến trúc Headless CMS

Backend là một ứng dụng NestJS gồm các module theo nghiệp vụ. Mỗi thay đổi cần giữ được hành vi mà controller và client đang dựa vào. [Kế hoạch](REFACTOR_PLAN.md) mô tả phần chưa chuyển đổi.

## Trách nhiệm trong một module

| Thành phần | Quyết định tại đây | Ví dụ |
| --- | --- | --- |
| Controller và DTO | Route, guard, tham số, lấy JWT qua `@CurrentUser()`, validation | [PortfoliosController](../src/portfolios/portfolios.controller.ts) |
| Service | Thứ tự thao tác, kiểm tra quyền, default nghiệp vụ, lỗi HTTP | [PortfoliosService](../src/portfolios/portfolios.service.ts) |
| Hàm nghiệp vụ | Chuẩn bị dữ liệu nhiều bước có thể đọc độc lập với MongoDB | [post-write.ts](../src/posts/post-write.ts) |
| Repository | Chuyển ObjectId, filter, sort, populate, save, cập nhật quan hệ | [PortfoliosRepository](../src/portfolios/portfolios.repository.ts) |
| Truy vấn công khai | Bộ lọc xuất bản và danh sách field cần cho từng màn hình | [PublishedPortfolios](../src/portfolios/published-portfolios.ts), [PublishedPosts](../src/posts/published-posts.ts) |
| Schema | Cấu trúc lưu trữ, default, index, tham chiếu model | [PortfolioSchema](../src/portfolios/schemas/portfolio.schema.ts) |

Tách hàm khi có quy tắc cần đọc, dùng lại hoặc thay đổi độc lập. Với Portfolio, fallback danh mục chỉ có một dòng nên nằm ở `create`. Với Post, tạo slug và xác định ngày xuất bản có nhiều nhánh nên nằm ở `post-write.ts`.

## Quan hệ giữa các module sau Phase 2

```mermaid
flowchart LR
  PosttypeModule --> PostsModule
  PagesModule --> PortfoliosModule
  PublicModule --> PortfoliosModule
  PublicModule --> PostsModule
  PublicModule --> PosttypeModule
  PublicModule --> AccountsModule
```

- **PostType và Post.** Chỉ khi xóa được loại bài của tác giả mới gọi `PostsService.removeByPostType`. Public cần model Posttype trên cùng kết nối để `populate('postTypeId')`. Xem [ghi chú Phase 1](refactor-posttype-post.md).
- **Portfolios và Pages.** Portfolios export `PortfoliosService` và `PublishedPortfolios`. Repository là nội bộ. Pages giữ đăng ký model Page. Portfolios tham chiếu tên model `Page` để populate, nên không cần import ngược PagesModule.
- **Public.** Các route portfolio, page và post dùng chung `resolvePublishedPortfolio`. Public còn dùng PortfolioModel cho hai lệnh aggregate của Explore. PageModel vẫn phục vụ navigation, chi tiết trang và sitemap. Xem Phase 3 và 4 trước khi bỏ đăng ký model.

## Hợp đồng Portfolio cần giữ

| Luồng | Điều kiện và kết quả |
| --- | --- |
| Tạo portfolio | Kiểm tra slug trong cùng owner. Trùng trả 409. Khi không có danh mục, dùng `['technology']`. DTO vẫn kiểm tra 1–3 phần tử nếu truyền mảng. |
| Danh sách quản trị | Lọc owner, sắp xếp `createdAt` giảm dần. Populate Page với `title slug order isPublished`. |
| Chi tiết, sửa, xóa | Tìm theo ID và populate đầy đủ Page. Thiếu portfolio trả 404. Sai owner trả 403. Chỉ kiểm tra slug khi thay đổi và loại trừ chính tài liệu đang sửa. |
| PATCH và DELETE | PATCH gán field rồi gọi `save()` để giữ validation và middleware. DELETE trả `{ deleted: true }`. Giữ nguyên hành vi với các Page liên quan. |
| Route con Pages | `requireForPages` tìm theo cả owner và ID, không populate. Thiếu hoặc sai owner đều trả 404. Sau khi kiểm tra, chỉ cung cấp `addPage` và `removePage` trên portfolio vừa chọn. |
| Đọc công khai | Tìm hồ sơ theo username chữ thường, sau đó lọc owner, slug và `isPublished: true`. Thiếu hồ sơ hoặc portfolio trả 404 tương ứng. Danh sách và sitemap chỉ đọc portfolio đã xuất bản. |

### Thứ tự ghi quan hệ Page

1. Khi tạo, kiểm tra quyền và trùng slug, lưu Page, thêm ID vào mảng `portfolio.pages` rồi lưu portfolio.
2. Khi xóa, kiểm tra quyền và tìm Page theo cả ID và portfolio. Gỡ ID bằng `$pull` trước khi xóa Page.
3. Hai thao tác ghi trong mỗi luồng chưa cùng transaction. Xem [TD-13](TECHNICAL_DEBT.md) trước khi đổi thứ tự hoặc cách ghi.

## Khác biệt giữa các luồng đọc

Truy vấn quản trị có thể trả về Mongoose document với dữ liệu populate. Truy vấn public chọn các field cần thiết với `lean()` khi chỉ đọc. Riêng `PublishedPosts.openBySlug` còn ghi lượt xem. Khi dùng lại cho metadata, phải tính đến tác động này. Các vấn đề đã biết nằm trong [technical debt](TECHNICAL_DEBT.md).
