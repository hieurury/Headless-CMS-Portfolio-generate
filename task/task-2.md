# Task 2 · Phase 3 · Pages

Chuyển truy vấn ghi và đọc quản trị vào PagesRepository. PagesService kiểm tra chủ sở hữu trước khi truy vấn. PublishedPages cung cấp số lượng, danh sách, điều hướng, layout và slug cho sitemap.

## Đối chiếu

POST và PATCH trả document, GET danh sách sắp theo order rồi createdAt, GET chi tiết giới hạn theo portfolio, DELETE trả `{ deleted: true }`. Giữ 404, 409, layout mặc định và một lần addPage/removePage. Khi trang biến mất hoặc ngừng công khai giữa hai truy vấn, đọc layout trả 404.

## Bàn giao

Xem kết quả kiểm tra tổng hợp trong task-11. Tiếp theo tách các phần còn lại của Public.
