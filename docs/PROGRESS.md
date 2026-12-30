# Tiến độ refactor

**Đã hoàn thành Phase 1–12, TD-01, TD-14, [M1](M1_COLLECTIONS.md), [M2](M2_SCHEMA_FORMS.md), [M3](M3_PROJECT_SOURCES.md) và [M4](M4_BLOCKS_EDITOR.md) cùng [M5 rút gọn](M5_PAGE_DRAFTS.md)** trên nhánh `codex/refactor-posttype-post`. Đã push [M6](M6_DYNAMIC_CONTENT.md) tại [d55dbe6](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/d55dbe6061b1e3a048b93204d7b6ff1a0228ff28). Dashboard dùng API Collection/Entry cho cả Blog và dữ liệu tùy chỉnh. MongoDB local đã chuyển sang hai kho nội dung chung trong M7.1. Chưa merge vào main hoặc deploy.

Đã push [M6.1 · Trình thiết kế](M6_1_EDITOR.md) tại [4ab235a](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/4ab235a97eec50ada4683a21003439615144596d). [M6.2](M6_2_RESPONSIVE.md), [M6.2.1](M6_2_1_EDITOR_UI.md) và npm Workspaces ở commit [275aaac](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/275aaac81ad16599b9937009cc5eecbce632d0a1). Backend và frontend ở chế độ development đã build thành công. Chưa kiểm thử chức năng. Xem [task 37](../task/task-37.md).

**[M6.3 · Thư viện component](M6_3_COMPONENT_LIBRARY.md)** đã push lên `codex/refactor-posttype-post` tại [f9b0c7c](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/f9b0c7ce483fa6e23675e817362ae77a69e8f883). Có 45 loại block, 16 loại được phép sinh bằng AI. Đã build backend và frontend development, Vite còn cảnh báo bundle lớn. Chưa kiểm thử chức năng, tích hợp MongoDB hay Gemini.

- [Task 38 · Định nghĩa block](../task/task-38.md)
- [Task 39 · Bố cục](../task/task-39.md)
- [Task 40 · Điều hướng](../task/task-40.md)
- [Task 41 · Nội dung](../task/task-41.md)
- [Task 42 · Đa phương tiện](../task/task-42.md)
- [Task 43 · Điều khiển form](../task/task-43.md)
- [Task 44 · Bảng chèn](../task/task-44.md)
- [Task 45 · Tích hợp và tài liệu](../task/task-45.md)

- [Task 46 · Commit và push M6.3](../task/task-46.md)

**[M6.4 · Thành phần và thiết kế dùng chung](M6_4_GLOBAL_COMPONENTS.md)** đã push tại [1842354](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/18423547c547329d718a20ea1583c118099b50c1). Thư viện bản gốc, Header, Footer và theme dùng quy trình xuất bản riêng. Đã kiểm tra nháp, xuất bản Header và theme, xung đột revision khi chạy M6.5. Xem [task 47](../task/task-47.md) và [task 48](../task/task-48.md).

**[M6.5 · Tìm kiếm, lọc và phân trang](M6_5_VISITOR_LISTS.md)** đã push tại [7f545b9](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/7f545b990e4ba73fd9bbce509653656b03ececc6). Đạt 99 ca backend, 20 ca client, 53 ca HTTP trên MongoDB Docker. Đã kiểm tra Chrome ở desktop, 375 px và đo truy vấn với 10.000 Entry. Xem [task 49](../task/task-49.md) và [task 50](../task/task-50.md).

**[M6.6 · Thư viện mẫu](M6_6_TEMPLATES.md)** đã push tại [48dead1](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/48dead15d5262881074f56a2205592d61cb963dd). Lưu Page và nhóm khối, chèn vào editor, tạo trang hoặc Project độc lập. Backend và frontend development build thành công. Đạt 99 ca backend, 22 ca client, 58 ca HTTP trên MongoDB Docker. Đã kiểm tra luồng editor và Dashboard trên Chrome. Xem [task 51](../task/task-51.md) và [task 52](../task/task-52.md).

