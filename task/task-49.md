# Task 49 · Tìm kiếm, lọc và phân trang cho khách

## Mục tiêu

Cho phép chủ Project chọn trường và điều khiển trên từng danh sách công khai. Giữ phạm vi đã cấp khi tìm kiếm, lọc và chuyển trang. Xem [hướng dẫn M6.5](../docs/M6_5_VISITOR_LISTS.md).

## Thay đổi

- Thêm cấu hình và kiểm tra cho danh sách tương tác. Editor có thiết lập VI/EN, chế độ phân trang, tải thêm, bộ lọc chọn một hoặc nhiều, tìm kiếm, sắp xếp, đặt lại và trạng thái rỗng. Bảng chèn cho phép đặt điều khiển ở vị trí riêng.
- agy viết ListPager song song. Đã rà lại, điều chỉnh theo chiều rộng vùng chứa và tích hợp với Preview và website. Tham khảo Webflow và Framer theo tài liệu M6.5.
- Dùng chung truy vấn MongoDB cho Blog và Collection tùy chỉnh. Chỉ lấy các bản ghi trên trang yêu cầu, đếm kết quả theo điều kiện và kiểm tra slug trùng trên toàn phạm vi đã cấp.
- Cài Impeccable và UI UX Pro Max vào thư mục skill cá nhân. Dùng cùng các skill antislop sẵn có để rà giao diện. Không thêm dependency dự án.

## Kết quả thực tế

- Backend build thành công. Frontend build development thành công. Vite cảnh báo JS chính 3.652 kB, gzip 1.101 kB. ESLint trên các file frontend thay đổi còn bốn cảnh báo React ở AddSectionPanel và LayersPanel, đều nằm trên những dòng đã có trước.
- 99 kiểm thử backend, 20 kiểm thử client và 53 kiểm thử HTTP trên MongoDB Docker đều qua. Gồm cả các ca sai kiểu, phạm vi nguồn, thu hồi quyền, slug trùng và sao chép điều khiển.
- Chrome chạy ẩn trên dữ liệu riêng của phiên `test:manual`. Đã thử hai danh sách, ô tìm kiếm tách riêng, lọc checkbox kết hợp dropdown, xóa lọc, rỗng, đổi thứ tự, chuyển trang, tải thêm và độ rộng 375 px. Đổi phân trang sang tải thêm trong editor và dùng thử trong Preview. Kiểm tra API thiết kế và public với Header, theme, lưu nháp, xuất bản, xung đột 409. Đã dừng phiên và xóa database tạm.
- [Đo truy vấn](../test/m0/list-performance.cjs) trên 10.000 Entry sinh riêng trong MongoDB Docker. Tìm theo tên và chọn hai giá trị cho 2.000 kết quả, lấy 20 mục ở trang 25. Sau một lượt làm nóng, 10 lần đo có trung vị 191,9 ms, thấp nhất 120,3 ms, cao nhất 293,8 ms. Mức tăng heap Node đo trước và sau mỗi truy vấn có trung vị 284,8 KiB. Đây là phép đo cục bộ ở lớp truy vấn, chưa đo bộ nhớ đỉnh, RAM của MongoDB, độ trễ toàn trang hay tải đồng thời.

## Giới hạn và bước tiếp

M6.5 ở local. Tối đa 100 lựa chọn mỗi bộ lọc. Thao tác vẫn yêu cầu API đọc cả Page. Chưa kiểm tra production, các trình duyệt khác hoặc toàn bộ checklist M6.4. Tiếp theo theo roadmap là M6.6 về Template.
