# Kế hoạch refactor Headless CMS

Mục tiêu là gom các quyết định về cùng một nghiệp vụ về module sở hữu nó. Chia từng phase thành các thay đổi có thể review riêng. Trạng thái thực tế và commit nằm trong [PROGRESS.md](PROGRESS.md). Các vấn đề kéo theo thay đổi hành vi nằm trong [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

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

Phần liên kết với Portfolios đã có từ Phase 2. Bắt đầu với truy vấn Page còn ở [PagesService](../src/pages/pages.service.ts) và [PublicService](../src/public/public.service.ts).

1. **Chốt hành vi.** Đối chiếu [PagesController](../src/pages/pages.controller.ts), [PageSchema](../src/pages/schemas/page.schema.ts), DTO và [client](../client/src/services/page.service.ts). Liệt kê thao tác đọc, ghi và trường trả về ở từng route.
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

1. Từ [post.service.ts](../client/src/services/post.service.ts), tách API PostType và upload. Chuyển các type dùng chung ra khỏi module gọi HTTP.
2. Chuyển tính thời gian đọc và trích xuất văn bản thành hàm thuần. Giữ cả hai dạng dữ liệu BlockNote và `sections`.
3. Tách state PostType khỏi [postStore.ts](../client/src/store/postStore.ts). Rà loading, error, reset và thứ tự fetch ở từng nơi dùng trước khi đổi selector.
4. Đối chiếu CreatePostPage, EditPostPage, PortfolioDetailPage, ProfilePage và PostPreviewPage. Tái sử dụng các phần form, custom field và xử lý ảnh thực sự giống nhau.

**Điều kiện hoàn thành** — Không còn import cũ bị bỏ sót. Route, payload, trải nghiệm nhập liệu, hiển thị và xử lý lỗi giữ nguyên.

## Phase 6 · AI

1. Lần theo `generateLayout` từ [AiService](../src/ai/ai.service.ts) đến [intent](../src/ai/intent), [agents](../src/ai/agents), blueprint, tool registry và lịch sử. Ghi lại từng nhánh và điều kiện dừng.
2. Tách phân loại yêu cầu, dựng context chỉnh sửa và bản đồ layout. Giữ thứ tự ưu tiên của routing, ID và thứ tự node.
3. Tách prompt builder theo nhiệm vụ. Bảo toàn từng phần prompt, thứ tự ghép, schema và cấu hình model.
4. Tách tính khác biệt layout, tên node và tóm tắt. Rà cách xử lý section lồng nhau và trường hợp không có thay đổi.
5. Chỉ tạo interface provider nếu có nhiều cách gọi thực sự cùng hợp đồng. Giữ AiService điều phối. Đối chiếu [spec hiện có](../src/ai/ai.modification.spec.ts) và lịch sử trước khi chuyển code.

**Điều kiện hoàn thành** — Mỗi nhánh vẫn dựng cùng request và xử lý cùng cấu trúc kết quả. Ghi riêng phần đã rà bằng code và phần đã gọi nhà cung cấp thực tế.

## Các phase mở rộng dự kiến

| Phase | Thứ tự thực hiện | Dấu hiệu hoàn thành |
| --- | --- | --- |
| 7 · Accounts và Auth | Tách Account và UserProfile, rồi rà đăng nhập, xác minh email, refresh, reset và logout | Giữ hợp đồng JWT, thời hạn, dữ liệu công khai và luồng xác thực |
| 8 · Components | Tách query, khởi tạo mặc định, định nghĩa và mapping. Đối chiếu registry với editor và AI | Layout cũ vẫn dùng được cùng định danh component |
| 9 · Media | Tách Cloudinary, truy vấn theo chủ sở hữu, thư mục, upload và xóa | URL, publicId, quyền và dữ liệu trả về giữ nguyên |
| 10 · Client | Áp dụng mô hình Phase 5 từng feature. Để editor, renderer và AI sau các màn hình quản trị | Không đổi route, layout JSON, i18n và giao diện |
| 11 · Common và config | Rà type và tiện ích dùng chung, cấu hình từng tích hợp, biến mẫu và xử lý lỗi | Tài liệu cấu hình khớp code, không chứa secret, không đổi lỗi HTTP |
| 12 · Rà soát | Phân loại [technical debt](TECHNICAL_DEBT.md), xác minh từng mục và lập thay đổi độc lập theo mức ảnh hưởng | Mỗi vấn đề có quyết định, bằng chứng và phạm vi thay đổi cụ thể |