**[M7 · Hành vi](M7_LOGIC.md)** đã push tại [1458edd](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/1458edde6b7cc55c90b309683115cc8ffb766648). Editor có biến, sự kiện, điều kiện, hành động, quiz và nhật ký. Chỉ chủ sở hữu có quyền tạo Entry nháp từ Xem trước. Xem [task 53](../task/task-53.md).

**[Dọn Dashboard Blog](M1_COLLECTIONS.md)** đã push cùng M7. Xem [task 56](../task/task-56.md). Đã bỏ tab Posts trong Project và hai thư mục tính năng Post/PostType phía client. Tại mốc M7, backend vẫn dùng BlogAdapter. M7.1 đã gỡ lớp này. Xem [task 54](../task/task-54.md).

Tại M7, build backend và frontend development thành công. Đạt 99 ca backend, 29 ca client, 66 ca HTTP với MongoDB Docker. Đã kiểm tra quiz và quản lý Blog trên Chrome. Còn nghiệm thu đầy đủ M6.3 và M6.4.

**[M7.1 · Hợp nhất dữ liệu Blog](M7_1_CONTENT_MIGRATION.md)** đã triển khai cục bộ và chuyển MongoDB sau khi thử khôi phục. Đã gỡ Post, PostType và adapter. Build đạt, kiểm tra 99 ca backend, 29 ca client, 69 ca HTTP, 1 ca migration, Chrome và Nest với DB đã chuyển. Xem [kế hoạch ban đầu](../task/task-55.md) và [báo cáo](../task/task-57.md). Đã push [c4b6899](../task/task-58.md).

**[M8 · Biểu mẫu và phản hồi](M8_FORMS.md)** đã push cùng giao diện Collections tại [e4bd2f0](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/e4bd2f0d4855d98f0267be5931b526e9897c68d3). Hộp thư tách khỏi Entry, chỉ chủ dự án có quyền đọc và xóa. Build đạt, 100 ca backend, 32 ca client, 75 ca HTTP với MongoDB Docker, 1 ca migration và luồng Chrome gửi thật đến khi xóa. Xem [task 59](../task/task-59.md). Đã đối chiếu SHA trên origin trong [task 61](../task/task-61.md).

**[Điều hướng Collections và quyền dự án](../task/task-60.md)** đã push cùng M8. [Figma](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw?node-id=2-147) có 8 màn hình. Thanh bên dẫn thẳng đến từng dự án, quyền của mỗi nguồn nằm trong một tab riêng. Đã kiểm tra build, ESLint phần Collections, 32 ca client và luồng lưu thật trong Chrome với Nest và MongoDB riêng.

