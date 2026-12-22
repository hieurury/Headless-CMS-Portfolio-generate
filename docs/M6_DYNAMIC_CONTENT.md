# M6 · Danh sách và trang chi tiết động

Một thẻ trong Page có thể hiển thị nhiều dự án. **Query** chọn Entry, chẳng hạn sáu dự án có `featured = true`. **Binding** chỉ định mỗi phần trên thẻ sẽ hiển thị trường nào, chẳng hạn tiêu đề lấy từ `name`. Chủ website vẫn chỉnh bố cục của một thẻ.

[Nháp của Page](M5_PAGE_DRAFTS.md) giữ cấu hình mẫu. Trang đã xuất bản đọc dữ liệu hiện hành mỗi lần khách tải trang. Xuất bản Entry mới hoặc thu hồi quyền nguồn có thể thay đổi website ngay khi người xem tải lại, kể cả khi Page đang có bản nháp khác.

## Dùng Collection có sẵn

1. Trong **Dashboard → Collections**, tạo Collection Works với tên, slug, ảnh và cờ nổi bật. Nhập và xuất bản vài Entry có slug khác nhau, ví dụ `studio` và `bookstore`.
2. Trong **Nguồn dữ liệu Project**, cấp quyền công khai các Entry và trường cần dùng cho website theo [M3](M3_PROJECT_SOURCES.md). Nếu chỉ muốn hai dự án có thể xem được, chọn chính hai Entry này ở nguồn. Bộ lọc của danh sách chỉ quyết định thẻ nào xuất hiện trên trang đó.
3. Tạo Page với slug `/works`. Trong editor mở **Dữ liệu → Thẻ mẫu**, chọn một nhóm block có sẵn hoặc thêm mẫu mới. Chọn Works và **Trang chi tiết**. Chọn trường slug dạng chữ hoặc ID của Entry. Nối tiêu đề với tên và ảnh với URL ảnh. Chọn **Áp dụng vào mẫu**, xem thử với một Entry, lưu nháp rồi xuất bản.
4. Trên một Page khác, ví dụ trang chủ, chọn mẫu chứa tiêu đề và nút. Trong **Dữ liệu**, chọn Works và chế độ danh sách. Lọc theo cờ nổi bật, chọn thứ tự theo thời gian tạo và số mục. Ở **Trang chi tiết đã xuất bản**, chọn Page vừa tạo. Gán **Đường dẫn chi tiết** cho `href` của nút hoặc liên kết.
5. Áp dụng, xem thử và xuất bản trang danh sách. Với website công khai `/an/portfolio`, nút của dự án Studio dẫn đến `/an/portfolio/works/studio`. Từng URL hợp lệ có metadata và mục sitemap riêng. Mẫu chi tiết đứng một mình không xuất hiện trong điều hướng.

## Tạo Collection từ thiết kế

1. Thiết kế thẻ tĩnh, ví dụ một container có tiêu đề “Dự án”, mô tả và ảnh. Mở **Dữ liệu**, chọn container và **Tạo Collection từ thẻ**. Kiểm tra tên Collection, danh sách trường và nội dung.
2. **Chỉ xác nhận nếu các giá trị trên thẻ được phép công khai.** Khi chọn **Tạo và kết nối Collection**, server tạo Collection, xuất bản Entry đầu tiên và cấp quyền cho Project đọc các trường vừa tạo trên mọi Entry đã xuất bản trong Collection này. Cả ba thao tác nằm trong một giao dịch MongoDB. Website cũ cần xác nhận thêm vì các bài Blog chưa được cấp quyền riêng sẽ biến mất khi chuyển chính sách.
3. Lưu mẫu vào nháp và xuất bản khi sẵn sàng. Thêm Entry trong Collections để tạo thẻ tiếp theo.

**Hủy nháp, Undo hoặc gỡ liên kết không thu hồi quyền nguồn và không xóa Entry.** Muốn ngừng chia sẻ, chỉnh quyền trong **Nguồn dữ liệu Project** hoặc ngừng xuất bản Entry. **Gỡ liên kết, giữ nội dung tĩnh** khôi phục giá trị tĩnh của mẫu trong editor.

