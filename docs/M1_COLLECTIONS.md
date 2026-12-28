# M1 · Collection và Entry

Một tài khoản có thể lưu nhiều tập dữ liệu độc lập với website. Mỗi Entry thuộc đúng một Collection. [ContentService](../src/content/content.service.ts) chọn nơi ghi theo định nghĩa thuộc người đang đăng nhập. Lỗi kết nối hay lỗi ghi được trả về cho người gọi. Không sao chép dữ liệu giữa hai nơi lưu.

## Ánh xạ hai chiều của Blog

| MongoDB và API cũ | API Collection | Khi ghi lại |
| --- | --- | --- |
| `posttypes._id`, `posts._id` | `id` | ObjectId trên MongoDB, chuỗi hex trong JSON. Chỉ đọc, giữ nguyên khi PATCH. |
| `authorId` | `createdBy` | Lấy chủ sở hữu từ `sub` trong JWT, kiểm tra khi đọc và ghi. |
| `postTypeId` | `collectionId` | Lấy từ đường dẫn. API dashboard dùng ID. Chi tiết public vẫn populate đối tượng loại bài đã lọc. |
| `name`, `description` của Posttype | `name`, `description` | Có thể sửa riêng, giữ slug và ID trường. |
| `customFieldsSchema[]._id, name, label, type, options` | `fields[].id, key, label, schema.type, schema.options` | Kiểu và tùy chọn cũ giữ nguyên. Định nghĩa Blog vẫn tạo qua `/posttype`. |
| `Posttype.slug`, `publicFieldIds` | `blog.slug`, `blog.publicFieldIds` trên Collection | Giữ slug. Chỉ chủ sở hữu cấp và thu hồi quyền qua `PATCH /posttype/:id/public-fields`. |
| `customFieldsData` | `data` | PATCH Entry chỉ ghi các khóa gửi lên. PATCH /posts cũ vẫn thay cả object nếu gửi customFieldsData. Giữ 0, false và chuỗi rỗng. |
| `status`, `publishedAt` | `status`, `publishedAt` | EntryStatus gồm draft, scheduled, published, archived. Ngày lưu dưới dạng Date, truyền dạng ISO. Gửi lại published qua API mới giữ ngày xuất bản cũ nếu không chỉ định ngày mới. |
| `title, excerpt, coverImage, tags, readingTime, isFeatured` | Các thuộc tính trong `entry.blog` | Chỉ Blog yêu cầu title khi tạo. Khi sửa, trường bỏ qua vẫn giữ giá trị. |
| `slug, layout, seoMeta, viewCount` | Các thuộc tính trong `entry.blog` | Chỉ đọc ở API mới. Blog giữ cơ chế tạo slug, bố cục và bộ đếm cũ. |
| `createdAt`, `updatedAt` | Cùng tên | Do Mongoose quản lý, ngày tạo giữ nguyên. |

[BlogAdapter](../src/content/blog.adapter.ts) gọi PosttypeService và PostsService. Hai model Mongoose vẫn là Posttype và Post, dùng collection `posttypes` và `posts` với index unique `slug_1`. Giữ `ref: 'Posttype'` và populate ở PublishedPosts. Từ [M3](M3_PROJECT_SOURCES.md), Explore và sitemap đọc Blog theo phạm vi Project.

Vào Dashboard → Collections để tạo Blog hoặc Collection tùy chỉnh. [BlogLibrary](../client/src/features/collections/BlogLibrary.tsx) và [BlogEntryPage](../client/src/features/collections/BlogEntryPage.tsx) nhận trực tiếp Collection và Entry. [blog.service.ts](../client/src/features/collections/blog.service.ts) dùng API Collections cho mọi thao tác quản lý. URL cũ có `postTypeId` và `/posts/:entryId/edit` vẫn mở được. Không còn store Post/PostType trên client.

Ví dụ, “Works” là một Collection Blog, “Work 1” là một Entry của Works. MongoDB giữ nguyên document loại bài ở `posttypes`, bài ở `posts`. BlogAdapter giữ nguyên ID, chuyển `postTypeId` thành `collectionId` và đưa tiêu đề vào `entry.blog.title`. Không nhân đôi dữ liệu sang `entries`.

## API mới

Mọi route dưới đây dùng tiền tố `/api/v1` và JWT. Truy cập tài nguyên khác chủ hoặc Entry nằm sai Collection trả 404. Không thể gán người tạo hoặc Project qua body.

| Route | Thao tác |
| --- | --- |
| `GET /collections` | Danh sách riêng của tài khoản, phân biệt `kind` là `blog` hoặc `custom`. |
| `POST /collections` | Tạo Collection custom. Mỗi khóa duy nhất, server sinh ID trường. |
| `POST /collections/blog` | Tạo Collection Blog với schema trường của Blog. |
| `GET /collections/blog/entries`, `GET /collections/blog/entries/:entryId` | Đọc Blog của chủ sở hữu cho hồ sơ hoặc liên kết cũ thiếu Collection ID. |
| `PATCH /collections/:id/public-fields` | Chọn trường Blog công khai theo ID. |
| `DELETE /collections/:id` | Xóa Collection Blog và bài viết của cùng chủ trong giao dịch. |
| `GET /collections/:id`, `PATCH /collections/:id` | Đọc định nghĩa hoặc sửa tên và mô tả. |
| `GET /collections/:id/entries`, `POST /collections/:id/entries` | Liệt kê hoặc tạo Entry. |
| `GET`, `PATCH`, `DELETE /collections/:id/entries/:entryId` | Đọc, cập nhật từng phần hoặc xóa một Entry. |

Ví dụ tạo Collection bằng `POST /api/v1/collections`

```json
{
  "name": "Questions",
  "fields": [
    { "key": "question", "label": "Câu hỏi", "required": true, "schema": { "type": "text" } },
    { "key": "points", "label": "Điểm", "schema": { "type": "number" } },
    { "key": "active", "label": "Đang dùng", "schema": { "type": "boolean" } }
  ]
}
```

Dùng `id` vừa nhận trong `POST /api/v1/collections/:id/entries`

```json
{ "data": { "question": "Thủ đô Việt Nam là gì?", "points": 0, "active": false } }
```

Dữ liệu custom nằm ở `collection_definitions` và `entries`. Server kiểm tra trường bắt buộc, khóa lạ và kiểu text, number, boolean. Kể cả khi status là published, Entry custom chưa xuất hiện ở bất kỳ website nào. M1 chưa cho thay schema hoặc xóa Collection qua API chung. [M2](M2_SCHEMA_FORMS.md) bổ sung schema lồng nhau, màn Collections và sinh form. Xem [M3](M3_PROJECT_SOURCES.md) về kết nối nguồn dữ liệu của Project.

## Đối chiếu

Chạy `npm run test:m0` với MongoDB Docker đã cấu hình ở 127.0.0.1:27018. Bộ kiểm tra tạo database riêng theo từng lần chạy, dùng Nest, JWT và MongoDB thật với bộ dữ liệu kiểm soát được. Chỉ database đó bị xóa khi kết thúc. Xem [nhật ký](../task/task-17.md) về phạm vi xác minh. Chưa thực hiện migration hay kiểm kê dữ liệu cá nhân.