**[M8.1 · Bộ UI dùng chung](M8_1_DESIGN_SYSTEM.md)** đã push tại [ceaca3a](https://github.com/hieurury/Headless-CMS-Portfolio-generate/commit/ceaca3a547c7812e8ea57f87a1149fb223a478d3). Xem [task 63](../task/task-63.md). Đã chuẩn hóa breadcrumb, khung trang, bảng, nút và hộp xác nhận với shadcn/ui, Radix và Tailwind. Sửa lệch phiên bản React và React DOM trong lockfile M8. Build đạt, 100 ca backend, 75 ca HTTP và 37 ca client đạt. Đã kiểm tra Chrome với MongoDB riêng. Xem [task 62](../task/task-62.md).

**[M8.2 · Điều hướng dashboard](M8_2_DASHBOARD_NAVIGATION.md)** nằm trên nhánh `codex/refactor-posttype-post`. Dự án, Collections, nguồn dự án, Blog, Media và hộp thư có chung khung điều hướng. Đã kiểm tra 165 ca client, 100 ca backend, 75 ca HTTP với MongoDB Docker và luồng trên Chrome. Ba khung desktop trên Figma đã tạo, các biến thể mobile và liên kết prototype chưa có trên Figma do hạn mức Starter. Xem [task 64](../task/task-64.md) và [task 65](../task/task-65.md).

**[M8.3 · Trải nghiệm quản lý và xuất bản](M8_3_PRODUCT_UX.md)** nằm trên nhánh `codex/refactor-posttype-post`. Dashboard dùng bản xem trước trang chủ, Collections có thống kê theo tài khoản. Đã thêm cảnh báo rời form, kiểm tra xuất bản và tách tải mã. Build đạt, 179 ca client, 100 ca backend, 78 ca HTTP với MongoDB Docker và kiểm tra Chrome. Bản thiết kế SVG đã có, Figma Starter hết lượt. Xem [task 67](../task/task-67.md) và [task 68](../task/task-68.md).

## Tiếp tục ở đâu

Để tự kiểm tra bằng tài khoản và database riêng, chạy `npm.cmd run test:manual` rồi làm theo [checklist M2 và M3](TEST_M2_M3.md) hoặc [các bước thử M4](M4_BLOCKS_EDITOR.md#tự-thử-trên-chrome). [Task 28](../task/task-28.md) ghi kết quả sau M6 với 50 ca HTTP trên MongoDB Docker, 19 ca client, 63 ca backend và thao tác trên Chrome.

1. TD-01 đã giới hạn dữ liệu dashboard theo tài khoản. TD-14 đã giới hạn trường tùy chỉnh công khai. Người dùng chọn Blog trong Dashboard → Collections rồi mở **Trường công khai** để xác nhận các trường được hiển thị.
2. Vào **Dashboard → Collections → Nguồn dự án** để duyệt website cũ. Xem [M3](M3_PROJECT_SOURCES.md) và [ERD](ARCHITECTURE.md#erd-hien-tai). TD-02 và TD-03 đã sửa. Đã xử lý TD-04, TD-13, TD-07 và TD-08. Giữ React + Vite, chưa chuyển SSR.
3. M4 đã dùng chung định nghĩa 13 block, trong đó AI tạo được 12 loại. Preview và trang công khai dùng cùng bộ render. [M5](M5_PAGE_DRAFTS.md) tách Lưu nháp, Xuất bản và Hủy nháp cho từng Page. M6 thêm **Dữ liệu** trong editor để tạo danh sách và trang chi tiết theo Entry. Xem [roadmap](DEVELOPMENT_PLAN.md) với các mốc M6.1–M6.6 trước M7, M7.1, M8 và M9. Undo/Redo chỉ tồn tại trong phiên.
4. Đối chiếu [cấu hình môi trường](PROJECT_CONTEXT.md) và nhánh trước khi chạy. Khi chuyển máy, các thay đổi local chỉ có trên Cloud sau khi commit và push.

## Nhật ký công việc

| Tệp | Kết quả |
| --- | --- |
| [task-37](../task/task-37.md) | Chuẩn hóa import với npm Workspaces và một lockfile gốc. Đã build backend và client với cấu hình development. |
| [task-36](../task/task-36.md) | Dọn đầu ra build cũ và mới trong `dist/` ở gốc repo, rà phạm vi package dùng chung. |
| [task-35](../task/task-35.md) | Biên dịch CSS lúc xuất bản, xuất CSS qua API và áp dụng cho trang công khai, preview và nội dung động. |
| [task-34](../task/task-34.md) | Tách package TypeScript dùng chung cho layout, backend và frontend. |
| [task-33](../task/task-33.md) | M6.2.1 dùng Radix UI và Tailwind cho editor, phím tắt zoom và thanh cuộn tự ẩn. |
| [task-32](../task/task-32.md) | Ghi mã lỗi Gemini theo bước tạo layout, loại dữ liệu nhạy cảm khỏi log. Kiểm tra kiểu backend đạt, chưa gọi Gemini thật. |
| [task-31](../task/task-31.md) | Sửa TS2339 trong M6.2. Backend và frontend đều qua kiểm tra kiểu bằng `tsc --noEmit`. |
| [task-30](../task/task-30.md) | Push M6.1 và triển khai M6.2 cho desktop, tablet và mobile |
| [task-29](../task/task-29.md) | Push M6, cập nhật roadmap và triển khai M6.1 cho Page Editor |
| [task-28](../task/task-28.md) | M6 · Query, Binding, danh sách và trang chi tiết động |
| [task-27](../task/task-27.md) | M5 rút gọn · Lưu nháp, xuất bản và hủy bản nháp từng trang |
| [task-26](../task/task-26.md) | Hoàn thiện M4 và xác định phạm vi phiên bản |
| [task-25](../task/task-25.md) | M4 · Dùng chung định nghĩa block và tách trình chỉnh sửa |
| [task-24](../task/task-24.md) | Hoàn thiện M3 và kiểm tra giao dịch MongoDB |
| [task-23](../task/task-23.md) | Rà soát Project, Post và Entry theo kiến trúc và đặc tả M1–M3 |
| [task-22](../task/task-22.md) | Kiểm tra M2 và M3 trên MongoDB Docker và dashboard |
| [task-21](../task/task-21.md) | M3 · Project, Page và quyền đọc nguồn dữ liệu |
| [task-20](../task/task-20.md) | Đẩy M2 lên nhánh refactor |
| [task-19](../task/task-19.md) | ERD · Đối chiếu MongoDB hiện tại với kiến trúc đích |
| [task-18](../task/task-18.md) | M2 · Schema đệ quy và form nhập Entry |
| [task-17](../task/task-17.md) | M1 · Collection và Entry, giữ tương thích Blog |
| [task-16](../task/task-16.md) | TD-14 · Chủ tài khoản chọn trường được công khai |
| [task-15](../task/task-15.md) | TD-01 · Mỗi tài khoản quản lý bài của mình |
| [task-14](../task/task-14.md) | Lưu mốc refactor và tắt triển khai tự động |
| [task-1](../task/task-1.md) | Phase 1–2 và kiểm kê M0 |
| [task-2](../task/task-2.md) | Phase 3 · PagesRepository và PublishedPages |
| [task-3](../task/task-3.md) | Phase 4 · Public, Explore, sitemap và metadata |
| [task-4](../task/task-4.md) | Phase 5 · Client PostType, Post, form và upload |
| [task-5](../task/task-5.md) | Phase 6 · Điều phối AI, context, prompt và diff |
| [task-6](../task/task-6.md) | Phase 7 · Tài khoản, hồ sơ và Auth |
| [task-7](../task/task-7.md) | Phase 8 · Registry và Components |
| [task-8](../task/task-8.md) | Phase 9 · Media và Cloudinary |
| [task-9](../task/task-9.md) | Phase 10 · Client theo feature, editor và renderer |
| [task-10](../task/task-10.md) | Phase 11 · Cấu hình và type |
| [task-11](../task/task-11.md) | Cấu hình thật, Docker và thay đổi cách xử lý lỗi theo yêu cầu mới |
| [task-12](../task/task-12.md) | Phase 12 · Đối chiếu hành vi và technical debt |
| [task-13](../task/task-13.md) | Thứ tự phát triển tiếp theo |

## Kiểm tra sau refactor

- Từ [task 15](../task/task-15.md), `npm run test:m0` yêu cầu MongoDB Docker thật. Xem [task 17](../task/task-17.md) về kết quả và kiểm tra tương thích mới nhất.

- Xem [task 11](../task/task-11.md) về kết nối thật. Không gửi email, tạo nội dung AI, upload hoặc xóa media thật trong lượt kiểm tra kết nối.
- Xem [task 12](../task/task-12.md) về TypeScript, build và kiểm tra hàm AI. Chưa kiểm tra bằng trình duyệt hoặc chạy toàn bộ luồng nghiệp vụ trên dữ liệu thật.
- [Kế hoạch gốc](REFACTOR_PLAN.md) giữ tiêu chí cũ để đối chiếu. Yêu cầu bổ sung về lỗi tích hợp và biến môi trường có hiệu lực sau Phase 11. Khi đọc nhật ký các phase trước, áp dụng quyết định mới nhất ở task 11.

Nhánh bàn giao là `codex/refactor-posttype-post` trong `hieurury/Headless-CMS-Portfolio-generate`. Các mã dưới đây là mốc code. Khi tiếp tục trên fork hoặc sau khi squash, đối chiếu file và nội dung thay đổi nếu SHA khác.

## Các mốc đã thực hiện

| Phase | Commit | Phạm vi |
| --- | --- | --- |
| 1 | `78302ce` | Tách repository PostType và Post, quy tắc ghi bài, truy vấn public và chuẩn hóa controller. Xem [chi tiết](refactor-posttype-post.md). |
| 2a | `9bcb0af` | Tách [PortfoliosRepository](../src/portfolios/portfolios.repository.ts), thống nhất kiểm tra slug, giữ phân quyền riêng cho quản trị và Pages. Chuyển cập nhật tham chiếu Page về Portfolios. |
| 2b | `3ecc229` | Thêm [PublishedPortfolios](../src/portfolios/published-portfolios.ts), dùng chung tra cứu portfolio ở ba route public và giới hạn dữ liệu hồ sơ, sitemap theo nhu cầu đọc. |

## Quyết định tại thời điểm Phase 2

- Giữ default danh mục ở `PortfoliosService.create`. Chưa cần tệp quy tắc ghi riêng chỉ cho một biểu thức.
- Đưa phần giao tiếp giữa Pages và Portfolios vào Phase 2 để bỏ quyền ghi trực tiếp PortfolioModel từ Pages. `PagesService` vẫn quản lý truy vấn Page.
- Giữ hai lệnh aggregate của Explore ở Public cho Phase 4. Các truy vấn portfolio công khai còn lại đã đi qua `PublishedPortfolios`.
- Giữ quyền truy cập, DB schema, route, cấu trúc client và thứ tự ghi hiện tại. Xem [bảng hành vi](ARCHITECTURE.md) trước khi thay đổi.

## Phạm vi xác minh ở các mốc trước

Phase 1 và 2 mới được rà qua mã nguồn, đối chiếu diff, nơi gọi và đăng ký provider. Chưa chạy build, kiểm thử, MongoDB, ứng dụng hoặc dịch vụ AI trong hai đợt này. Chưa xác minh hành vi runtime. Không có migration hay thay đổi cấu hình môi trường trong các commit trên.

### M0 · Hành vi cũ trên dữ liệu mẫu

- [Kiểm kê](M0_BASELINE.md) bao gồm tám model, collection vật lý, index, field, tham chiếu, route và layout. [Fixture](../test/content-migration/legacy-fixture.ts) có hai tài khoản, một chủ có hai website.
- [Kiểm thử hồi quy](../test/m0/legacy.e2e-spec.ts) dùng MongoDB tạm, JWT thử nghiệm và cùng cấu hình HTTP với ứng dụng. Khai báo tường minh kiểu chuỗi của Post.status để Nest đọc được enum khi Jest nạp schema. Giữ nguyên giá trị enum và mặc định.
- `npm run test:m0` đạt 15/15, gồm 10 ca tương thích và 5 ca ghi nhận hành vi cần xử lý riêng. Kiểm tra TypeScript không phát sinh file cho bộ M0 cũng đạt. Mongoose cảnh báo tùy chọn `new` trong cập nhật Post.
- Chưa chạy toàn bộ test, build, frontend hay AI. Chưa đọc dữ liệu thật, chuyển dữ liệu, gán Project, sửa quyền hoặc đổi hợp đồng. Trước migration cần đối chiếu collection và index trên bản sao được cấp quyền.
