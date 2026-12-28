# M0 · Hợp đồng trước khi tách Collection và Project

> Hợp đồng lịch sử trước [M7.1](M7_1_CONTENT_MIGRATION.md). Các route quản lý Post và PostType đã gỡ. [Fixture hiện tại](../test/m0/cms-fixture.ts) dùng kho chung. Fixture trước migration chỉ dùng trong `npm run test:migration`.

Mốc so sánh là code sau Phase 2 (`4f5a4a3`). Tên và index dưới đây dựa trên schema của repo và MongoDB tạm do kiểm thử tạo. **Chưa kiểm kê dữ liệu hay index của môi trường triển khai.** Trước migration, đối chiếu trên bản sao được cấp quyền theo [kế hoạch tương thích](REFACTOR_PLAN.md#tuong-thich).

## Phạm vi lịch sử của M0

Mốc lịch sử đã chạy với dữ liệu mẫu. Hiện `npm run test:m0` dùng URI của MongoDB Docker local với một database ngẫu nhiên riêng cho từng lượt, kiểm tra tên trước khi ghi và chỉ xóa database vừa tạo. Cần khai báo FRONTEND_URL và MONGODB_URI. Không dùng URI production.

[Bộ kiểm thử HTTP](../test/m0/legacy.e2e-spec.ts) dùng MongoDB Docker đang chạy, ký JWT với khóa ngẫu nhiên, dùng guard, validation và bộ lọc lỗi của ứng dụng. Dữ liệu được nạp lại trước mỗi ca trong chính DB tạm. Bộ kiểm thử không khởi động AppModule, gửi email, gọi Cloudinary hay gọi AI. Các route ngoài nhóm nội dung được liệt kê để kiểm kê, chưa có kiểm thử end-to-end tại M0.

## Bộ dữ liệu chuẩn

[Fixture BSON](../test/content-migration/legacy-fixture.ts) ghi trực tiếp bằng tên collection cũ để schema mới không tự sửa dữ liệu trước khi kiểm tra.

| Chủ | Website | Nội dung |
| --- | --- | --- |
| `an-demo` | `portfolio` có 3 trang công khai, 1 trang ẩn. `cv` không có trang. | Posttype Works có 4 bài published (2 nổi bật) và 1 draft. Trường động có ID, số 0, boolean false và ghi chú giả. |
| `binh-demo` | Không có website lúc khởi tạo | Posttype Blog có 1 bài published, dùng để phát hiện đọc lẫn giữa hai tác giả. |

Đường đọc cũ của An là `/an-demo/portfolio` và `/an-demo/cv`. Cả hai hub trả cùng bốn bài theo `authorId`, kể cả khi CV không có Page. Đây là trường hợp **chưa xác định phạm vi chia sẻ**. Với M1 phải giữ liên kết Post → Posttype và hai URL cũ. Với M3 cần quyết định kết nối cho từng website. Chưa có bằng chứng để gán bất kỳ bài nào cho website đầu tiên hoặc cấp quyền Project mới.

## Kiểm kê lưu trữ

Mỗi model có `_id` (ObjectId), index `_id_`, timestamps `createdAt`, `updatedAt` và version key mặc định `__v` nếu được Mongoose ghi. Các index bổ sung dưới đây đều tăng dần. U chỉ unique. Dấu ngoặc biểu thị một index ghép theo đúng thứ tự.

| Model → collection vật lý | Field cấp gốc ngoài nhóm chung | Index bổ sung |
| --- | --- | --- |
| [Account](../src/accounts/schemas/account.schema.ts) → `accounts` | email, password, username, refreshToken, isEmailVerified, isActive, verificationCode, verificationCodeExpires, resetPasswordCode, resetPasswordCodeExpires | email U, username U |
| [UserProfile](../src/accounts/schemas/user-profile.schema.ts) → `user_profiles` | accountId, username, email, fullName, avatar, background, age, slogan, occupation, interests | accountId U, username U |
| [Posttype](https://github.com/hieurury/Headless-CMS-Portfolio-generate/blob/1458edde6b7cc55c90b309683115cc8ffb766648/src/posttype/schema/posttype.schema.ts) → `posttypes` | name, slug, description, customFieldsSchema, authorId | slug U |
| [Post](https://github.com/hieurury/Headless-CMS-Portfolio-generate/blob/1458edde6b7cc55c90b309683115cc8ffb766648/src/posts/schemas/post.schema.ts) → `posts` | title, slug, postTypeId, authorId, coverImage, layout, customFieldsData, tags, status, seoMeta, excerpt, publishedAt, isFeatured, viewCount, readingTime | slug U |
| [Portfolio](../src/portfolios/schemas/portfolio.schema.ts) → `portfolios` | owner, title, slug, description, isPublished, meta, categories, pages | owner, (owner, slug) U |
| [Page](../src/pages/schemas/page.schema.ts) → `pages` | portfolio, title, slug, order, isPublished, meta, layout | portfolio, (portfolio, slug) U |
| [ComponentDefinition](../src/components/schemas/component.schema.ts) → `componentdefinitions` | type, name, description, category, schema, defaultProps, isBuiltIn, version | type U |
| [Media](../src/upload/schema/media.schema.ts) → `media` | userId, folder, filename, publicId, url, mimeType, type, size, width, height, duration | userId |

Chỉ `accounts` và `user_profiles` được khai báo tên tường minh trong schema hiện tại. Trước khi đổi tên lớp, chỉ rõ tên lưu trữ hiện có và kiểm tra lại các điểm sau.

- `UserProfile.accountId` tham chiếu `Account`. `Portfolio.owner`, `Posttype.authorId`, `Post.authorId` và `Media.userId` khai báo ref `User`, dù model xác thực đăng ký là `Account`. Không tự đổi ref khi chưa đối chiếu. Hai field authorId có kiểu TypeScript string nhưng schema lưu ObjectId.
- `Portfolio.pages[]` tham chiếu `Page`, `Page.portfolio` tham chiếu `Portfolio`. Danh sách quản trị populate title, slug, order, isPublished. Chi tiết populate toàn Page.
- `Post.postTypeId` tham chiếu đúng tên `Posttype`. Khi mở bài, `PublishedPosts` populate vào `post.postTypeId` và trả thêm `postType`. Schema Post không có khóa ngoại website.
- [Explore](../src/public/portfolio-discovery.ts) dùng `$lookup.from` là `user_profiles`, `pages`, `posts`. Phép nối trang dùng ID portfolio. Phép nối bài so sánh với owner đã chuyển thành chuỗi.
- FieldDefinition nhúng có `_id, name, type, label, options[]`. Dữ liệu động nằm trong Mixed `customFieldsData`. Giữ kiểu và giá trị falsy khi ánh xạ. `seoMeta` chứa metaTitle và metaDescription. Trạng thái cũ gồm draft, scheduled, published, archived. Giữ publishedAt dạng Date nếu đã lưu.
- AI history nằm trong Map của tiến trình, khóa theo portfolio và page. Không có collection history trong nhóm model trên.

## Layout cũ

[Client](../client/src/core/types/layout.types.ts) đọc `layout.sections[]`. Mỗi node có `id`, `type`, `props`, có thể có `name` và `children[]` đệ quy. Page lưu Object, Post lưu Mixed. Khi tạo Post, backend khởi tạo sections rỗng. DTO tạo và sửa Post chưa nhận layout hoặc seoMeta trực tiếp. PATCH tiêu đề vẫn phải giữ nguyên dữ liệu cũ.

Portfolio lưu trong meta các trường theme, primaryColor, fontFamily, icon, seo, aio, pageLayout, colors, fonts. Page có icon, pageLayout, colors và fonts riêng. Giữ padding, hai bảng màu light/dark, font main và cả thuộc tính cũ khi mở lại trang. Trường `type` của node là khóa tra registry. Duy trì ID, thứ tự, cấu trúc con và props chưa biết. Fixture chứa container và heading, `gap: 0`, tên trang gốc `/` hiển thị qua đường dẫn `home`.

## Kiểm kê HTTP

Mọi đường dẫn dưới đây dùng tiền tố `/api/v1`. Xem [cấu hình chung](../src/common/configure-http.ts). Các lỗi HTTP qua filter trả statusCode, message, error, path và timestamp. Cột cuối ghi hành vi cần đối chiếu khi thay đổi hợp đồng.

| Nhóm | Method và đường dẫn | Hợp đồng |
| --- | --- | --- |
| [PostType](https://github.com/hieurury/Headless-CMS-Portfolio-generate/blob/1458edde6b7cc55c90b309683115cc8ffb766648/src/posttype/posttype.controller.ts) | GET, POST `/posttype` · GET, PATCH, DELETE `/posttype/:id` | JWT. Lọc theo tác giả. Khi không khớp, service trả null, HTTP 200 body trống. Chỉ xóa kèm Post sau khi xóa được loại. |
| [Post](https://github.com/hieurury/Headless-CMS-Portfolio-generate/blob/1458edde6b7cc55c90b309683115cc8ffb766648/src/posts/posts.controller.ts) | GET, POST `/posts` · GET, PATCH, DELETE `/posts/:id` · POST `/posts/:id/view` | JWT. GET danh sách có filter postTypeId tùy chọn, mới nhất trước. Tạo có hậu tố thời gian, mặc định draft. Sửa tiêu đề giữ slug. Thiếu ID hợp lệ trả 404 khi đọc, sửa, xóa. Tăng view trả 201 body trống. |
| [Portfolio](../src/portfolios/portfolios.controller.ts) | GET, POST `/portfolios` · GET, PATCH, DELETE `/portfolios/:id` | JWT. 404 nếu thiếu, 403 nếu sai chủ, 409 nếu trùng slug trong một chủ. DELETE trả deleted. |
| [Page](../src/pages/pages.controller.ts) | GET, POST `/portfolios/:portfolioId/pages` · GET, PATCH, DELETE thêm `/:pageId` | JWT. Không thuộc chủ hoặc sai portfolio trả 404. Trùng slug trong website trả 409. Order rồi createdAt tăng dần. |
| [Public](../src/public/public.controller.ts) | GET `/public/user/:username` và thêm `/:portfolioSlug`, `/:portfolioSlug/:pageSlug` hoặc `/:portfolioSlug/post/:postSlug` | Hồ sơ và số trang, hub có pages/posts, trang có portfolio/page/allPages, bài có portfolio/post/postType/allPages. Ẩn bản nháp, tra bài theo tác giả. |
| Public và SEO | GET `/public`, `/public/meta?path=…`, `/public/sitemap.xml`, `/public/robots.txt` | Explore nhận q, page, limit, excludeUsername, category và trả data, total, page, limit, totalPages. Giữ fallback metadata, XML và quy tắc robots. |
| [Auth](../src/auth/auth.controller.ts) | Dưới `/auth`, GET check-username, categories, me · PATCH profile · POST register, verify-otp, resend-otp, login, refresh, logout, forgot-password, verify-reset-otp, reset-password | JWT cho me, profile, logout. Các luồng đăng nhập, email và OTP ngoài M0. |
| [Components](../src/components/components.controller.ts) | GET, POST `/components` · GET, PATCH, DELETE `/components/:type` | Đọc công khai, ghi cần JWT. |
| [Upload](../src/upload/upload.controller.ts) | POST `/upload/image` · GET `/upload`, `/upload/folders` · DELETE `/upload/:id` | JWT. Upload multipart file, folder tùy chọn. |
| [AI](../src/ai/ai.controller.ts) | POST `/ai/generate-layout` · GET, DELETE `/ai/history` | JWT. History nhận portfolioId, pageId tùy chọn. GET có format json hoặc markdown. |

## Phân biệt hành vi và mục tiêu

Các ca ngoài nhóm `known gaps` bảo vệ hợp đồng cũ trong giai đoạn tương thích. Chúng không cấp quyền mới cho Project. Khi sửa một lỗi, thay kỳ vọng mô tả lỗi bằng kỳ vọng mới ngay trong thay đổi riêng đó.

| Mục | Hành vi cần theo dõi | Kết quả cần đạt khi xử lý riêng |
| --- | --- | --- |
| TD-01 | Tài khoản B có thể đọc chi tiết Post của A qua API quản trị. | Chặn thao tác chéo khi chưa có quyền. Chốt mã lỗi và phạm vi cho từng thao tác, gồm chọn loại bài. |
| TD-14 | Danh sách không trả customFieldsData nhưng chi tiết công khai trả cả internalNote. | Xác định quyền đọc từng trường theo Data Source. Ghi chú thử nghiệm không được dùng làm căn cứ cho phép công khai. |
| TD-02, TD-03 | Hai hub cùng hiện 4 bài, sitemap thiếu bài và Explore đếm 0 trên fixture dùng ObjectId. | Dùng cùng phạm vi được cấp cho danh sách, chi tiết, metadata, sitemap và số đếm. CV và Portfolio có thể khác nhau sau M3. |
| TD-04 | Xóa loại trước rồi xóa bài theo postTypeId. | Cần cơ chế phục hồi khi ghi dở và chính sách xóa dữ liệu dùng chung. Gỡ kết nối Project phải giữ Entry. |
| TD-08 | Đọc metadata bài tăng viewCount. | Chốt quy tắc thống kê bot và preview trước khi đổi. |
| TD-10 | Thiếu description khi tạo Posttype trả 400. | Đồng bộ DTO, client và tài liệu khi quyết định trường này có bắt buộc. |
| TD-13 | Tạo trang rồi gắn ID, hoặc gỡ ID rồi xóa trang. | Xác định nguồn chuẩn và cách phục hồi khi một bước lỗi. M0 chỉ kiểm tra đường thành công và từ chối truy cập. |

Trước M1, đối chiếu từng trường Blog với [từ điển đích](ARCHITECTURE.md#mo-hinh-dich). Khi có bản sao dữ liệu, thống kê owner có nhiều website, Post không tìm được Posttype, tham chiếu khác chủ và Page lệch hai chiều. Không tự sửa các bản ghi đó hay suy ra quyền từ thứ tự website.
