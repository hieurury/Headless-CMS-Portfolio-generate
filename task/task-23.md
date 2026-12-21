# Task 23 · Rà soát Project, Post và Entry theo kiến trúc và đặc tả M1–M3

Đối chiếu thay đổi sau `8fabd3a` gồm M1, M2 và M3 trong thư mục làm việc với [kiến trúc](../docs/ARCHITECTURE.md) và [đặc tả M3](../docs/M3_PROJECT_SOURCES.md). Chỉ cập nhật nhật ký, giữ nguyên mã ứng dụng.

Project ánh xạ từ Portfolio, sở hữu Page và quy định dữ liệu website được phép đọc. Post là một Entry của Blog, lưu trong posts. Một bài Work 1 có thể xuất hiện ở cả Portfolio và CV với cùng ID. Gỡ nguồn khỏi Portfolio vẫn giữ bài và liên kết với CV.

## Quy ước triển khai

- [ProjectsController](../src/projects/projects.controller.ts#L49) điều phối kiểm tra quyền rồi gọi lại service kiểm tra chủ sở hữu khi sửa và xóa. Nên đưa thứ tự thao tác về service và tránh đọc lặp.
- Quy tắc loại tên trường trùng xuất hiện trong [project-source](../src/projects/project-source.ts#L34), [PublishedEntries](../src/content/published-entries.ts#L55) và [PublishedPosts](../src/posts/published-posts.ts#L98). Chưa thấy các nhánh trả khác quyền. Nên dùng chung một quy tắc.
- Hai giá trị tự điền trái với yêu cầu tránh fallback là [technology khi thiếu danh mục](../src/portfolios/portfolios.service.ts#L25) và [giờ hiện tại khi thiếu ngày trong sitemap](../src/public/sitemap.service.ts#L30). Cần quyết định hợp đồng cho dữ liệu thiếu trước khi thay đổi.

## Đối chiếu đặc tả

- [Truy vấn nguồn Blog](../src/posts/published-posts.ts#L146) dùng cùng các trường tóm tắt cho danh sách và chi tiết. Chi tiết không có layout dù M3 mô tả có nội dung. API chi tiết bài theo slug có đường đọc riêng.
- [SourcePolicyDto](../src/projects/source-policy.dto.ts#L58) bắt buộc confirmLegacy. Đã chạy ValidationPipe với cấu hình HTTP hiện tại. Thiếu khóa trả 400, false qua được validation rồi service trả 409 trên site cũ. Đặc tả chỉ nói thiếu xác nhận trả 409.

Chưa chạy lại toàn bộ bộ kiểm thử. Nên bổ sung ca HTTP cho layout của chi tiết Blog và hai trường hợp xác nhận website cũ trước khi sửa hợp đồng.
