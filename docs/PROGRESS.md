# Tiến độ refactor

**Đã triển khai đến Phase 2 · Portfolios. Bước tiếp theo là Phase 3 · Pages.**

Nhánh bàn giao là `codex/refactor-posttype-post` trong `hieurury/Headless-CMS-Portfolio-generate`. Các mã dưới đây là mốc code. Khi tiếp tục trên fork hoặc sau khi squash, đối chiếu file và nội dung thay đổi nếu SHA khác.

## Các mốc đã thực hiện

| Phase | Commit | Phạm vi |
| --- | --- | --- |
| 1 | `78302ce` | Tách repository PostType và Post, quy tắc ghi bài, truy vấn public và chuẩn hóa controller. Xem [chi tiết](refactor-posttype-post.md). |
| 2a | `9bcb0af` | Tách [PortfoliosRepository](../src/portfolios/portfolios.repository.ts), thống nhất kiểm tra slug, giữ phân quyền riêng cho quản trị và Pages. Chuyển cập nhật tham chiếu Page về Portfolios. |
| 2b | `3ecc229` | Thêm [PublishedPortfolios](../src/portfolios/published-portfolios.ts), dùng chung tra cứu portfolio ở ba route public và giới hạn dữ liệu hồ sơ, sitemap theo nhu cầu đọc. |

## Quyết định Phase 2

- Giữ default danh mục ở `PortfoliosService.create`. Chưa cần tệp quy tắc ghi riêng chỉ cho một biểu thức.
- Đưa phần giao tiếp giữa Pages và Portfolios vào Phase 2 để bỏ quyền ghi trực tiếp PortfolioModel từ Pages. `PagesService` vẫn quản lý truy vấn Page.
- Giữ hai lệnh aggregate của Explore ở Public cho Phase 4. Các truy vấn portfolio công khai còn lại đã đi qua `PublishedPortfolios`.
- Giữ quyền truy cập, DB schema, route, cấu trúc client và thứ tự ghi hiện tại. Xem [bảng hành vi](ARCHITECTURE.md) trước khi thay đổi.

## Bàn giao Phase 3

1. Kiểm tra nhánh đã có `requireForPages`, `PublishedPortfolios` và hai mốc code Phase 2.
2. Đọc [kế hoạch Phase 3](REFACTOR_PLAN.md) cùng [PagesService](../src/pages/pages.service.ts) và [PublicService](../src/public/public.service.ts).
3. Tách PagesRepository, sau đó PublishedPages. Giữ nguyên giới hạn truy cập theo portfolio và dùng lại hai thao tác thêm, gỡ tham chiếu của Phase 2.
4. Đối chiếu navigation, trang gốc, layout, sitemap, thứ tự và lỗi. Xem [TD-13](TECHNICAL_DEBT.md) nếu cần thay đổi thứ tự ghi.

## Mức xác minh

Phase 1 và 2 mới được rà qua mã nguồn, đối chiếu diff, nơi gọi và đăng ký provider. Chưa chạy build, kiểm thử, MongoDB, ứng dụng hoặc dịch vụ AI trong hai đợt này. Chưa xác minh hành vi runtime. Không có migration hay thay đổi cấu hình môi trường trong các commit trên.
