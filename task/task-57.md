# Task 57 · Chuyển sang Collection và Entry

[Quy trình và hợp đồng API](../docs/M7_1_CONTENT_MIGRATION.md) · [ERD](../docs/ARCHITECTURE.md#erd-hien-tai) · [Mốc khôi phục M7](task-56.md)

## Thay đổi

- Gỡ hai module cũ, adapter và model tương ứng. ContentService và ContentRepository dùng hai kho thống nhất. BlogReads dùng chung model qua ContentModule, không đọc kho cũ. Sửa truy vấn trường đặc thù, quyền công khai, đếm lượt xem, hub, sitemap, Explore, metadata và trang chi tiết. Cập nhật frontend và bộ kiểm tra HTTP.
- Gỡ route quản lý cũ. Client ngoài repo phải đổi hợp đồng. Giữ URL website `/post/:slug`, alias Dashboard và thêm đường đọc cho Page động có slug `blog`. Cập nhật số và boolean trong form Blog, giữ riêng khóa chứa dấu chấm khi sửa.
- Agy hỗ trợ [ánh xạ BSON](../scripts/content-migration/map.cjs). CLI kiểm kê trước khi ghi và khôi phục archive sang DB riêng. Ghi theo lô có thể chạy lại, không sửa DB nguồn. Kiểm thử dùng quyền Docker cho DB tạm, ứng dụng dùng quyền giới hạn ở DB đích.

## Kết quả local

| Hạng mục | Trước | Sau |
| --- | --- | --- |
| Collection tùy chỉnh | 2 chưa có kind | 2 có kind custom |
| Entry tùy chỉnh | 2 | 2, giữ nguyên |
| Loại bài và bài Blog | 0 và 0 | 0 và 0 |
| Tài khoản, Project, Page | 1, 1, 1 | 1, 1, 1 |
| Tổng document | 53 ở 11 kho | 53 ở 9 kho |

- Đã sao lưu trước diễn tập và trước lần chuyển chính thức. Khôi phục đủ 53 document và index. Đã kiểm tra SHA-256 của archive, so sánh dữ liệu và index theo đúng ánh xạ. Chạy lại chuyển 0 bản ghi. Bản sao lưu đầy đủ, thông tin đích và nhật ký từng lô nằm ngoài Git tại thư mục Backups của HeadlessCMS trên máy này. DB nguồn vẫn nguyên trạng. Đã dọn các DB diễn tập, khôi phục tạm và kiểm thử.
- Đã chuyển riêng MONGODB_URI local sang DB mới sau khi đối chiếu. Đã thử quyền đọc nguồn bằng kết nối ứng dụng và nhận kết quả từ chối. Kiểm tra sau khi khởi động Nest phát hiện 45 mốc updatedAt của registry bị cập nhật khi upsert. Đã sửa để chỉ đặt timestamp khi thêm mới, khôi phục các mốc từ bản sao và khởi động lại. Đối chiếu sau cùng khớp đầy đủ, sitemap trả 200.

## Kiểm tra và giới hạn

- Build backend và client development đạt. Vite cảnh báo chunk chính khoảng 3,64 MB. Đạt 99 ca backend, 29 ca client, 69 ca HTTP qua MongoDB Docker, 1 ca migration trên MongoDB riêng. Dữ liệu M0 có 2 loại và 6 bài, kết hợp 1 Collection custom và 1 Entry chứa relation. Đã thử dừng và tiếp tục, chạy lại, khác chủ, mồ côi và xung đột.
- Chrome 375 px mở đúng URL cũ và chỉ gọi API chi tiết một lần. Dashboard 1366 px tạo, sửa, lưu quyền và hiển thị 0, false. Lưu lại số thập phân và boolean rồi mở lại đúng kiểu. Các kiểm tra ghi sử dụng DB tạm.
- Kho cá nhân không có bài cũ để kiểm tra thực tế. Chưa kiểm chứng các ứng dụng ngoài repo, chưa thực hiện quay lui sau khi có dữ liệu mới. Không merge, deploy hoặc bắt đầu M8. M7.1 hiện là thay đổi local.
