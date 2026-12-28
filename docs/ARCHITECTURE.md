# Kiến trúc Headless CMS

Backend hiện là một ứng dụng NestJS gồm các module theo nghiệp vụ. Các mục từ đây đến hết phần “Khác biệt giữa các luồng đọc” mô tả code sau Phase 12 và M7. Xem [ERD MongoDB hiện tại](#erd-hien-tai) để đối chiếu nơi lưu dữ liệu. Khi refactor, giữ hành vi mà controller và client đang dựa vào. [Mô hình đích](#mo-hinh-dich) ghi các quyết định thiết kế cho những đợt phát triển tiếp theo. Xem [tiến độ](PROGRESS.md) để biết phần nào đã triển khai.

## Trách nhiệm trong một module

| Thành phần | Quyết định tại đây | Ví dụ |
| --- | --- | --- |
| Controller và DTO | Route, guard, tham số, lấy JWT qua `@CurrentUser()`, validation | [PortfoliosController](../src/portfolios/portfolios.controller.ts) |
| Service | Thứ tự thao tác, kiểm tra quyền, default nghiệp vụ, lỗi HTTP | [PortfoliosService](../src/portfolios/portfolios.service.ts) |
| Hàm nghiệp vụ | Chuẩn bị dữ liệu nhiều bước có thể đọc độc lập với MongoDB | [post-write.ts](../src/posts/post-write.ts) |
| Repository | Chuyển ObjectId, filter, sort, populate, save, cập nhật quan hệ | [PortfoliosRepository](../src/portfolios/portfolios.repository.ts) |
| Truy vấn công khai | Bộ lọc xuất bản và danh sách field cần cho từng màn hình | [PublishedPortfolios](../src/portfolios/published-portfolios.ts), [PublishedPosts](../src/posts/published-posts.ts) |
| Schema | Cấu trúc lưu trữ, default, index, tham chiếu model | [PortfolioSchema](../src/portfolios/schemas/portfolio.schema.ts) |

Tách hàm khi có quy tắc cần đọc, dùng lại hoặc thay đổi độc lập. Với Post, tạo slug và xác định ngày xuất bản có nhiều nhánh nên nằm ở `post-write.ts`.

## Quan hệ giữa các module sau M6

```mermaid
flowchart LR
  TemplatesModule --> PagesModule
  TemplatesModule --> PortfoliosModule
  ProjectsModule --> DynamicModule
  PublicModule --> DynamicModule
  DynamicModule --> ContentModule
  ProjectsModule --> ContentModule
  ProjectsModule --> PortfoliosModule
  ProjectsModule --> PagesModule
  PublicModule --> ContentModule
  ContentModule --> PosttypeModule
  ContentModule --> PostsModule
  PosttypeModule --> PostsModule
  PostsModule --> PosttypeDataModule
  PosttypeModule --> PosttypeDataModule
  PagesModule --> PortfoliosModule
  PublicModule --> PagesModule
  PublicModule --> PortfoliosModule
  PublicModule --> PostsModule
  PublicModule --> PosttypeModule
  PublicModule --> AccountsModule
```

- **Project và nguồn dữ liệu.** [ProjectsModule](../src/projects/projects.module.ts) ánh xạ thông tin Portfolio và Page qua service đang sở hữu dữ liệu. ProjectsService xác minh Collection, trường và bản ghi theo JWT trước khi PortfoliosRepository cập nhật một phiên bản quyền. [Đặc tả M3](M3_PROJECT_SOURCES.md) mô tả chuyển quyền website cũ và API.
- **[Hành vi Page](M7_LOGIC.md).** `PageLayout.logic` nằm cùng bản nháp hoặc bản xuất bản. Layout-core kiểm tra cấu trúc tham chiếu. Runtime React chạy trong PageRenderer. ProjectLogicService gọi PagesService, ProjectsService và ContentService để tạo Entry nháp sau khi kiểm tra chủ sở hữu. PublicService loại bỏ đích ghi và ánh xạ trường.
- **Collection và Entry.** Dashboard dùng API Collections cho cả Blog và custom. [ContentModule](../src/content/content.module.ts) dùng BlogAdapter để gọi PosttypeService và PostsService cho dữ liệu Blog. ContentRepository quản lý riêng `collection_definitions` và `entries`. Mọi truy vấn quản lý được giới hạn theo chủ sở hữu. Sửa và xóa Entry qua API Collections kiểm tra cả Collection. Màn hồ sơ và liên kết cũ có thể đọc Blog theo tài khoản khi thiếu Collection ID. PublicModule dùng PublishedEntries cho nguồn custom và Blog. Xem [bảng ánh xạ và API M1](M1_COLLECTIONS.md).
- **PostType và Post.** PosttypeDataModule cung cấp repository để xác minh loại bài của cùng tài khoản khi ghi. Mọi thao tác dashboard lọc theo `sub` của JWT, kể cả xóa dây chuyền. Người dùng quản lý nội dung của mình, không có vai trò admin toàn hệ thống. Chỉ khi xóa được loại bài của tác giả mới gọi `PostsService.removeByPostType`. Public cần model Posttype trên cùng kết nối để `populate('postTypeId')`. Xem [ghi chú Phase 1](refactor-posttype-post.md).
- **Portfolios và Pages.** Portfolios export `PortfoliosService` và `PublishedPortfolios`. Repository là nội bộ. Pages giữ đăng ký model Page. Portfolios tham chiếu tên model `Page` để populate, nên không cần import ngược PagesModule.
- **Public.** Profile, hub, page và post qua PublicService. PagesModule cung cấp [PublishedPages](../src/pages/published-pages.ts). Chỉ [PortfolioDiscovery](../src/public/portfolio-discovery.ts) truy vấn PortfolioModel ở Public để lọc, đếm và phân trang Explore.
- **Tài khoản.** Auth dùng AccountsService. AccountsRepository ghi Account, UserProfilesRepository ghi UserProfile và cung cấp hai truy vấn public. Đổi username vẫn ghi tuần tự hai document.
- **Nháp trang.** [M5](M5_PAGE_DRAFTS.md) thêm một snapshot tùy chọn vào Pages. PagesService quản lý cả hai nhóm API. PublishedPages chỉ chọn trường gốc đã công khai. Editor và hai trang xem dùng chung PageSurface.
- **Trang động.** [DynamicModule](../src/dynamic/dynamic.module.ts) dùng PublishedEntries của ContentModule để đọc dữ liệu đã cấp cho Project. ProjectPreviewController và PublicService dùng chung DynamicLayouts. SitemapService tra từng slug hợp lệ theo cùng quyền. Pages lưu cấu hình trong layout và chốt `detailRoute` cùng bản xuất bản. [ProjectCardService](../src/projects/project-card.service.ts) gọi ContentService và ProjectsService trong cùng giao dịch để tạo Collection, xuất bản Entry và cấp quyền sau khi chủ Project xác nhận. Xem [M6](M6_DYNAMIC_CONTENT.md).
- **Block và editor.** [Danh mục dùng chung](../packages/layout-core/catalog.ts) cấp metadata cho Components, AI và registry React. [M4](M4_BLOCKS_EDITOR.md) tách lệnh và lịch sử trong `features/editor` khỏi `PageRenderer` dùng chung cho preview và trang công khai. Editor giữ lịch sử theo phiên. Block React nhận thuộc tính từ bên gọi. Chỉ các công cụ chỉnh sửa đọc `EditorContext`. ERD không đổi.
- **[M6.4](M6_4_GLOBAL_COMPONENTS.md).** PortfoliosModule quản lý thiết kế, bản nháp, phiên bản đang công khai và revision trên Portfolio. PublishedPagesModule tách lớp đọc Page đã xuất bản cho bước xác minh thiết kế. PagesService xác thực tham chiếu qua ProjectDesignService. PublicService chỉ lấy các bản gốc đã xuất bản cần cho trang và mở rộng trước khi gọi DynamicLayouts. Thư viện và bản nháp được loại khỏi response công khai.
- **[M6.5](M6_5_VISITOR_LISTS.md).** DynamicLayouts xác thực trạng thái khách theo từng ID danh sách. PublishedEntries phân giải quyền và chọn ContentRepository hoặc PublishedPosts. Cả hai dùng [queryPublished](../src/content/list-query.ts) để lọc, đếm, phân trang và xác nhận slug bằng MongoDB. Không đổi quan hệ giữa các module Nest. Cấu hình nằm trong layout của Page, trạng thái khách ở trình duyệt.
- **[M6.6](M6_6_TEMPLATES.md).** TemplatesModule quản lý bản chụp riêng trong collection `templates`, với index duy nhất trên cặp `owner, nameKey`. Không lưu tham chiếu đến Project gốc. ProjectDesignService xác minh quyền và cung cấp thiết kế đã lưu. PagesService tạo trang hoặc phối hợp với PortfoliosService tạo Project và trang chủ trong một transaction. Các bản sao không có kết nối dữ liệu tự động.
- **[M6.3](M6_3_COMPONENT_LIBRARY.md).** React và NestJS dùng cùng 45 định nghĩa. Quy tắc cây, trường gắn dữ liệu, tùy chọn responsive và danh sách 16 block cho AI đều lấy từ catalog. Bộ biên dịch CSS phiên bản 2 bổ sung bố cục trong Section, Grid, Spacer và Divider. Registry MongoDB chỉ thêm type còn thiếu khi khởi động. Các mẫu trong editor tạo cây độc lập.
- **Từ M6.2.1.** React và NestJS cùng dùng [layout-core](../packages/layout-core) qua npm Workspaces. Package khai báo các đường dẫn được phép import trong [exports](../packages/layout-core/package.json). Vite đọc TypeScript, Node đọc JavaScript đã biên dịch. Khi build, TypeScript dùng project references để biên dịch package trước backend. [PagesRepository](../src/pages/pages.repository.ts) biên dịch CSS từ mẫu trước khi nhân bản dữ liệu động. Page lưu `compiledCss` và `styleVersion` trên bản công khai, ngoài `draft`. [PublishedPages](../src/pages/published-pages.ts) chỉ lấy hai trường này khi đọc toàn bộ trang. PublicService trả CSS cùng layout, mỗi bản lặp dùng `styleId` trỏ tới ID block gốc. [Chi tiết và cách thử](M6_2_1_EDITOR_UI.md).
- **Components và Media.** ComponentRegistrySync gọi ComponentsRepository khi khởi động. UploadService kiểm tra quyền, gọi CloudinaryProvider và MediaRepository. Không tự chạy đồng bộ registry trên cơ sở dữ liệu thật để kiểm tra refactor.
- **AI.** AiService điều phối agent, tool và lịch sử. Tách quyết định route, prompt, sơ đồ cây, chuẩn hóa và so sánh thành hàm riêng. Xem [các nhánh](../task/task-5.md) và [quy tắc không thay thế dịch vụ](../task/task-11.md).
- **Client.** [features](../client/src/features) chứa API, type và state theo nghiệp vụ. Phần PostType là một slice của store Post để giữ loading, lỗi và reset. Router, bộ render, registry và i18n vẫn ở vị trí dùng chung.

### Sitemap lấy URL từ đâu

Khi nhận GET `/api/v1/public/sitemap.xml`, [PublicController](../src/public/public.controller.ts) gọi [SitemapService](../src/public/sitemap.service.ts). Đây là một lớp trong cùng ứng dụng Nest. Bốn dependency được truyền qua constructor, không cần chạy thêm server.

| Nguồn | Dữ liệu SitemapService sử dụng |
| --- | --- |
| AccountsService | Username và thời gian cập nhật hồ sơ, ánh xạ accountId sang username |
| PublishedPortfolios | Chủ sở hữu, slug và thời gian cập nhật website công khai |
| PublishedPages | Slug trang đã xuất bản trong website. Trang gốc được chuẩn hóa thành home |
| PublishedPosts | Slug bài và mốc thời gian theo cùng phạm vi Project với hub, Explore và chi tiết |

SitemapService trả danh sách đường dẫn, lastmod và cờ isPage. Controller thêm URL tĩnh, gắn tên miền và xuất XML. [MetadataService](../src/public/metadata.service.ts) xử lý thẻ chia sẻ riêng, dùng truy vấn chỉ đọc. Thiếu updatedAt thì bỏ lastmod. Khi lấy layout, PublishedPages kiểm tra lại portfolio và cờ xuất bản. Nếu trang biến mất hoặc bị ẩn sau khi đọc navigation, API trả 404.

## Hợp đồng Portfolio cần giữ

| Luồng | Điều kiện và kết quả |
| --- | --- |
| Tạo portfolio | Kiểm tra slug trong cùng owner. Trùng trả 409. Bắt buộc chọn 1–3 danh mục. Thiếu danh mục trả 400. |
| Danh sách quản trị | Lọc owner, sắp xếp `createdAt` giảm dần. Populate Page với `title slug order isPublished`. |
| Chi tiết, sửa, xóa | Tìm theo ID và populate đầy đủ Page. Thiếu portfolio trả 404. Sai owner trả 403. Chỉ kiểm tra slug khi thay đổi và loại trừ chính tài liệu đang sửa. |
| PATCH và DELETE | PATCH gán field rồi gọi `save()` để giữ validation và middleware. DELETE trả `{ deleted: true }`. Giữ nguyên hành vi với các Page liên quan. |
| Route con Pages | `requireForPages` tìm theo cả owner và ID, không populate. Thiếu hoặc sai owner đều trả 404. Khi ghi liên kết, kiểm tra lại cả ID và owner. |
| Đọc công khai | Tìm hồ sơ theo username chữ thường, sau đó lọc owner, slug và `isPublished: true`. Thiếu hồ sơ hoặc portfolio trả 404 tương ứng. Danh sách và sitemap chỉ đọc portfolio đã xuất bản. |

### Thứ tự ghi quan hệ Page

1. Tạo Page và thêm ID bằng `$addToSet` trong cùng transaction. Xóa Page theo ID và portfolio rồi `$pull` liên kết trong cùng transaction. Page.portfolio là nguồn chuẩn khi truy vấn.
2. Xóa PostType và các bài cùng tác giả trong một transaction. Tạo bài hoặc đổi loại khóa PostType đích qua cập nhật phiên bản trong transaction để tránh ghi bài mồ côi khi có yêu cầu xóa đồng thời. Dùng cùng session cho mọi lệnh ghi.
3. Cần MongoDB hỗ trợ transaction. Không tự sửa các tham chiếu cũ. Xem [task 24](../task/task-24.md).

## Công khai trường Blog

Chủ sở hữu Collection Blog chọn danh sách ID qua `PATCH /collections/:id/public-fields`. Route `PATCH /posttype/:id/public-fields` vẫn phục vụ client cũ. Thiếu danh sách hoặc danh sách rỗng thì không công khai trường tùy chỉnh. Chỉ ghép schema cùng tác giả với bài, giới hạn cả postType và post.postTypeId. Khóa trùng hoặc không thuộc schema bị ẩn. Danh sách bài công khai không chứa dữ liệu tùy chỉnh. Người viết xem đủ dữ liệu trong dashboard. Website legacy dùng danh sách này. Website đã chọn nguồn chỉ hiển thị phần giao với fieldIds của Project.

## Khác biệt giữa các luồng đọc

Truy vấn quản trị có thể trả về Mongoose document với dữ liệu populate. Truy vấn public chọn các field cần thiết với `lean()` khi chỉ đọc. Riêng `PublishedPosts.openBySlug` còn ghi lượt xem. Dùng $inc và giữ nguyên updatedAt khi đếm lượt xem. Các vấn đề đã biết nằm trong [technical debt](TECHNICAL_DEBT.md).

<a id="erd-hien-tai"></a>

## ERD hiện tại · MongoDB sau M7

Sơ đồ này phản ánh code đang chạy. Mô hình đích chỉ dùng `collection_definitions` và `entries` cho nội dung được mô tả trong [M7.1 · Hợp nhất dữ liệu Blog](M7_1_CONTENT_MIGRATION.md). Chưa chuyển dữ liệu.

Tên khối là tên collection vật lý. Mỗi khối chỉ liệt kê các trường cần để đọc quan hệ. `PK` là định danh, `UK` là khóa duy nhất và `FK` chỉ tham chiếu logic do ứng dụng quản lý. Ký hiệu `||` là đúng một, `o|` là không hoặc một, `o{` là không hoặc nhiều.

```mermaid
erDiagram
    accounts ||--o| user_profiles : accountId
    accounts ||--o{ portfolios : owner
    accounts ||--o{ templates : owner
    portfolios ||--o{ pages : portfolio
    portfolios }o..o{ collection_definitions : sources
    portfolios }o..o{ posttypes : blogSources
    accounts ||--o{ media : userId
    accounts ||--o{ posttypes : authorId
    accounts ||--o{ posts : authorId
    posttypes ||--o{ posts : postTypeId
    accounts ||--o{ collection_definitions : createdBy
    accounts ||--o{ entries : createdBy
    collection_definitions ||--o{ entries : collectionId
    entries }o..o{ entries : relation
    entries }o..o{ posts : relation

    accounts {
        ObjectId _id PK
        string username UK
        string email UK
    }
    user_profiles {
        ObjectId _id PK
        ObjectId accountId FK, UK
        string username UK
    }
    templates {
        ObjectId _id PK
        ObjectId owner FK
        string name
        string nameKey
        string kind
        object layout
        object meta
        object theme
    }
    portfolios {
        ObjectId _id PK
        ObjectId owner FK
        string slug
        array pages
        object sourcePolicy
        object design
        boolean isPublished
    }
    pages {
        ObjectId _id PK
        ObjectId portfolio FK
        string slug
        object layout
        string compiledCss
        number styleVersion
        object meta
        object draft
        object detailRoute
        boolean isPublished
    }
    media {
        ObjectId _id PK
        ObjectId userId FK
        string publicId
    }
    posttypes {
        ObjectId _id PK
        ObjectId authorId FK
        string slug UK
        array customFieldsSchema
        array publicFieldIds
    }
    posts {
        ObjectId _id PK
        ObjectId authorId FK
        ObjectId postTypeId FK
        string slug UK
        string status
        object customFieldsData
    }
    collection_definitions {
        ObjectId _id PK
        ObjectId createdBy FK
        string name
        array fields
    }
    entries {
        ObjectId _id PK
        ObjectId createdBy FK
        ObjectId collectionId FK
        object data
        string status
    }
    componentdefinitions {
        ObjectId _id PK
        string type UK
        string name
    }
```

**Cách đọc sơ đồ**

- Một tài khoản có thể sở hữu nhiều portfolio. `pages.portfolio` liên kết Page với Portfolio. `portfolios.pages[]` giữ danh sách ID theo chiều ngược lại. Hai khóa duy nhất ghép là `(owner, slug)` ở portfolios và `(portfolio, slug)` ở pages.
- Blog lưu trong `posttypes` và `posts`. Cả hai thuộc tài khoản. **Post chưa có trường portfolio.** [M3](M3_PROJECT_SOURCES.md) truy vấn bài qua nguồn của từng Project, giữ liên kết Post → Posttype.
- [M2](M2_SCHEMA_FORMS.md) lưu cây trường trong `collection_definitions.fields` và giá trị trong `entries.data`. Object và mảng nằm ngay trong document. Nét đứt thể hiện trường relation tùy chọn với ID nằm trong data. Đích có thể là Entry custom hoặc bài Blog cùng chủ sở hữu.
- `componentdefinitions` là danh mục loại block. Layout dùng khóa type, không lưu khóa ngoại ObjectId đến danh mục. Một số schema cũ ghi `ref: 'User'` cho ID tài khoản. Sơ đồ thể hiện quan hệ nghiệp vụ với accounts.
- [Kiểm tra MongoDB](../test/m0/legacy.e2e-spec.ts) đối chiếu tên collection và index. Sơ đồ mô tả schema của code hiện tại. Project dùng document portfolios. Hai nét đứt từ portfolios thể hiện nguồn Blog và custom được nhúng trong `sourcePolicy.sources[]`. Query, Binding và [kiểu theo chiều rộng](M6_2_RESPONSIVE.md) được nhúng trong cây block của layout và của bản nháp. Cấu hình `responsive` trên mỗi block dùng chung quy tắc với editor. Khi xuất bản, server biên dịch CSS từ mẫu. Khi đọc trang, server dựng nội dung động và trả CSS. Trình duyệt áp dụng các media query, React xử lý các thuộc tính riêng của component. `detailRoute` chỉ mô tả mẫu chi tiết đã xuất bản. Workspace vẫn thuộc kế hoạch phát triển.

### ERD chi tiết · Quyền đọc theo Project

```mermaid
erDiagram
    Project ||--o{ Page : contains
    Project ||--o{ ProjectDataSource : embeds
    Collection ||--o{ ProjectDataSource : supplies
    Collection ||--o{ Entry : contains
    Project {
        ObjectId id PK
        ObjectId ownerId FK
        number revision
    }
    ProjectDataSource {
        ObjectId collectionId FK
        string kind
        string access
        string scope
        array entryIds
        array fieldIds
        string filterFieldId
        scalar equals
    }
```

Đây là quan hệ logic. ProjectDataSource được định danh bởi Project và Collection. Mỗi lần lưu thay toàn bộ danh sách nguồn với điều kiện revision khớp. Xóa Project xóa cùng các kết nối nhúng. Collection và Entry vẫn thuộc tài khoản.

<a id="mo-hinh-dich"></a>

## Mô hình đích của nền tảng no-code

**Collection độc lập với Project. Entry thuộc một Collection. Page thuộc một Project.** Một Entry có thể xuất hiện ở nhiều website qua kết nối do người quản lý cấu hình. Gỡ kết nối hoặc xóa Project phải giữ nguyên nội dung dùng chung.

Giữ một backend NestJS tổ chức theo module nghiệp vụ (Modular Monolith). Áp dụng Clean Architecture ở phần có quy tắc độc lập như kiểm tra schema, quyền đọc dữ liệu và thực thi workflow. Module sở hữu dữ liệu phụ trách ghi. Headless CMS có thể phục vụ ứng dụng bên ngoài qua API. Web Builder cũng có thể xuất bản một trang tĩnh chưa kết nối dữ liệu.

```mermaid
erDiagram
    Workspace ||--o{ Collection : owns
    Workspace ||--o{ Project : owns
    Collection ||--o{ Entry : contains
    Project ||--o{ Page : contains
    Project ||--o{ ProjectDataSource : configures
    Collection ||--o{ ProjectDataSource : supplies
    ProjectDataSource ||--o{ Query : supports
    Page ||--o{ BlockNode : contains
    BlockNode ||--o{ Binding : uses
    Query ||--o{ Binding : supplies
```

Sơ đồ mô tả quan hệ logic cho nguồn Collection nội bộ. Ban đầu có thể dùng Account hiện tại làm phạm vi sở hữu cá nhân. Workspace là phạm vi dùng chung khi có cộng tác. Việc tạo bảng hoặc collection vật lý cho từng khái niệm sẽ được quyết định khi triển khai.

### Từ điển chuyển đổi

| Tên hiện tại | Tên đích | Trách nhiệm |
| --- | --- | --- |
| `Posttype` / `PostType` | `CollectionDefinition` trong code, **Collection** trên giao diện | Định nghĩa một tập dữ liệu. Phân biệt với collection vật lý của MongoDB. |
| `Post` | `Entry` | Một bản ghi có dữ liệu hợp lệ theo Collection. |
| `customFieldsSchema` / `customFieldsData` | `fields` / `data` | Định nghĩa trường nằm trên Collection, giá trị nằm trên Entry. |
| `postTypeId` | `collectionId` | Xác định Collection của Entry. |
| `authorId` | `createdBy` | Ghi nhận người tạo. Tách riêng quyền sở hữu và tác giả hiển thị nếu hai vai trò khác nhau. |
| `POST_STATUS` | `EntryStatus` | Quản lý trạng thái nội dung, giữ ánh xạ các giá trị cũ. |
| `Portfolio` / `PortfolioMeta` | `Project` / `ProjectSettings` | Website hoặc ứng dụng, kèm cấu hình theme, SEO và phát hành. |
| `LayoutSection` / `PageLayout` | `BlockNode` / `PageDefinition` | Một nút và cấu trúc cây của trang. Duy trì khả năng đọc `layout.sections` cũ. |
| `ComponentDefinition` / `ComponentRegistry` | `BlockDefinition` / `BlockRegistry` | Chia sẻ định nghĩa thuộc tính, mặc định và quy tắc lồng block. React đảm nhiệm hiển thị. |

**Blog là một mẫu Collection.** Các trường tiêu đề, slug, ảnh bìa, mô tả, thẻ, SEO, bố cục và thông tin đọc bài cần được bảo toàn khi ánh xạ Blog cũ. Không bắt buộc Collection như Questions hay Employees phải có các trường này. Lượt xem thuộc nghiệp vụ thống kê. Xem [kế hoạch tương thích](REFACTOR_PLAN.md#tuong-thich).

### Schema lồng nhau

[M2 đã triển khai schema đệ quy và form](M2_SCHEMA_FORMS.md) cho Collection custom. Định nghĩa đã tạo giữ nguyên cấu trúc. Các quy tắc thay đổi khóa và kiểu dưới đây là yêu cầu cho trình sửa schema về sau.

Mỗi trường có ID ổn định, khóa dữ liệu và nhãn hiển thị. Đổi nhãn giữ nguyên liên kết. Đổi khóa, đổi kiểu hoặc xóa trường cần xem trước ảnh hưởng lên Entry, Query và Binding. Ví dụ TypeScript dưới đây minh họa kiểu đệ quy, chỉ liệt kê một số loại trường.

```typescript
interface FieldDefinition {
  id: string;
  key: string;
  label: string;
  required?: boolean;
  schema: ValueSchema;
}

type ValueSchema =
  | { type: 'text'; maxLength?: number }
  | { type: 'number'; min?: number; max?: number }
  | { type: 'boolean' }
  | { type: 'object'; fields: FieldDefinition[] }
  | { type: 'array'; items: ValueSchema }
  | { type: 'json' }
  | { type: 'relation'; targetCollectionId: string; multiple: boolean };
```

- Dùng `object` cho nhóm trường có cấu trúc, `array` cho danh sách phần tử cùng schema, `json` cho dữ liệu JSON tự do và `relation` cho tham chiếu đến Entry độc lập.
- Chẳng hạn `skills` là mảng object có hai trường `name` và `level`. Form sinh từ schema và backend cùng xử lý cấu trúc lồng nhau. Khi phần tử thứ hai vượt mức cho phép, lỗi trỏ đến `skills[1].level`.
- Schema do người dùng tạo khi ứng dụng đang chạy. Backend kiểm tra khóa trùng, kiểu, ràng buộc từng trường, quyền truy cập bản ghi liên quan, độ sâu và kích thước. TypeScript chỉ hỗ trợ kiểm tra lúc phát triển.

### Từ dữ liệu tới giao diện

| Khái niệm | Quyết định | Ví dụ |
| --- | --- | --- |
| Import | Sao chép dữ liệu vào Collection | Nhập một lần 20 dòng Excel thành 20 Entry. |
| Data Source | Project được lấy dữ liệu từ đâu và trong phạm vi nào? | Kết nối Collection Works có sẵn, không nhân bản Entry. |
| Query | Lấy những bản ghi nào trong phạm vi được cấp? | Lọc `featured = true`, sắp mới nhất trước, lấy 6 mục. |
| Binding | Thuộc tính nào nhận giá trị nào? | `Heading.text` lấy từ `item.title`, `Image.src` lấy từ `item.thumbnail`. |
| Workflow | Khi có sự kiện thì ứng dụng làm gì? | Khi bấm nút, cập nhật biến, xét điều kiện và chuyển trang. |

**Ví dụ một tác giả có hai website**

1. Tạo Collection Works gồm `title`, `slug`, `thumbnail`, `featured` và `internalNote`. Thêm bốn Entry đã xuất bản, hai mục nổi bật và một Entry nháp bổ sung.
2. Project Portfolio kết nối Works và dùng Query lọc hai mục nổi bật. Project CV kết nối cùng Collection để hiển thị cả bốn mục đã xuất bản theo thời gian. Cả hai chỉ được đọc các trường công khai.
3. Trong Portfolio, gắn Query vào danh sách lặp. Mỗi thẻ lấy tên và ảnh từ Entry hiện tại. Trang động `/works/:slug` dùng cùng phạm vi cấp quyền để tra một Entry và dựng trang từ một mẫu.
4. Nếu chỉ dùng `featured` để lọc danh sách, khách vẫn có thể mở trực tiếp bài đã xuất bản khác được phép đọc. Nếu yêu cầu ẩn hẳn các bài đó, đặt giới hạn ở chính sách truy cập của nguồn và áp dụng cho cả trang chi tiết, sitemap, Explore và metadata.
5. Gỡ kết nối khỏi Portfolio. CV vẫn dùng được bốn Entry. Không Project nào nhận được `internalNote` hoặc bản nháp qua đường đọc công khai.

Quyền quản trị nội dung, quyền của Project và quyền người xem là các quyết định riêng. Backend kiểm tra chúng trước khi trả dữ liệu hoặc thực hiện thao tác ghi. Việc tạo kết nối không tự công khai cả Collection. Nguồn đầu tiên là Collection nội bộ. REST API và các nguồn ngoài là hướng mở rộng.

### Hai cách bắt đầu trong editor

- **Tạo dữ liệu trước.** Chọn Collection có sẵn, tạo danh sách và nối các trường vào block. Giao diện cơ bản có thể tạo sẵn kết nối và Query sau khi người dùng chọn phạm vi.
- **Thiết kế trước.** Chọn một thẻ tĩnh, xem trước các trường được suy ra rồi xác nhận tạo Collection. Nội dung gốc trở thành Entry đầu tiên. Editor biến thẻ thành mẫu lặp và cho xem thử với từng Entry.

Editor quản lý lựa chọn, kéo thả và undo/redo. Runtime dựng trang, giải quyết Binding và chạy Workflow. [M5](M5_PAGE_DRAFTS.md) giữ riêng nháp và bản công khai của từng trang. Trình gỡ lỗi dự kiến hiển thị nguồn giá trị của block và biến trước, sau từng bước thực thi.