## API và cấu trúc dữ liệu

Các route dưới `/api/v1/projects/:projectId` yêu cầu JWT của chủ Project.

| Phương thức và đường dẫn | Hành vi |
| --- | --- |
| `GET /dynamic-sources` | Trả về mô tả nguồn, trường dùng được và ID, nhãn của Entry được phép xem. |
| `POST /preview-layout` | Nhận `{ layout, entryId? }`. Khi xem mẫu chi tiết cần chọn Entry. Dùng cùng bộ dựng trang với public. Nguồn hoặc liên kết không hợp lệ trả 400. |
| `POST /from-card` | Nhận `{ name, fields: [{ key, label, value }], revision, confirmPublic: true }`. Website cũ cần thêm `confirmLegacy: true`. Revision cũ trả 409 và hủy giao dịch. |

Ví dụ dưới đây dùng tên tượng trưng cho ID. Khi gọi API, lấy ID thật từ danh sách nguồn và Page. Trường `query` nằm trên block gốc của mẫu. Mỗi block trong mẫu có thể nối thuộc tính vào ID trường.

```json
{
  "id": "works-card",
  "type": "container",
  "props": {},
  "query": {
    "mode": "list",
    "collectionId": "<works-id>",
    "filter": { "fieldId": "<featured-id>", "equals": true },
    "sort": "newest",
    "limit": 6,
    "detailPageId": "<page-id>"
  },
  "children": [
    { "id": "name", "type": "heading", "props": {}, "bindings": { "text": "<name-id>" }, "children": [] },
    { "id": "open", "type": "button", "props": { "label": "Xem dự án" }, "bindings": { "href": "$detail" }, "children": [] }
  ]
}
```

Mẫu chi tiết dùng `{ "mode": "detail", "collectionId": "<works-id>", "slugFieldId": "$id" }` hoặc ID của trường chữ. Server suy ra `Page.detailRoute` khi xuất bản. `GET /api/v1/public/user/:username/:portfolioSlug/:pageSlug/:entrySlug` trả layout đã gắn dữ liệu.

## Quy tắc và giới hạn

- [PublishedEntries](../src/content/published-entries.ts) kiểm tra quyền đọc theo chủ sở hữu, nguồn, Entry và trường. [DynamicLayouts](../src/dynamic/dynamic-layouts.ts) chỉ giữ kết quả trong một request của Project. Nguồn hoặc trường bị thu hồi khiến danh sách tương ứng bị ẩn và trang chi tiết phụ thuộc vào nó trả 404.
- Một trang có tối đa 20 Query, không lồng nhau, tối đa một mẫu chi tiết. Một danh sách lấy 1–50 mục, lọc bằng một điều kiện bằng đúng kiểu. Giới hạn số mục áp dụng sau khi đọc các Entry được phép. Chưa phân trang tại MongoDB.
- Hỗ trợ chữ, số và boolean, kể cả trường con trong object của Collection tùy chỉnh. Không duyệt mảng hoặc quan hệ. Blog có thêm title, slug, excerpt và coverImage. [Danh sách thuộc tính](../packages/layout-core/query.ts) giới hạn ở nội dung chữ, nhãn, liên kết và ảnh. Giá trị thiếu hoặc URL không hợp lệ được để trống. Số 0 và giá trị false được giữ.
- Slug Entry là một đoạn URL duy nhất, tối đa 199 ký tự. Slug trùng trong phạm vi được phép, thiếu hoặc sai định dạng đều bị loại khỏi liên kết, sitemap và trang chi tiết. Slug Page `post` dành cho Blog.
- [Kiểm thử HTTP](../test/m0/dynamic-pages.ts) bao gồm thay đổi quyền, dữ liệu nháp, đường dẫn trùng và hai yêu cầu tạo Collection đồng thời. Xem [nhật ký M6](../task/task-28.md).
