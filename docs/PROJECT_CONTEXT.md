# Bối cảnh dự án

Headless CMS cho phép tác giả thiết kế portfolio, quản lý các trang, định nghĩa loại bài viết và xuất bản nội dung. Client quản trị và trình hiển thị công khai cùng tiêu thụ dữ liệu của API NestJS. Layout JSON còn được dùng làm đầu vào và đầu ra của AI.

Để tiếp tục một đợt refactor, bắt đầu tại [tiến độ](PROGRESS.md). Với quy tắc phân quyền và cấu trúc module, xem [kiến trúc](ARCHITECTURE.md).

Xem [ERD MongoDB hiện tại](ARCHITECTURE.md#erd-hien-tai) và [hướng dẫn M2](M2_SCHEMA_FORMS.md) về schema, form và liên kết Entry.

## Bản đồ mã nguồn

| Việc cần làm | Điểm bắt đầu | Nơi cần đối chiếu |
| --- | --- | --- |
| Thay đổi HTTP, JWT, lỗi | [main.ts](../src/main.ts), [common](../src/common), [auth](../src/auth) | [API client](../client/src/services/api.ts), [accounts](../src/accounts) |
| Sửa quyền nguồn của Project | [projects](../src/projects), [đặc tả M3](M3_PROJECT_SOURCES.md) | [dashboard](../client/src/features/collections/ProjectSourcesPage.tsx), [nguồn công khai](../src/content/published-entries.ts) |
| Sửa portfolio hoặc trang | [portfolios](../src/portfolios), [pages](../src/pages), [M5](M5_PAGE_DRAFTS.md) | [portfolio.service.ts](../client/src/features/portfolios/portfolio.service.ts), [page.service.ts](../client/src/features/pages/page.service.ts) |
| Kiểu theo chiều rộng | [Quy tắc M6.2](../packages/layout-core/responsive.ts) | [Hướng dẫn](M6_2_RESPONSIVE.md), [bộ dựng trang](../client/src/core/renderer/responsive.tsx) |
| Chỉnh sửa bố cục và phím tắt | [M6.1](M6_1_EDITOR.md) | [Page Editor](../client/src/pages/editor), [thao tác trên cây](../client/src/features/editor/treeActions.ts) |
| Cấu hình danh sách và trang chi tiết động | [dynamic](../src/dynamic), [projects](../src/projects), [M6](M6_DYNAMIC_CONTENT.md) | [Dữ liệu động](../client/src/features/dynamic) |
| Sửa Collection và Entry | [content](../src/content), [bảng ánh xạ M1](M1_COLLECTIONS.md) | [client](../client/src/features/collections), [kiểm tra HTTP](../test/m0/legacy.e2e-spec.ts) |
| Sửa nội dung động | [ContentModule](../src/content), [BlogReads](../src/content/blog-reads.ts) | [Collections](../client/src/features/collections), [BlogEntryPage](../client/src/features/collections/BlogEntryPage.tsx) |
| Kiểm tra trang công khai hoặc SEO | [public.controller.ts](../src/public/public.controller.ts), [public.service.ts](../src/public/public.service.ts) | [Trang public](../client/src/pages/public), [renderer](../client/src/core/renderer) |
| Thay đổi layout hoặc AI | [danh mục chung](../packages/layout-core/catalog.ts), [components](../src/components), [ai](../src/ai) | [M4](M4_BLOCKS_EDITOR.md), [registry](../client/src/core/registry), [kiểu layout](../client/src/core/types/layout.types.ts) |
| Làm việc với media | [upload](../src/upload) | Các lệnh upload trong [client](../client/src/features/media) và nơi dùng URL, publicId |

## Mô hình dữ liệu hiện tại sau Phase 12

Đích sản phẩm là Headless CMS độc lập kết hợp Web Builder. Xem [bảng chuyển đổi tên và ví dụ hai website dùng chung Collection](ARCHITECTURE.md#mo-hinh-dich) cùng [lộ trình M0–M9](REFACTOR_PLAN.md) trước khi thiết kế thêm module. Các tên bên dưới vẫn là tên thật trong code.

- Account là danh tính đăng nhập. JWT `sub` mang ID tài khoản. UserProfile nối qua `accountId` và cung cấp `username` cho URL public.
- Portfolio thuộc một `owner`. Cặp `owner + slug` là duy nhất. Portfolio lưu cấu hình giao diện, SEO, danh mục và mảng ID `pages`.
- Page có `portfolio`, `slug`, `order`, `isPublished` và `layout.sections`. Cặp `portfolio + slug` là duy nhất. Client cần giữ nguyên cấu trúc các section lồng nhau.
- Dashboard dùng Collection và Entry. Từ [M7.1](M7_1_CONTENT_MIGRATION.md), Blog và custom cùng lưu tại `collection_definitions` và `entries`. Cấu hình nguồn của Project giới hạn nội dung được xuất bản trên từng website. Xem [M1](M1_COLLECTIONS.md) và [M3](M3_PROJECT_SOURCES.md).

## Tiếp tục trên máy mới hoặc Cloud

1. Chọn repository hoặc fork chứa nhánh đang làm. Với fork chỉ có `main`, đối chiếu lịch sử và lấy đúng nhánh refactor trước khi sửa. Xem [PROGRESS.md](PROGRESS.md) để biết các commit của từng giai đoạn.
2. Kiểm tra `git status -sb`, `git log -5 --oneline` và các đường dẫn trong tài liệu. Một phiên Cloud mới có thể mở ở nhánh mặc định.
3. Chạy `npm ci` một lần ở gốc. npm Workspaces liên kết [backend gốc](../package.json), [client](../client/package.json) và [layout-core](../packages/layout-core/package.json) bằng một [lockfile](../package-lock.json). Chạy `npm run start:dev` và `npm run dev:client` ở hai terminal tại gốc. Khi thêm dependency của giao diện, dùng `npm install <tên> -w client`.
4. Đối chiếu [.env.example](../.env.example) với [danh sách biến bắt buộc](../src/config/environment.ts). Dùng hai khóa JWT riêng, khai báo rõ cả hai thời hạn. Các giá trị 15m và 7d trong file mẫu chỉ áp dụng khi được điền vào môi trường. Cấu hình GEMINI_API_KEY và một GEMINI_MODEL cho cả bốn vai trò. Không có model dự phòng.
5. SMTP dùng các biến SMTP_HOST, SMTP_PORT, SMTP_FROM, SMTP_USERNAME, SMTP_PASSWORD, SMTP_AUTH và SMTP_STARTTLS. Cần xác thực. Với cổng 587 dùng STARTTLS, với 465 dùng TLS trực tiếp. Khi khởi động, MailService xác minh kết nối. Cloudinary dùng tên cloud, key và secret. Không ghi giá trị nhạy cảm vào log.
6. Vite chạy ở [localhost cổng 5173](http://localhost:5173). FRONTEND_URL là địa chỉ website dùng cho SEO. VITE_API_URL gồm tiền tố /api/v1, cấu hình trong client/.env.development cho local và cấp riêng khi build production hoặc chạy các handler client/api. Xem [biến client](../client/.env.example). Các origin CORS nằm trong [configureHttp](../src/common/configure-http.ts).

Frontend dùng [Radix UI và Tailwind](../client/src/components/ui). Import từ các mục công khai của package như `@cms/layout-core/compiler`. Vite dùng nhánh `browser` của exports để đọc trực tiếp TypeScript. Node dùng JS trong `packages/layout-core/dist`. Chạy `npm run build` để TypeScript build package trước backend bằng project references. Lệnh `start:dev` dùng `tsc-watch` để cập nhật cả hai và khởi động NestJS sau khi biên dịch thành công. Điểm chạy production là `dist/src/main`. Nếu chạy file Node riêng như các ca trong `client/test`, cần `npm run build:core` trước. Xem [kiểm tra editor và CSS](M6_2_1_EDITOR_UI.md).

## MongoDB local trên Docker

- Dùng [Compose](../docker-compose.yml) tại thư mục gốc. Chạy `docker compose --profile local up -d --wait mongo`, kiểm tra bằng `docker compose --profile local ps mongo` và dừng riêng DB bằng `docker compose --profile local stop mongo`.
- MongoDB 8.0 lắng nghe tại 127.0.0.1 cổng 27018. Replica set một node `cmsLocal` phục vụ transaction khi phát triển, không cung cấp dự phòng. Volume mongo-rs-data lưu dữ liệu qua các lần tạo lại container. MONGO_INITDB_ROOT_USERNAME và MONGO_INITDB_ROOT_PASSWORD chỉ khởi tạo khi volume rỗng. Không đưa tài khoản root local lên production.
- Backend chạy trên máy chủ dùng MONGODB_URI trỏ tới `127.0.0.1:27018`, tài khoản ứng dụng chỉ được đọc và ghi DB đích. Kiểm thử tích hợp dùng riêng biến `MONGO_INITDB_ROOT_USERNAME` và `MONGO_INITDB_ROOT_PASSWORD` của Docker để tạo rồi dọn DB tạm. Không đưa thông tin kết nối vào Git. API bên trong Docker cần URI nhìn thấy từ mạng container. Đặt biến của API production trong .env.production khi dùng Compose cho cả hệ thống.
- Nếu thiếu biến, báo đúng tên biến cần cấp. Không tự chuyển DB, ghép khóa từ môi trường khác hoặc thay bằng dịch vụ giả.

## Phát hành

Đã vô hiệu hóa [workflow Cloud Run](../.github/workflows/cicd.yml.disabled) và tắt triển khai Git trong [cấu hình Vercel](../client/vercel.json) trên nhánh refactor. Không chạy deploy hoặc đồng bộ secret. Các nhánh khác vẫn sử dụng cấu hình ở chính nhánh đó.
