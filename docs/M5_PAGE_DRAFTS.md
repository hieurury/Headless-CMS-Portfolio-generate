# M5 · Lưu nháp, xuất bản và hủy nháp từng trang

## Quy trình trên dashboard

1. Mở trang trong editor. Trong phần thiết lập trang, sửa tiêu đề, slug, màu, font hoặc khoảng đệm. Dùng tab SEO để sửa tiêu đề tìm kiếm, mô tả, ảnh chia sẻ, từ khóa và thông tin AIO của riêng trang.
2. Chọn **Lưu nháp**. Mở lại editor hoặc trang xem trước của chủ sở hữu để kiểm tra nội dung. Mở URL công khai ở tab khác. Tiêu đề, slug, giao diện và SEO công khai vẫn giữ nguyên.
3. Khi các thay đổi đã được lưu, chọn **Xuất bản** rồi xác nhận. Website phải đang công khai thì khách mới xem được. Nếu đổi slug, URL cũ sẽ ngừng hoạt động. Không có chuyển hướng tự động.
4. Để bỏ các thay đổi, chọn **Hủy bản nháp** rồi xác nhận. Editor trở về dữ liệu gốc. Ẩn một Page vẫn giữ nháp. Việc xuất bản lại sẽ dùng bản nháp đã lưu nếu có.

## Dữ liệu và hợp đồng

Một document [Page](../src/pages/schemas/page.schema.ts) có tối đa một `draft`. Đây là bản đầy đủ của `title`, `slug`, `order`, `layout`, `meta`. Các trường gốc là bản đã chốt, chỉ có thể đọc công khai khi cả Project và Page cho phép. Trang cũ không cần migration. Trang mới tạo ở dashboard vẫn riêng tư đến khi xuất bản. Lịch sử Undo/Redo chỉ tồn tại trong phiên. Không tạo collection phiên bản, release, rollback hay lịch sử chỉnh sửa.

Dùng JWT của chủ sở hữu. Đường dẫn bên dưới tương đối với `/api/v1/portfolios/:portfolioId/pages/:pageId` hoặc `/api/v1/projects/:projectId/pages/:pageId`.

| Lệnh | Hành vi |
| --- | --- |
| GET | Trả bản gốc và draft nếu tồn tại. |
| PATCH với các trường nội dung | Chỉ cập nhật nháp. Gộp sâu các nhóm trong meta, thay trọn layout và mảng khi có giá trị mới. |
| POST `/publish` | Chốt nội dung nháp, bật isPublished, xóa draft trong cùng thao tác ghi. Khi chưa có nháp, xuất bản dữ liệu gốc. |
| DELETE `/draft` | Xóa riêng bản nháp. Không xóa trang. |
| PATCH chỉ có isPublished | true tương đương publish. false ẩn trang, giữ bản nháp. Trộn cờ với nội dung trả 400. |

Slug mới gồm một đoạn. `home` và `/` dùng chung đường dẫn công khai `/home`. Kiểm tra trùng với trang gốc trong cùng website khi lưu và khi xuất bản. Hai nháp chưa chiếm URL của nhau. Trùng lúc xuất bản trả 409 và vẫn giữ nháp. [Repository](../src/pages/pages.repository.ts) dùng khóa phiên bản MongoDB để phát hiện ghi đồng thời trong lúc server xử lý một thao tác. Hai tab đã mở từ trước vẫn có thể lần lượt ghi đè nháp.

## Luồng đọc

- [Editor](../client/src/features/editor/useEditorSave.ts) và preview của chủ sở hữu dùng nội dung đang chỉnh sửa. [PageSurface](../client/src/core/renderer/PageSurface.tsx) áp cùng bố cục, font và bảng màu trong editor, preview và trang công khai.
- [PublishedPages](../src/pages/published-pages.ts) chỉ chọn trường đã xuất bản. Lưu nháp và hủy nháp không thay ngày sửa bản công khai trong sitemap. [Metadata](../src/public/metadata.service.ts) kiểm tra đường dẫn trang thực và dùng SEO đã chốt. Thiết lập SEO cấp Page ghi đè trường tương ứng của website. Sửa cài đặt chung của Portfolio vẫn là thao tác riêng.
- [Ca HTTP](../test/m0/page-drafts.ts) kiểm tra cả hai nhóm route, quyền, xuất bản, hủy, slug, metadata và sitemap. Xem [task 27](../task/task-27.md).
