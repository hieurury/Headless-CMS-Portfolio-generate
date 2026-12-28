# M7.1 · Chuyển Blog sang Collection và Entry trước M8

**Đã chuyển MongoDB local.** [Mốc M7 và Dashboard](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/1458edde6b7cc55c90b309683115cc8ffb766648) là phiên bản trước migration. Xem [báo cáo và giới hạn](../task/task-57.md). DB đang dùng đã chuyển, không chạy lại trên DB đích. Hướng dẫn bên dưới dành cho bản M7 chưa chuyển.

## Đích và phạm vi

Một tài khoản quản lý mọi nội dung bằng Collection và Entry. Một bài Blog là Entry thuộc Collection có `kind = blog`. Đặc tính Blog như SEO và slug vẫn cần quy tắc riêng. Chúng thuộc module Content và dùng chung kho dữ liệu. M8 sẽ xây trên mô hình này.

```mermaid
flowchart TD
    CMS[Dashboard và API Collections] --> Service[ContentService]
    Service --> Rules[Quy tắc Blog và custom]
    Service --> Repo[ContentRepository]
    Public[Trang công khai, metadata, Explore và sitemap] --> Published[PublishedEntries]
    Dynamic[Danh sách động và trang chi tiết] --> Published
    Published --> Repo
    Published --> BlogReads
    BlogReads --> Definitions
    BlogReads --> Entries
    Repo --> Definitions[(collection_definitions)]
    Repo --> Entries[(entries)]
    Definitions -->|collectionId| Entries
```

