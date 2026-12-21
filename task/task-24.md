# Task 24 · Hoàn thiện M3 và kiểm tra giao dịch MongoDB

Đã xử lý các điểm ở [task 23](task-23.md). ProjectsService điều phối và kiểm tra owner, bỏ đọc lặp có populate. Hai API công khai dùng chung quy tắc duyệt trường Blog. Chi tiết Entry có layout. Thiếu xác nhận legacy trả 409, sai kiểu vẫn trả 400. Phải chọn 1–3 danh mục. Sitemap bỏ lastmod thiếu căn cứ, kể cả URL tĩnh, theo [Google Search Central](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

- TD-04, TD-13 dùng [transaction Mongoose](https://mongoosejs.com/docs/transactions.html) và session rõ ràng. [MongoDB standalone](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/) không hỗ trợ transaction. Đã tạo replica set local riêng cho bản C tại cổng 27018 và đổi URI trong .env local. Giữ nguyên MongoDB 27017, không sao chép hay sửa dữ liệu cũ.
- TD-08 tách truy vấn metadata. TD-07 tăng view bằng $inc, không thay timestamp nội dung.
- Server và client build đạt. 39/39 HTTP trên MongoDB Docker, 45/45 hàm backend và 8/8 hàm client đạt. Đã kiểm tra rollback do ràng buộc thật của MongoDB, ghi đồng thời, phân quyền, ngày sitemap và lượt xem. Vite còn cảnh báo chunk lớn.
- Chưa kiểm kê dữ liệu cũ, chưa thử Gemini, email hay upload. Tiếp theo là M4. Không deploy.
