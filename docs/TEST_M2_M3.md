# Tự kiểm tra Collections, Blog và quyền Project

## Mở một phiên riêng

Tại thư mục gốc đã cài dependency của server và client, bật Docker và chạy trong PowerShell. Nếu MongoDB đã chạy thì chỉ cần lệnh thứ hai.

```powershell
docker compose --profile local up -d --wait mongo
npm.cmd run test:manual
```

1. Đợi terminal in `TEST_PASSWORD`. Mở [Đăng nhập](http://127.0.0.1:5187/login) trong cửa sổ riêng tư mới. Dùng `an@example.test` và mật khẩu vừa in. Tài khoản thứ hai là `binh@example.test`, dùng chung mật khẩu cho phiên này.
2. Làm theo thứ tự dưới đây để số bài khớp với kết quả dự kiến. Mở các liên kết API trong tab khác và tải lại sau mỗi lần lưu. Các liên kết chỉ hoạt động khi lệnh đang chạy.
3. Khi xong, nhập **q** rồi **Enter** ở terminal. Đợi dòng **Đã xóa cms_manual_…** rồi đóng cửa sổ riêng tư. Muốn làm lại từ đầu, chạy lại lệnh thứ hai. Nếu ép tắt tiến trình, database tạm có thể còn trên Docker.

[Script](../test/m0/manual-cms.cjs) dùng NestJS, đăng nhập thật, Vite và MongoDB tại `127.0.0.1:27018`. Mỗi phiên có database mới, dữ liệu kiểm tra, khóa JWT riêng và API đi qua cổng 5187. Script không ghi vào `.env`. Dịch vụ ngoài vẫn dùng cấu hình thật. Các bước dưới đây không yêu cầu gửi email, tải ảnh hay gọi AI.

## 1. Kiểm tra dữ liệu ban đầu

- [ ] Dashboard của An có **PORTFOLIO** và **CV**. Vào [Nguồn dữ liệu Project](http://127.0.0.1:5187/an-demo/dashboard/collections/projects). Cả hai hiện **Cần duyệt quyền cũ**.
- [ ] Mở [API Portfolio](http://127.0.0.1:5187/api/v1/public/user/an-demo/portfolio) và [API CV](http://127.0.0.1:5187/api/v1/public/user/an-demo/cv). Mỗi mảng `posts` có Work 1 đến Work 4. Work 5 là bản nháp. Work 6 thuộc Bình.
- [ ] Mở [API quản lý Project](http://127.0.0.1:5187/api/v1/projects) bằng thanh địa chỉ. Yêu cầu thiếu JWT trả 401. Dashboard tự gửi JWT khi gọi API.

## 2. Tạo Collection và nhập dữ liệu M2

- [ ] Vào [Collections](http://127.0.0.1:5187/an-demo/dashboard/collections) → **Tạo Collection**. Đặt tên `Notes`, nhãn `Title`, khóa `title`, kiểu Văn bản, chọn Bắt buộc. Tạo xong, chọn **Thêm bản ghi**, nhập `Manual`, lưu. Danh sách có một dòng `Manual` trạng thái draft.
- [ ] Mở **Profiles → Web published**. Xác nhận React có `level = 0` và `active = Sai`. Thay level bằng 6 rồi lưu. Form báo lỗi tại `profile.skills[0].level`. Sửa lại thành 0.
- [ ] Bấm **Thêm phần tử**, nhập tên, cấp độ 6 và chọn Đúng. Lần này lỗi ở `profile.skills[1].level`. Sửa thành 5 rồi lưu. Mở lại, kiểm tra hai dòng, xóa phần tử thứ hai và lưu. Giữ nguyên `internalNote` để thử quyền ở bước 5.
- [ ] Trên **Web draft**, tắt **Dùng trường** của internalNote rồi lưu và mở lại. Trường vẫn tắt. Giữ bản ghi ở trạng thái nháp.
- [ ] Tạo thêm Collection có trường JSON và Liên kết tới Profiles. Thử JSON sai cú pháp rồi sửa thành `{"tags":[0,false]}`. Chọn một hồ sơ, lưu, mở lại và đối chiếu. Thử thêm một trường liên kết **Chọn nhiều** khi tạo Collection để kiểm tra lưu nhiều ID.
- [ ] Tự tạo nhóm và mảng lồng nhau theo [bảng Employees](M2_SCHEMA_FORMS.md). Thử đặt hai khóa trùng trong cùng nhóm. Chỉ lưu được sau khi sửa khóa.

## 3. Blog độc lập và quyền trường

- [ ] Vào [Quản lý Blog](http://127.0.0.1:5187/an-demo/dashboard/collections/blog) → **Works**. Có 5 bài của An. Chọn **Viết bài**, nhập tiêu đề, giữ Draft và bấm Save. Mở lại, sửa tiêu đề, lưu. Màn hình quay về Works. Hai API website vẫn có 4 bài mỗi bên.
- [ ] Mở **Trường công khai · Works**, chọn **Mức** và **Bật**, bỏ **Ghi chú**, bấm **Lưu quyền hiển thị**. Trên [chi tiết Work 1](http://127.0.0.1:5187/api/v1/public/user/an-demo/portfolio/post/work-1), `post.customFieldsData` có `level: 0` và `active: false`, không có `internalNote`.
- [ ] Quay về Blog → **Tạo loại bài**. Nhập tên và mô tả, thêm trường văn bản. Tạo một bài nháp ở loại mới. Mở lại Works để kiểm tra danh sách hai loại tách riêng.

## 4. Cùng một Blog, hai website khác quyền

**Lần lưu đầu thay toàn bộ quyền cũ của website.** Chỉ thực hiện trên phiên thử ở cổng 5187. Trên từng site vào **Nguồn dữ liệu Project**, chọn **Works · blog** → **Thêm nguồn**. Nguồn mới mặc định Riêng tư. Chọn **Công khai trên Project**, cấu hình theo bảng, tích **Xác nhận thay quyền cũ** rồi **Lưu quyền Project**.

| Website | Phạm vi | Trường tùy chỉnh | Kết quả |
| --- | --- | --- | --- |
| PORTFOLIO | Bài nổi bật đã xuất bản | Mức | Work 1 và 2, chỉ có level |
| CV | Tất cả bản đã và sẽ xuất bản | Bật | Work 1 đến 4, chỉ có active |

- [ ] Đối chiếu lại hai API ở bước 1. [Work 3 trên Portfolio](http://127.0.0.1:5187/api/v1/public/user/an-demo/portfolio/post/work-3) trả 404. [Work 3 trên CV](http://127.0.0.1:5187/api/v1/public/user/an-demo/cv/post/work-3) trả 200.
- [ ] Mở [Explore](http://127.0.0.1:5187/api/v1/public) và tìm `postCount` theo slug. Portfolio có 2, CV có 4. Trong [sitemap.xml](http://127.0.0.1:5187/api/v1/public/sitemap.xml), tìm `/cv/post/work-3` phải có, `/portfolio/post/work-3` và `/post/work-5` phải vắng mặt.
- [ ] So sánh [metadata Portfolio](http://127.0.0.1:5187/api/v1/public/meta?path=/an-demo/portfolio/post/work-3) với [metadata CV](http://127.0.0.1:5187/api/v1/public/meta?path=/an-demo/cv/post/work-3). Kết quả lần lượt là 404 và 200. Đọc metadata không tăng lượt xem.
- [ ] Mở Project CV ở hai tab cùng lúc. Tab đầu chuyển sang **Chọn từng bản ghi**, chỉ chọn Work 1 và Work 5 rồi lưu. Chỉ Work 1 xuất hiện. Thử lưu cấu hình cũ ở tab sau. API trả 409, tải lại tab để lấy quyền mới.
- [ ] Trong Works bỏ quyền **Bật** rồi lưu. Chi tiết Work 1 trên CV ẩn active ngay cả khi CV từng được cấp trường này. Mức trên Portfolio vẫn hiện.

## 5. Lọc bản ghi và thu hồi quyền

- [ ] Trên **PORTFOLIO**, giữ nguồn Works. Thêm **Profiles · custom**, chọn Công khai trên Project → **Lọc theo giá trị trường**. Chọn `team`, nhập `Web` ở ô **Bằng**, cấp đúng ba trường `team`, `level`, `active`. Lưu rồi mở **API các nguồn đang công khai → Profiles**. Giữ tab API này để thử thu hồi.
- [ ] Kết quả có đúng một bản ghi. Phần `data` bên dưới giữ được 0 và false. Tìm `internalNote`, `PRIVATE-` và `React` đều không thấy. M3 cung cấp JSON cho custom. Việc hiển thị lên block thuộc M6.

```json
{"team":"Web","profile":{"skills":[{"level":0,"active":false}]}}
```

- [ ] Trong Profiles, mở Web draft có kỹ năng CSS. Chuyển sang Đã xuất bản rồi Lưu trữ. Tải lại API sau mỗi lần lưu. Số dòng lần lượt là 2 rồi 1.
- [ ] Đổi nguồn Profiles thành Riêng tư và lưu. Tải lại tab API cũ, nhận 404. Gỡ nguồn rồi lưu, URL cũ vẫn trả 404. Mở Collections để kiểm tra đủ 3 bản ghi.
- [ ] Gỡ nốt Works khỏi PORTFOLIO và lưu. Mảng `posts` rỗng. CV vẫn có Work 1. Bài gốc vẫn còn trong Quản lý Blog.

## 6. Website mới, Page và tài khoản khác

- [ ] Từ Dashboard tạo Portfolio mới, chọn 1–3 danh mục. Vào **Quản lý → Nguồn dữ liệu**. Website mới có 0 nguồn, không cần duyệt quyền cũ. Tạo trang `/news`, sửa tiêu đề, tải lại và kiểm tra trang chỉ thuộc website vừa tạo.
- [ ] Xóa trang thử và website vừa tạo. Kiểm tra lại Works, Profiles và CV còn nguyên. Không xóa hai website ban đầu nếu muốn tiếp tục đối chiếu.
- [ ] Đăng xuất và đăng nhập bằng `binh@example.test`. Bình có loại Blog với Work 6, không có Profiles hay hai Project của An. Kiểm tra bằng cùng URL API công khai của CV, khách vẫn được xem Work 1. Các thao tác đọc hoặc ghi dữ liệu riêng của An bằng JWT Bình được kiểm tra trong bộ HTTP.

## Chạy lại các ca tự động

Từ thư mục gốc, dùng Node hỗ trợ chạy TypeScript trực tiếp cho nhóm client. Bộ HTTP tự tạo và dọn database riêng.

```powershell
npm.cmd run test:m0
node --test client/test/collection-forms.test.mjs client/test/project-sources.test.mjs
npm.cmd test -- --runInBand
```

Xem [hợp đồng cũ và phân quyền](../test/m0/legacy.e2e-spec.ts), [schema và quan hệ](../test/m0/collections-m2.ts), [Project, Page và nguồn](../test/m0/project-sources.ts). Các ca tự động bao gồm cả các thao tác API chưa có nút trên dashboard. Nhóm hàm AI không gọi Gemini.

Nếu gặp lỗi, ghi số bước, tài khoản, website, thao tác, kết quả thực tế và mã HTTP. Che mật khẩu, token và thông tin cấu hình trước khi gửi ảnh.
