# Kế hoạch refactor Headless CMS và phát triển nền tảng no-code

**Đích sản phẩm** là một Headless CMS có thể dùng độc lập và một Web Builder cho phép người dùng tự định nghĩa giao diện, dữ liệu và hành vi. Một Collection có thể cấp nội dung cho nhiều Project. Xem [mô hình và bảng đổi tên](ARCHITECTURE.md#mo-hinh-dich).

## Cách đọc kế hoạch

- **Phase 1–12** giữ số thứ tự để tra cứu các commit cũ. Đây là các đợt tổ chức lại code, giữ nguyên hành vi, API, schema, index, quyền truy cập và layout. Nhật ký từng phase nằm trong [task](../task).
- **M0–M9** dưới đây là các mốc chuyển đổi mô hình và phát triển tính năng. Mỗi mốc có thể chia thành nhiều thay đổi độc lập. Việc đổi hợp đồng, sửa hành vi, chuyển dữ liệu và phát hành cần phạm vi riêng.
- Xem [tiến độ thực tế](PROGRESS.md) trước khi chọn việc. Không cần đợi xong cả 12 phase mới dùng tên mới. Khi làm một phase có liên quan, đối chiếu tên đích trước khi tách thêm file hoặc tạo kiểu dùng chung. Giữ tên cũ ở nơi còn phục vụ tương thích.

## Lộ trình chuyển đổi mô hình

M0 đã có dữ liệu mẫu. Các phase bên dưới giữ lại phạm vi ban đầu để review. Xem [nhật ký](PROGRESS.md) và [kế hoạch phát triển sau refactor](DEVELOPMENT_PLAN.md) để chọn phần tiếp theo. [M1](M1_COLLECTIONS.md) đã thêm bộ chuyển đổi Blog ở backend. Dashboard hiện dùng trực tiếp Collection/Entry, đã chuyển dữ liệu Blog sang kho chung ở [M7.1](M7_1_CONTENT_MIGRATION.md). [M2](M2_SCHEMA_FORMS.md) đã hỗ trợ schema đệ quy và form. [M3](M3_PROJECT_SOURCES.md) đã thêm Project, Page và nguồn dữ liệu theo website. [M4](M4_BLOCKS_EDITOR.md) đã hợp nhất định nghĩa block và tách editor khỏi runtime. Xem [ERD thực tế](ARCHITECTURE.md#erd-hien-tai).

| Mốc | Công việc | Điều kiện nghiệm thu |
| --- | --- | --- |
| M0 | Ghi nhận hành vi hiện tại bằng kiểm thử hồi quy. Kiểm kê tên model, collection MongoDB, trường, index, tham chiếu, route và layout. Tách việc sửa quyền và xóa dữ liệu theo [TD-01, TD-04 và TD-13](TECHNICAL_DEBT.md). | Có bộ dữ liệu mẫu gồm hai tài khoản, một tài khoản có hai website. Phân biệt rõ hành vi cần giữ, lỗi đã biết và kết quả mong muốn sau khi sửa. |
| M1 | Ánh xạ `Posttype` thành `CollectionDefinition`, `Post` thành `Entry` ở API. Kho Blog vẫn dùng model cũ. Giữ lại phần repository, quy tắc ghi và truy vấn đã tách ở Phase 1. | Đọc và ghi lại được bài cũ, giữ ID, slug, trường riêng và trạng thái. Một Entry thuộc Collection khác không bắt buộc có trường Blog. |
| M2 | Hỗ trợ `FieldDefinition` đệ quy, kiểm tra dữ liệu phía server và sinh form theo schema. | Tạo được object chứa mảng object, báo lỗi đúng đường dẫn phần tử sai, giữ số 0 và boolean false. Đọc được schema phẳng cũ. |
| M3 | Chuyển `Portfolio` thành `Project`. Tách quản lý Collection khỏi màn hình Portfolio. Thêm kết nối `ProjectDataSource` cho Collection nội bộ và quy tắc cấp quyền. | Hai Project dùng chung một Collection với hai phạm vi hiển thị khác nhau. Gỡ một kết nối vẫn giữ Entry và website còn lại. Project mới chưa kết nối không tự nhận bài của chủ tài khoản. |
| M4 | Hợp nhất định nghĩa block dùng chung cho editor, backend và AI. Tách editor khỏi runtime, tách thao tác chỉnh sửa, trạng thái và lịch sử. Phối hợp Phase 8 và 10. | Mở lại layout cũ, giữ ID và cây con. Preview và trang công khai dựng cùng nội dung. Undo/redo và kéo thả vẫn hoạt động. |
| [M5 rút gọn](M5_PAGE_DRAFTS.md) | Lưu nháp, xuất bản và hủy nháp từng trang, bao gồm SEO, URL và thiết lập giao diện. Hoãn lịch sử phiên bản và release. | Khách chỉ xem nội dung đã chốt. Hủy nháp không làm gián đoạn website. |
| [M6](M6_DYNAMIC_CONTENT.md) | Thêm Query, Binding, danh sách lặp và trang chi tiết động. Hỗ trợ cả tạo dữ liệu trước và thiết kế trước. | Một mẫu trang hiển thị được nhiều Entry. Có thể chuyển một thẻ tĩnh thành danh sách động mà vẫn giữ nội dung ban đầu. |
| [M6.1 · Trình thiết kế](M6_1_EDITOR.md) | Cải thiện thanh công cụ, Layers, Insert, canvas, đường dẫn block, menu, phím tắt, thuộc tính và kéo thả. | Thao tác trên cây và canvas đồng bộ. Chỉnh sửa được trang cũ và mẫu động. |
| [M6.2 · Responsive và Style System](M6_2_RESPONSIVE.md) | Thiết lập CSS theo breakpoint, khoảng cách, kích thước và hiệu ứng. | Một trang có thể có kiểu khác nhau ở desktop, tablet và mobile. |
| [M6.2.1 · UI editor, Layout Core và CSS Compiler](M6_2_1_EDITOR_UI.md) | Chuẩn hóa điều khiển Radix UI + Tailwind, tách package dùng chung và biên dịch CSS khi xuất bản. | Preview theo khung thiết kế, public theo viewport. CSS bản công khai độc lập với nháp. |
| [M6.3 · Thư viện component](M6_3_COMPONENT_LIBRARY.md) | Đã triển khai 45 loại block cùng thư viện chèn, chờ nghiệm thu thủ công. | Chèn và cấu hình được các block mới trong cả editor và runtime. |
| [M6.4 · Global Component và Theme](M6_4_GLOBAL_COMPONENTS.md) | Đã triển khai thư viện, vị trí chung và theme theo Project. Chờ nghiệm thu thủ công. | Cập nhật một thành phần dùng chung trên các Page sử dụng nó. |
| [M6.5 · Tìm kiếm, lọc và phân trang](M6_5_VISITOR_LISTS.md) | Đã triển khai cục bộ và kiểm tra trên MongoDB Docker, Chrome. | Tìm và chuyển trang trong đúng phạm vi nguồn đã cấp. |
| [M6.6 · Template](M6_6_TEMPLATES.md) | Đã push thư viện riêng, tạo Page và Project từ mẫu. | Bản sao độc lập, chưa xuất bản và không tự cấp quyền đọc dữ liệu gốc. |
| [M7 · Hành vi](M7_LOGIC.md) | Đã push biến, luồng sự kiện, điều kiện, hành động UI, tải danh sách và tạo Entry nháp với quyền chủ sở hữu. | Quiz chạy trên Preview và trang công khai. Có nhật ký biến, kiểm tra tham chiếu, phát hiện vòng gọi và giới hạn bước. |
| [M7.1 · Hợp nhất dữ liệu Blog](M7_1_CONTENT_MIGRATION.md) | Đã chuyển dữ liệu MongoDB local và gỡ hai module cũ. Backend và client đã dùng API mới. | Đã thử khôi phục, kiểm tra quyền, lượt xem và URL. DB đích chạy độc lập với kho cũ. |
| [M8 · Form Builder và Submission](M8_FORMS.md) | Đã push form, kiểm tra dữ liệu và hộp thư theo dự án. | Gửi được form thật, báo lỗi theo trường và kiểm soát quyền xem phản hồi. |
| [M8.1 · UI dùng chung](M8_1_DESIGN_SYSTEM.md) | Dùng shadcn/ui, Radix UI và Tailwind cho điều hướng, bảng, trạng thái và xác nhận. | Collections và hộp thư dùng chung khung trang. Dashboard, editor và block công khai dùng chung Breadcrumb. |
| [M8.2 · Điều hướng dashboard](M8_2_DASHBOARD_NAVIGATION.md) | Giữ thanh trên, thanh bên và đường dẫn nhất quán ở Dự án, Collections, Blog, hộp thư và Media. | Chuyển mục trên desktop và mobile, giữ cảnh báo khi rời trang quyền dự án. |
| [M8.3 · Trải nghiệm quản lý và xuất bản](M8_3_PRODUCT_UX.md) | Hướng dẫn tạo website, xem trước trang chủ, thống kê Collections, bảo vệ nội dung đang sửa và kiểm tra hiển thị. | Xem đúng dữ liệu theo tài khoản, sửa quyền từ cảnh báo, lưu nháp và xuất bản độc lập. |
| M9 · AI Website Builder | Tạo nhiều trang, schema, kết nối và giao diện từ yêu cầu. | Người dùng xem lại kết quả, xác nhận quyền và chọn khi nào xuất bản. |

<a id="tuong-thich"></a>

### Chuyển đổi dữ liệu và tương thích

1. **Trước khi đổi tên**, kiểm kê tên collection vật lý thực tế. Giữ ánh xạ tường minh trong Mongoose và rà các chuỗi `ref`, `populate`, `$lookup.from`. Đổi tên lớp TypeScript có thể ảnh hưởng tên mà Mongoose suy ra.
2. **Tại ranh giới API**, giữ route, DTO, response và mã lỗi cũ qua bộ chuyển đổi. Kiểm tra cả client, đường dẫn công khai, metadata, sitemap và Explore. Đổi URL hoặc ngừng hỗ trợ hợp đồng cũ là quyết định riêng.
3. **Với nội dung cũ**, giữ liên kết Post → PostType. Liệt kê website đang đọc nội dung theo tác giả để chủ sở hữu xác nhận phạm vi chia sẻ. Không tự gán bài cho portfolio đầu tiên hoặc tự cấp quyền mới cho mọi Project. Giữ đường đọc cũ trong thời gian đối chiếu.
4. **Trước migration riêng**, chạy thử trên bản sao, so số bản ghi, ID, giá trị, liên kết, URL và quyền hiển thị trước/sau. Báo riêng bản ghi mồ côi hoặc ánh xạ mơ hồ. Xác minh cách khôi phục trước khi chuyển luồng đọc. Xem kết quả M7.1 trong [task 57](../task/task-57.md).

## Các đợt refactor giữ hành vi

Các tiêu chí dưới đây mô tả phạm vi gốc. Sau Phase 11, yêu cầu dùng dịch vụ thật đã thay đổi cách xử lý lỗi tích hợp. Xem [quyết định bổ sung](../task/task-11.md) trước khi dùng M0 để đánh giá hành vi mới.

## Phase 1 · PostType và Post

1. Chuẩn hóa `@CurrentUser()`, tách truy vấn theo tác giả vào `PosttypeRepository`.
2. Giao xóa bài theo loại cho PostsModule. Chỉ thực hiện khi xóa PostType thành công.
3. Dùng một enum `POST_STATUS`, tách quy tắc tạo và sửa bài, gom CRUD vào `PostsRepository`.
4. Tách danh sách, chi tiết và dữ liệu sitemap công khai vào `PublishedPosts`.

**Điều kiện hoàn thành** — Các controller giữ API cũ. PostType không cần PostModel. DTO và schema dùng chung trạng thái. Xem [chi tiết hành vi](refactor-posttype-post.md).

## Phase 2 · Portfolios

1. Đối chiếu [controller](../src/portfolios/portfolios.controller.ts), DTO, schema và client. Tìm nơi đọc PortfolioModel và nơi sửa `portfolio.pages`.
2. Tách tạo, kiểm tra slug, đọc theo owner, cập nhật và xóa vào [PortfoliosRepository](../src/portfolios/portfolios.repository.ts). Giữ kiểu ObjectId và cách populate riêng cho danh sách và chi tiết.
3. Đặt kiểm tra slug, danh mục mặc định, thứ tự kiểm tra quyền và chọn mã lỗi ở [PortfoliosService](../src/portfolios/portfolios.service.ts).
4. Thay chỗ Pages truy vấn và thay đổi Portfolio bằng `requireForPages`. Giữ thứ tự ghi, bộ lọc owner và lỗi 404 riêng của route con.
5. Tách [PublishedPortfolios](../src/portfolios/published-portfolios.ts) cho hồ sơ, tìm theo chủ sở hữu và slug, sitemap. Dùng chung bước xác định portfolio ở ba route public.
6. Rà module import và export. Giữ aggregation Explore ở Public cho Phase 4.

**Điều kiện hoàn thành** — Service quản trị không thực thi query. Pages không đăng ký PortfolioModel. Các trường hợp 403, 404, 409, slug, category, nội dung populate và lọc xuất bản khớp [bảng hợp đồng](ARCHITECTURE.md).

## Phase 3 · Pages

Xem [PagesRepository](../src/pages/pages.repository.ts) cho quản trị và [PublishedPages](../src/pages/published-pages.ts) cho truy vấn công khai.

1. **Chốt hành vi.** Đối chiếu [PagesController](../src/pages/pages.controller.ts), [PageSchema](../src/pages/schemas/page.schema.ts), DTO và [client](../client/src/features/pages/page.service.ts). Liệt kê thao tác đọc, ghi và trường trả về ở từng route.
2. **Tách PagesRepository.** Gom truy vấn theo portfolio, tìm theo cặp page ID và portfolio ID, kiểm tra trùng slug có loại trừ ID hiện tại, lưu document và xóa. Giữ `order` rồi `createdAt` tăng dần.
3. **Giữ quyền truy cập trong luồng quản trị.** Mọi thao tác đi qua `requireForPages` trước khi truy vấn Page. Dùng `addPage` và `removePage` đã có. Bảo toàn lỗi 404 của portfolio, 404 của page và 409 của slug.
4. **Rà quy tắc ghi.** Giữ fallback `layout = { sections: [] }` khi tạo và cách PATCH xử lý field vắng mặt. Chỉ tách `page-write.ts` nếu việc chuẩn bị dữ liệu đủ phức tạp.
5. **Tạo PublishedPages.** Tách danh sách trang, navigation, đếm, lấy layout và sitemap. Giữ projection riêng cho từng nơi gọi. Trang gốc `/` vẫn ánh xạ sang `home` theo `normalizeSlug`.
6. **Nối module.** Export truy vấn public từ PagesModule, import vào PublicModule. Bỏ inject và đăng ký PageModel ở Public khi đã chuyển hết query trực tiếp. Đảm bảo model Page vẫn có trên kết nối để Portfolio populate.

**Điều kiện hoàn thành** — Không còn query Page trong PagesService hoặc PublicService ngoài aggregation liên collection. Client vẫn nhận đúng layout, navigation, thứ tự trang và lỗi. Kiểm tra từng thao tác tạo và xóa chỉ cập nhật quan hệ một lần.

## Phase 4 · Public, SEO và sitemap

1. Đối chiếu tra cứu username với AccountsService. Giữ cách trả lỗi cho hồ sơ không tồn tại và các trường công khai được phép.
2. Tách `listAllPublished` thành truy vấn discovery. Giữ điều kiện category, excludeUsername, tìm kiếm, các lookup, thứ tự và phân trang. Đối chiếu riêng pipeline đếm và pipeline lấy dữ liệu.
3. Tách logic tạo sitemap. Dùng các provider public, giữ `lastmod`, thứ tự, URL và XML do controller trả về.
4. Tách metadata và hàm ghép URL. Bảo toàn fallback ảnh, tiêu đề, mô tả và loại trang. Đọc TD-08 trước khi tái sử dụng lệnh mở bài.
5. Rà các dependency còn lại của PublicService, bỏ provider thừa sau khi kiểm tra tất cả nơi dùng.

**Điều kiện hoàn thành** — Luồng profile, hub, page, post, Explore, sitemap, robots và metadata giữ URL, response, phân trang và hành vi với nội dung chưa xuất bản.

## Phase 5 · Client PostType và Post

1. Từ `post.service.ts` cũ, tách API PostType và upload. Chuyển các type dùng chung ra khỏi module gọi HTTP.
2. Chuyển tính thời gian đọc và trích xuất văn bản thành hàm thuần. Giữ cả hai dạng dữ liệu BlockNote và `sections`.
3. Tách state PostType khỏi `postStore.ts` cũ. Rà loading, error, reset và thứ tự fetch ở từng nơi dùng trước khi đổi selector.
4. Đối chiếu CreatePostPage, EditPostPage, PortfolioDetailPage, ProfilePage và PostPreviewPage. Tái sử dụng các phần form, custom field và xử lý ảnh thực sự giống nhau.

**Điều kiện hoàn thành** — Không còn import cũ bị bỏ sót. Route, payload, trải nghiệm nhập liệu, hiển thị và xử lý lỗi giữ nguyên.

## Phase 6 · AI

1. Lần theo `generateLayout` từ [AiService](../src/ai/ai.service.ts) đến [intent](../src/ai/intent), [agents](../src/ai/agents), blueprint, tool registry và lịch sử. Ghi lại từng nhánh và điều kiện dừng.
2. Tách phân loại yêu cầu, dựng context chỉnh sửa và bản đồ layout. Giữ thứ tự ưu tiên của routing, ID và thứ tự node.
3. Tách prompt builder theo nhiệm vụ. Bảo toàn từng phần prompt, thứ tự ghép, schema và cấu hình model.
4. Tách tính khác biệt layout, tên node và tóm tắt. Rà cách xử lý section lồng nhau và trường hợp không có thay đổi.
5. Chỉ tạo interface provider nếu có nhiều cách gọi thực sự cùng hợp đồng. Giữ AiService điều phối. Đối chiếu [spec hiện có](../src/ai/ai.modification.spec.ts) và lịch sử trước khi chuyển code.

**Điều kiện hoàn thành** — Mỗi nhánh vẫn dựng cùng request và xử lý cùng cấu trúc kết quả. Ghi riêng phần đã rà bằng code và phần đã gọi nhà cung cấp thực tế.

## Các phase mở rộng

| Phase | Thứ tự thực hiện | Dấu hiệu hoàn thành |
| --- | --- | --- |
| 7 · Accounts và Auth | Tách Account và UserProfile, rồi rà đăng nhập, xác minh email, refresh, reset và logout | Giữ hợp đồng JWT, thời hạn, dữ liệu công khai và luồng xác thực |
| 8 · Components | Tách query, khởi tạo mặc định, định nghĩa và mapping. Đối chiếu registry với editor và AI | Layout cũ vẫn dùng được cùng định danh component |
| 9 · Media | Tách Cloudinary, truy vấn theo chủ sở hữu, thư mục, upload và xóa | URL, publicId, quyền và dữ liệu trả về giữ nguyên |
| 10 · Client | Áp dụng mô hình Phase 5 từng feature. Để editor, renderer và AI sau các màn hình quản trị | Không đổi route, layout JSON, i18n và giao diện |
| 11 · Common và config | Rà type và tiện ích dùng chung, cấu hình từng tích hợp, biến mẫu và xử lý lỗi | Tài liệu cấu hình khớp code, không chứa secret, không đổi lỗi HTTP |
| 12 · Rà soát | Phân loại [technical debt](TECHNICAL_DEBT.md), xác minh từng mục và lập thay đổi độc lập theo mức ảnh hưởng | Mỗi vấn đề có quyết định, bằng chứng và phạm vi thay đổi cụ thể |
