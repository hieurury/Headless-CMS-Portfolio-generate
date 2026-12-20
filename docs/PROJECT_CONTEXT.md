# Bối cảnh dự án

Headless CMS cho phép tác giả thiết kế portfolio, quản lý các trang, định nghĩa loại bài viết và xuất bản nội dung. Client quản trị và trình hiển thị công khai cùng tiêu thụ dữ liệu của API NestJS. Layout JSON còn được dùng làm đầu vào và đầu ra của AI.

Để tiếp tục một đợt refactor, bắt đầu tại [tiến độ](PROGRESS.md). Với quy tắc phân quyền và cấu trúc module, xem [kiến trúc](ARCHITECTURE.md).

## Bản đồ mã nguồn

| Việc cần làm | Điểm bắt đầu | Nơi cần đối chiếu |
| --- | --- | --- |
| Thay đổi HTTP, JWT, lỗi | [main.ts](../src/main.ts), [common](../src/common), [auth](../src/auth) | [API client](../client/src/services/api.ts), [accounts](../src/accounts) |
| Sửa portfolio hoặc trang | [portfolios](../src/portfolios), [pages](../src/pages) | [portfolio.service.ts](../client/src/services/portfolio.service.ts), [page.service.ts](../client/src/services/page.service.ts) |
| Sửa nội dung động | [posttype](../src/posttype), [posts](../src/posts) | [postStore.ts](../client/src/store/postStore.ts), [post.service.ts](../client/src/services/post.service.ts) |
| Kiểm tra trang công khai hoặc SEO | [public.controller.ts](../src/public/public.controller.ts), [public.service.ts](../src/public/public.service.ts) | [Trang public](../client/src/pages/public), [renderer](../client/src/core/renderer) |
| Thay đổi layout hoặc AI | [components](../src/components), [ai](../src/ai) | [registry](../client/src/core/registry), [kiểu layout](../client/src/core/types/layout.types.ts) |
| Làm việc với media | [upload](../src/upload) | Các lệnh upload trong [client](../client/src/services) và nơi dùng URL, publicId |

## Mô hình dữ liệu

- Account là danh tính đăng nhập. JWT `sub` mang ID tài khoản. UserProfile nối qua `accountId` và cung cấp `username` cho URL public.
- Portfolio thuộc một `owner`. Cặp `owner + slug` là duy nhất. Portfolio lưu cấu hình giao diện, SEO, danh mục và mảng ID `pages`.
- Page có `portfolio`, `slug`, `order`, `isPublished` và `layout.sections`. Cặp `portfolio + slug` là duy nhất. Client cần giữ nguyên cấu trúc các section lồng nhau.
- PostType lưu `customFieldsSchema`. Post tham chiếu `postTypeId`, lưu `customFieldsData`, `authorId`, trạng thái xuất bản và lượt xem. Luồng public hiện truy vấn bài theo tác giả. Đọc [TD-02 và TD-03](TECHNICAL_DEBT.md) trước khi suy diễn quan hệ giữa Post và Portfolio.

## Tiếp tục trên máy mới hoặc Cloud

1. Chọn repository hoặc fork chứa nhánh đang làm. Với fork chỉ có `main`, đối chiếu lịch sử và lấy đúng nhánh refactor trước khi sửa. Xem [PROGRESS.md](PROGRESS.md) để biết các commit của từng giai đoạn.
2. Kiểm tra `git status -sb`, `git log -5 --oneline` và các đường dẫn trong tài liệu. Một phiên Cloud mới có thể mở ở nhánh mặc định.
3. Nếu cần cài dependency, chạy `npm ci` ở gốc cho backend và `npm --prefix client ci` cho frontend. Hai thư mục dùng lockfile riêng. Xem [package backend](../package.json) và [package client](../client/package.json) để chọn lệnh cho task.
4. Khi cần chạy ứng dụng, cấu hình MongoDB và JWT theo [configuration.ts](../src/config/configuration.ts). API có tiền tố `/api/v1`. Client dùng `VITE_API_URL` trỏ đến URL gồm tiền tố đó. Chỉ cấp cấu hình Mail, Cloudinary hoặc AI khi cần luồng tương ứng. Dùng nơi lưu secret của môi trường, không sao chép thông tin production vào tài liệu.
5. Đọc và refactor code không cần gọi AI. Việc xác minh AI thực tế cần cấu hình riêng và phải ghi rõ kết quả.

## Phát hành

[Workflow CI/CD](../.github/workflows/cicd.yml) theo dõi push lên `main` và có bước triển khai Cloud Run. Phân biệt push nhánh làm việc, merge và deploy khi bàn giao.
