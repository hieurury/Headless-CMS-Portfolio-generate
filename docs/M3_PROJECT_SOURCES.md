# M3 · Project, Page và nguồn Collection

## Thử từ dashboard

1. Vào **Collections** để nhập bản ghi custom hoặc **Tạo Blog** để tạo loại bài và viết bài độc lập với website. Lưu các bản ghi cần chia sẻ ở trạng thái published. Blog cho phép chọn trước các trường tùy chỉnh tại **Trường công khai**.
2. Trong **Collections**, chọn thẳng tên website dưới **Nguồn dự án** ở thanh bên. Trên điện thoại, mở menu ở góc trên trái. Bấm **Nguồn dự án** để xem toàn bộ website, trạng thái và số nguồn. Cũng có thể bấm **Nguồn dữ liệu** ở trang Portfolio.
3. Chọn **Kết nối Collection** rồi tìm Collection. Mỗi nguồn mới ở chế độ riêng tư với danh sách bản ghi và trường trống. Chọn quyền, phạm vi và trường được đọc trong từng tab. **Lưu quyền dự án** áp dụng thay đổi trên tất cả các tab. Đổi tab không tự lưu. Thử tải lại sau khi lưu để kiểm tra tab đang chọn và các quyền đã cấp.
4. Với hai Project cùng dùng Blog, thử chọn **Bài nổi bật đã xuất bản** ở site thứ nhất và **Tất cả bản đã và sẽ xuất bản** ở site thứ hai. Đối chiếu trang chủ, URL chi tiết, số bài trong Explore, metadata và sitemap. Chọn tab của nguồn công khai trên dự án đã xuất bản rồi bấm **Mở API đang công khai** để xem dữ liệu theo quyền đã lưu.
5. Gỡ nguồn khỏi một site và lưu. Kiểm tra site kia và danh sách gốc. Việc ngắt nguồn hoặc xóa Project giữ nguyên Collection và Entry.

## Website cũ và xác nhận quyền

| Trạng thái | Cách đọc |
| --- | --- |
| `legacy` | Portfolio tạo trước M3 chưa có `sourcePolicy`. Giữ đường đọc Blog đã xuất bản theo tác giả trong lúc chủ tài khoản đối chiếu. Danh sách Project đánh dấu **Cần duyệt quyền cũ**. Nguồn custom không được tự cấp quyền. |
| `scoped` | Chỉ đọc các nguồn đã cấp quyền cho Project. Tạo mới qua cả hai API đều ghi danh sách trống từ phiên bản 1. Gỡ nguồn cuối cùng vẫn ở chế độ scoped. |

**Lần lưu đầu tiên trên site cũ thay toàn bộ quyền đọc Blog theo tác giả.** Chủ tài khoản phải xác nhận và lưu đủ những nguồn muốn giữ. Nếu lưu danh sách rỗng, mọi bài Blog biến mất khỏi website đó. Sau khi chuyển, cấp lại quyền bằng cách chọn nguồn cụ thể. API không cho chuyển về legacy. Không có migration hay tự cấp quyền khi khởi động.

## Dữ liệu và API

Giữ các document `portfolios` và `pages`, ID, slug, URL, bố cục và index cũ. Trong API Project, `_id` thành `id`, `owner` thành `ownerId`, `meta` của Portfolio thành `settings`, `page.portfolio` thành `projectId`. Khi tạo hoặc sửa thông tin Project, dùng DTO Portfolio hiện có với khóa `meta`. Mỗi phần tử `portfolios.sourcePolicy.sources[]` là một ProjectDataSource. Một lần thay quyền ghi nguyên tử trong một document với điều kiện khớp ID, chủ sở hữu và phiên bản.

Các endpoint quản lý dùng JWT, tiền tố `/api/v1`.

| Đường dẫn | Thao tác |
| --- | --- |
| `/projects`, `/projects/:id` | GET danh sách hoặc chi tiết, POST tạo, PATCH sửa, DELETE xóa. Danh sách và chi tiết có mode, revision, sources. |
| `/projects/:projectId/pages`, `/projects/:projectId/pages/:pageId` | GET, POST, PATCH, DELETE theo hợp đồng Page với ID Project. Dùng lại PagesService của Portfolio. |
| `PUT /projects/:id/sources` | Thay toàn bộ danh sách nguồn. Phiên bản cũ hoặc thiếu xác nhận ở website legacy trả 409. Đọc lại trước khi gửi thay đổi tiếp theo. |