- Đích chạy ứng dụng chỉ có hai kho nội dung trên. Xóa `src/posts`, `src/posttype`, `BlogAdapter`, `PublishedPosts` và mọi đăng ký model, provider, import, populate của hai module. Không ghi kép, đọc thử kho cũ khi thiếu dữ liệu hay chuyển đổi lúc khởi động.
- Giữ nguyên ID, chủ sở hữu, đường dẫn website, quyền và liên kết đang lưu. Giữ `kind: 'blog' | 'custom'` cho Collection. Entry xác định loại qua Collection cùng chủ. Không cho client tự đổi chủ, đổi loại hoặc ghi đè lượt xem.
- [ERD hiện tại](ARCHITECTURE.md#erd-hien-tai) dùng chung liên kết Project → Collection. Relation giữa các Entry có thể trỏ tới cả bài Blog.
- Tách việc gỡ module khỏi việc xóa dữ liệu gốc. Dữ liệu cũ chỉ nằm trong bản lưu trữ tách khỏi ứng dụng sau khi chuyển. Việc hủy bản lưu là quyết định riêng sau thời hạn khôi phục.

## 1. Chốt hợp đồng và kiểm kê chỉ đọc

1. Giữ baseline của [M7](M7_LOGIC.md) và [Dashboard Blog](M1_COLLECTIONS.md). Chạy lại build, test hàm thuần, HTTP và các tình huống bên dưới trên MongoDB Docker riêng. Ghi SHA và cấu hình phiên bản, không đưa secret hoặc bản sao DB vào Git.
2. Kiểm kê số bản ghi theo chủ, loại, trạng thái và Collection, kiểu BSON, index thật, kích thước, trường ngoài schema. Xác định các đường ghi kể cả `POST /posts/:id/view` và GET chi tiết công khai có tăng lượt xem. Kiểm tra script, test, tài liệu và client độc lập đang dùng API cũ. Chưa biết có client ngoài repo hay không.
3. Báo riêng trùng ID giữa nguồn và đích, slug trùng trong cùng loại kho, tài khoản thiếu, bài mồ côi hoặc khác chủ với loại bài, field thiếu ID hoặc trùng khóa, giá trị sai kiểu, quyền hay quan hệ treo. Đối chiếu cả Project, Page nháp, Page công khai, query, binding và relation lồng nhau. Phân biệt lỗi sẵn có với sai lệch sau chuyển.
4. Chặn chuyển nếu có xung đột, mất thông tin hoặc sai quyền chưa giải quyết. Không đoán chủ, tự đổi slug, sinh ID thay thế, bỏ bản ghi hay tự mở quyền. Với dữ liệu cũ chưa chuẩn, ghi quyết định xử lý từng nhóm trước khi chạy lại.

**Đầu ra** gồm báo cáo kiểm kê, bảng API và tập ca so sánh trước/sau. Chốt thay đổi API có thể làm hỏng client cũ trước khi gỡ route.

## 2. Mở rộng mô hình đích

[Schema](../src/content/content.schema.ts) lưu `kind` và phần `blog`. [Repository](../src/content/content.repository.ts) đọc loại từ định nghĩa. Không khởi chạy backend cũ trên DB đã chuyển.

| Nguồn | Đích | Quy tắc |
| --- | --- | --- |
| Collection custom hiện có | `collection_definitions` | Gán rõ `kind: 'custom'` cho bản ghi đã xác minh. Giữ nguyên fields, relation, ID và dữ liệu Entry. |
| `posttypes` | `collection_definitions` | Giữ nguyên ObjectId, tên, mô tả. Đặt `kind: 'blog'`. Chuyển `authorId` thành `createdBy`. |
| `customFieldsSchema[]` | `fields[]` | `_id` thành `id` chuỗi, `name` thành `key`. Giữ label, kiểu, options, thứ tự và các khóa đặc biệt. Không đổi field ID đang dùng trong quyền và binding. |
| Slug loại bài, `publicFieldIds` | `collection.blog.slug`, `collection.blog.publicFieldIds` | Danh sách thiếu tương ứng không có trường được cấp. Không cấp thêm quyền cho Project. |
| `posts` | `entries` | Giữ nguyên ObjectId. `authorId → createdBy`, `postTypeId → collectionId` đều là ObjectId. Giữ status và publishedAt. |
| `customFieldsData` | `entry.data` | Giữ nguyên giá trị, kể cả 0, false, chuỗi rỗng và cấu trúc lồng. Nếu thiếu, xác nhận quy ước đối tượng rỗng như [bộ chuyển đổi](../scripts/content-migration/map.cjs). |
| Thuộc tính bài | `entry.blog` | Giữ title, slug, excerpt, coverImage, tags, layout, seoMeta, isFeatured, readingTime, viewCount. Bảo toàn layout gốc và giá trị tùy chọn. |
| Cả hai nguồn | `createdAt`, `updatedAt` | Giữ BSON Date và độ chính xác. Không chạy lại logic tạo bài, sinh slug, ngày đăng hoặc tự cập nhật timestamp trong lúc chuyển. |

Giữ unique slug toàn cục hiện tại **riêng từng kho** bằng hai index unique có điều kiện trên `blog.slug` khi trường có kiểu chuỗi. Đảm bảo bản ghi custom không bị ràng buộc slug. Kiểm tra index theo chủ sở hữu và `createdBy, collectionId, createdAt` hiện có. Dùng kế hoạch truy vấn thực để quyết định index bổ sung cho lọc trạng thái, bài nổi bật và sắp xếp. Thử trùng slug ở hai tài khoản và hai bản ghi custom thiếu slug.

## 3. Chuyển code theo từng phần có thể review

| Thứ tự | Vị trí | Kết quả cần đạt |
| --- | --- | --- |
| 3a. Ghi và đọc cá nhân | [ContentService](../src/content/content.service.ts), [DTO](../src/content/content.dto.ts), [controller](../src/content/content.controller.ts) | Bỏ DTO kế thừa CreatePostDto và PublicFieldsDto cũ. Chuyển xác thực, slug, ngày đăng, kiểm soát quyền trường, thêm/sửa/xóa, tìm theo tài khoản và xóa Blog trong giao dịch về Content. Không đổi ngày đăng khi chỉ sửa nội dung. Kiểm tra JWT, Collection và Entry cùng chủ. |
| 3b. Đọc công khai | [PublishedEntries](../src/content/published-entries.ts), [phạm vi nguồn](../src/projects/project-source.ts), [BlogReads](../src/content/blog-reads.ts) | Dùng chung bộ lọc chủ, trạng thái published và quyền Project trước khi đọc, đếm, phân trang hoặc tăng lượt xem. Giữ phân biệt site cũ chưa có sourcePolicy với site đã cấu hình danh sách rỗng. Không tự chuyển chính sách site. Kiểm tra giao giữa quyền trường Blog và Project. |
| 3c. Dữ liệu động | [list-query](../src/content/list-query.ts), [values](../src/dynamic/values.ts) | Chuyển đường đọc các cột Blog gốc sang `blog.*`, trường tùy chỉnh sang `data`. Vẫn dùng khóa literal cho trường Blog có dấu chấm. Giữ các ID ảo như `blog:title`, slug, relation, lọc, sắp xếp và phân trang. M7 vẫn chỉ tạo nháp cho custom được cấp quyền. |
| 3d. Giao diện công khai | [PublicService](../src/public/public.service.ts), [Explore](../src/public/portfolio-discovery.ts), [sitemap](../src/public/sitemap.service.ts), [metadata](../src/public/metadata.service.ts) | Đọc Entry qua PublishedEntries. Bỏ populate cũ. Chỉ mở chi tiết hợp lệ mới tăng `blog.viewCount` đúng một lần, không đổi updatedAt. Metadata, sitemap, danh sách và đối chiếu dữ liệu không tăng lượt xem. |
| 3e. Gỡ phụ thuộc | AppModule, ContentModule, PublicModule, test và client | Thay fixture cũ bằng fixture chuẩn cho runtime. Giữ fixture định dạng cũ trong test migration riêng. Gỡ adapter, controller, model, repository, enum và cả hai thư mục cũ. Kiểm tra dependency bằng build và khởi động Nest với DB chỉ có cấu trúc mới. |

### Hợp đồng API sau chuyển đổi

- Dashboard tiếp tục dùng `/api/v1/collections`, `/collections/:id/entries` và các thao tác Blog thuộc Collections. Bỏ route quản lý `/api/v1/posts` và `/api/v1/posttype` cùng route con sau khi chuyển hết nơi gọi. Đã gỡ chuyển loại qua PATCH và API tăng lượt xem thủ công. Đọc chi tiết qua API công khai tự tăng lượt xem.
- Giữ đường dẫn website `/:username/:portfolioSlug/post/:slug` để liên kết đã chia sẻ, SEO và sitemap tiếp tục hoạt động. URL trình duyệt này độc lập với model MongoDB.
- Đã đổi API chi tiết công khai sang `/api/v1/public/user/:username/:portfolioSlug/blog/:slug` với `entry` và `collection` chỉ chứa trường cho phép. Đổi danh sách `posts` thành `blogEntries` và `postCount` thành `blogEntryCount` để giữ đúng nghĩa số bài Blog. Chuyển [client public](../client/src/features/public), trang chi tiết, hub, Explore và test cùng đợt. Không trả nguyên document hoặc DTO quản lý. Đây là thay đổi không tương thích với client cũ ngoài repo. Khi Page động có slug /blog, client dùng API `/api/v1/public/user/:username/:portfolioSlug/pages/blog/:entrySlug` để tránh trùng endpoint chi tiết Blog.
- Alias URL Dashboard cũ có thể tiếp tục trỏ về editor Collection hiện tại mà không cần API lưu trữ cũ. Không dùng lỗi 404 để thử lại kho khác.

## 4. Viết công cụ và diễn tập trên bản sao

[CLI](../scripts/content-migration/cli.cjs) chỉ nhận MongoDB Docker local của repo trên `127.0.0.1:27018`, chạy từ thư mục gốc với Node và dependency workspace đã cài. Tên nguồn phải khớp chính xác MONGODB_URI. Dùng kết nối bảo trì có quyền sao lưu, tạo và khôi phục DB biệt lập, tách khỏi tài khoản ứng dụng. Dừng các tiến trình ghi trước khi prepare và giữ nguyên đến lúc chuyển xong.

```powershell
npm.cmd run migrate:content -- audit <ten-db-nguon>
npm.cmd run migrate:content -- prepare <ten-db-nguon>
npm.cmd run migrate:content -- copy <ten-db-nguon> <ma-lan-chay>
npm.cmd run migrate:content -- verify <ten-db-nguon> <ma-lan-chay>
```

Thay các giá trị trong ngoặc nhọn trước khi chạy. `prepare` gọi mongodump và mongorestore trong container, sinh mã lần chạy và lưu `source.archive.gz`, `run.json` dưới `%LOCALAPPDATA%/HeadlessCMS/Backups/M71-<mã>`. Đây là dữ liệu nhạy cảm. Giữ ngoài Git. Một DB kiểm chứng đầy đủ có tiền tố `cms71_check_`, một đích sạch có tiền tố `cms71_next_` đã loại hai kho cũ. `copy` ghi theo lô 100, lưu `batches.jsonl` khi có thay đổi. Để tiếp tục, chạy cùng mã khi nguồn còn đóng ghi. Công cụ so sánh lại từ đầu, chỉ bỏ qua những bản ghi đã khớp. Mọi xung đột đều dừng. `verify` dành cho trước khi chuyển cấu hình và dọn bản tạm. CLI không tự đổi .env, không xóa DB.

1. **Kiểm kê và chạy thử chỉ đọc.** Chỉ định rõ DB nguồn và DB đích khác nhau. Kiểm tra định danh DB, dung lượng và quyền. Báo số dự kiến theo bảng ánh xạ. Không cho script tự chọn DB thật hay tự chạy theo ứng dụng.
2. **Tạo bản sao nhất quán.** Sao lưu toàn DB và index, phục hồi thử vào MongoDB Docker riêng. Đo thời gian và xác minh có thể quay lại phiên bản gốc. Dùng bản sao bao gồm cả tài khoản, Project, Page, template và dữ liệu custom để không mất liên kết.
3. **Chuyển theo lô.** Chỉ ghi vào DB đích biệt lập vừa phục hồi. Chuẩn hóa custom, chuyển định nghĩa Blog trước, rồi chuyển bài theo thứ tự `_id`. Ghi mã lần chạy, phiên bản ánh xạ, mốc lô, số lượng và kết quả đối chiếu. Tạo index sau khi xử lý xung đột. Không ghi đè khi trùng ID. Chỉ bỏ qua bản ghi đã xác nhận thuộc cùng lần chuyển và trùng toàn bộ giá trị đích. Thử ngắt giữa lô, tiếp tục và chạy lại lần hai với 0 bản ghi mới.
4. **Xác minh.** Đối chiếu hai chiều theo ID từng bản ghi, kiểu và giá trị BSON, không chỉ đếm tổng. So quyền và API trên hai bản sao có cùng dữ liệu ban đầu. Cô lập các ca làm tăng lượt xem. Lưu báo cáo sai lệch, không ghi nội dung riêng tư hoặc chuỗi kết nối.
5. **Chạy ứng dụng mới trên bản sao sạch.** Tạo DB chạy thử chỉ chứa kho mới và các collection không liên quan được giữ nguyên, loại `posts` và `posttypes` khỏi tập phục hồi. Không cấp cho ứng dụng quyền truy cập DB cũ. Thử khởi động, tạo và sửa dữ liệu thật, rồi diễn tập khôi phục.

## 5. Chuyển chính thức và khôi phục

Khi cần chuyển một bản cài khác, chỉ thực hiện khi đã được yêu cầu. Chọn cửa sổ bảo trì vì ngay cả lượt đọc trang chi tiết cũng ghi bộ đếm.

1. Ngừng mọi tiến trình có thể ghi, gồm API, tác vụ nền và lượt xem. Ghi SHA, thời điểm, index và số liệu cuối. Tạo bản sao mới nhất, xác minh phục hồi, chạy lại quy trình đã diễn tập trên DB đích mới. Không dùng lại bản thử đã có thay đổi.
2. Khi còn khóa truy cập, đối chiếu lần cuối, tạo tài khoản readWrite chỉ ở DB đích, đặt MONGODB_URI và authSource trỏ đến DB này. Chuyển đồng bộ phiên bản backend và client. Kiểm tra tài khoản ứng dụng bị từ chối khi đọc nguồn. Kiểm tra có kiểm soát, tránh phát sinh lượt xem giả trên dữ liệu thật. Mở lại sau khi đạt bảng nghiệm thu.
3. **Nếu lỗi trước khi mở ghi**, dừng bản mới, trỏ về DB nguồn còn nguyên và khởi động lại phiên bản đã chốt. Đối chiếu rồi mới mở truy cập.
4. **Nếu lỗi sau khi mở ghi**, dừng ghi lần nữa và sao lưu DB mới. Không trỏ ngược ngay vì có thể mất Entry, quyền và lượt xem mới. Đối chiếu toàn bộ thay đổi từ mốc chuyển, kể cả xóa. Ưu tiên sửa trên DB mới. Nếu cần quay lại, phải diễn tập chuyển ngược phần thay đổi, kiểm chứng đủ dữ liệu rồi mới mở bản cũ.
5. Cất bản gốc ngoài phạm vi truy cập của ứng dụng. Cập nhật ERD, đặc tả API, hướng dẫn môi trường và nhật ký theo kết quả thật. Không gộp thao tác xóa bản lưu, merge hay deploy vào bước chuyển.

## Điều kiện mở M8

- [x] Trên cùng snapshot, số Collection đích bằng số Collection custom cũ cộng số PostType. Số Entry đích bằng số Entry custom cũ cộng số Post. Khớp theo chủ, Collection, trạng thái và từng ID. Không còn sai lệch chưa giải quyết.
- [x] Hai tài khoản không thể xem, sửa, xóa chéo hoặc dùng sai Collection. Kiểm tra bài nháp, hẹn giờ, đã xuất bản, lưu trữ, trường riêng, nguồn bị thu hồi, website cũ, nguồn rỗng, chọn từng bài và bài nổi bật.
- [x] Đạt CRUD Blog và custom, lịch đăng, quyền field, relation, URL cũ, metadata, sitemap, Explore, lượt xem, truy vấn M6, template M6.6 và giới hạn ghi M7. Đối chiếu định dạng API mới theo bảng ánh xạ.
- [x] Build backend và client, test tự động, HTTP với MongoDB thật và kiểm tra Chrome đạt. Không còn model, provider, import hay truy vấn runtime vào hai kho cũ. Ứng dụng chạy được khi hai kho này vắng mặt.
- [x] Chạy lại không nhân đôi, đã thử phục hồi thành công và có báo cáo chuyển chính thức. Hoàn tất tài liệu, ghi rõ bản lưu còn giữ và kết quả đối chiếu trước khi bắt đầu M8.