Ví dụ cấu trúc body. Thay ID bằng giá trị thật từ `GET /collections` và `GET /collections/:id/entries`. Dùng revision mới nhất từ GET Project. Tạo website qua cả hai API phải gửi 1–3 danh mục trong `categories`.

```json
{
  "revision": 1,
  "confirmLegacy": false,
  "sources": [{
    "collectionId": "00000000000000000000001f",
    "access": "public",
    "scope": "selected",
    "entryIds": ["000000000000000000000029"],
    "fieldIds": ["000000000000000000000033"]
  }]
}
```

- Mỗi Collection chỉ có một nguồn trong một Project. Server xác định kind. Khi PUT, gửi các trường trong ví dụ và bỏ kind. Giới hạn 100 nguồn, 1.000 ID bản ghi, 200 ID trường cho mỗi nguồn.
- `access` nhận `private` hoặc `public`. Chỉ website đã xuất bản, nguồn public và bản ghi published mới được đọc công khai. Mọi thao tác ghi cần chủ sở hữu. Đổi bài về nháp có hiệu lực ở lần đọc trực tiếp kế tiếp.
- `selected` đọc các ID đã chọn. `published` gồm cả bản ghi xuất bản trong tương lai. `featured` yêu cầu cờ isFeatured của Blog. `equals` dành cho custom, truyền thêm `filterFieldId` và `equals`. Trường lọc phải được phép đọc, nằm ở cấp gốc và thuộc kiểu text, number hoặc boolean. Giá trị so sánh phải đúng kiểu. Ngoài selected, entryIds phải rỗng.
- Nguồn Blog trả tiêu đề, slug, ảnh và trích đoạn ở danh sách. Chi tiết theo ID trả thêm `blog.layout`. Trường tùy chỉnh phải được duyệt ở cả PostType và nguồn Project. Thu hồi tại PostType ảnh hưởng ngay đến các nguồn đã lưu. Tên trùng và khóa ngoài schema bị ẩn.
- Custom cấp quyền theo ID trường con, kể cả bên trong mảng object. Một trường JSON được chọn sẽ chia sẻ toàn bộ JSON. Không công khai trường relation. ID bản ghi và ID Collection có mặt cả khi danh sách trường trống.

## Đọc công khai

Gọi `GET /api/v1/public/user/:username/:portfolioSlug/sources/:collectionId/entries` hoặc thêm `/:entryId` để đọc chi tiết. Dùng ID Collection làm định danh nguồn trong Project. API trả 404 khi không có quyền, khi site chưa xuất bản hoặc khi bản ghi nằm ngoài phạm vi. Không cần JWT cho dữ liệu được công khai.

[BlogReads](../src/content/blog-reads.ts) dùng chung điều kiện lấy bài cho hub, chi tiết, metadata, Explore, sitemap và nguồn Blog. Explore đếm bài sau khi phân trang. Sitemap chỉ liệt kê URL của trang đã có tuyến truy cập. Custom cung cấp dữ liệu qua [PublishedEntries](../src/content/published-entries.ts), chưa tự tạo URL, card hay trang chi tiết. Việc gắn dữ liệu vào block thuộc M6. Cache trung gian có thể còn giữ XML hoặc metadata cũ đến hết hạn.

## Kiểm tra

- [Ca HTTP M3](../test/m0/project-sources.ts) dùng cùng NestJS, JWT và database kiểm tra riêng trên MongoDB Docker như M1–M2. Chạy `npm run test:m0`.
- Chạy `node --test client/test/collection-forms.test.mjs client/test/project-sources.test.mjs` để kiểm tra chuyển đổi dữ liệu, lựa chọn trường và payload phía client.
- Xem [ERD](ARCHITECTURE.md#erd-hien-tai) và [nhật ký M3](../task/task-21.md). Chưa có thao tác chuyển dữ liệu website thật.
