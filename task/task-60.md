# Task 60 · Điều hướng Collections và quyền dự án

Giữ ngữ cảnh khi chuyển giữa dữ liệu của tài khoản và quyền đọc theo website. Xem [bản thiết kế Figma](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw?node-id=2-147), [màn hình quyền](https://www.figma.com/design/LdqZsqBXBDGdalmNIlt7Iw?node-id=2-443) và [hướng dẫn thử](../docs/M3_PROJECT_SOURCES.md).

- Tham khảo thanh bên của [Figma](https://help.figma.com/hc/en-us/articles/14381406380183-Guide-to-the-file-browser), cách tổ chức [Collection của Webflow](https://help.webflow.com/hc/en-us/articles/33961244391059-Manage-CMS-Collections) và [chọn Collection của Framer](https://www.framer.com/help/articles/how-do-i-add-another-cms-collection-in-a-cms-detail-page/).
- Chọn thẳng dự án từ thanh bên, tìm theo tên, theo dõi đường dẫn hiện tại. Trang dự án dùng tab cho từng nguồn, có cảnh báo rời trang khi đang sửa quyền. URL giữ Collection hoặc nguồn được chọn. Giữ nguyên API, quyền, revision và xác nhận thay quyền cũ.
- Đã chuyển toàn bộ tính năng Collections khỏi collections.css. Dùng Tailwind, token theme và điều khiển UI chung cho Collection, Blog, schema, nhập Entry và phân quyền. Radix có thể tạo phần tử select ẩn để đồng bộ biểu mẫu. Menu người dùng mở là menu Radix.
- File Figma có 8 khung và 38 liên kết điều hướng trên desktop, dùng dữ liệu của phiên thử. Khung 390 px minh họa bố cục điện thoại. Prototype minh họa các nhánh chính, thao tác lưu thật thực hiện trong ứng dụng.
- Build client development đạt, Vite còn cảnh báo bundle lớn. ESLint trên src/features/collections sạch. 32 kiểm thử client đạt. Impeccable detect không báo vấn đề.
- Chrome với Nest và Docker MongoDB riêng đã thử kết nối hai nguồn, xác nhận thay quyền cũ, lưu và tải lại, chuyển tab, cảnh báo khi rời trang, hủy thay đổi, menu phạm vi và trạng thái. Đã tạo Collection có liên kết nhiều bản ghi, lưu Entry và mở lại để kiểm tra lựa chọn. Kiểm tra bố cục ở 390 và 1.280 px, chưa rà hết theme sáng và tiếng Anh. Đã dọn DB thử.
- Chưa commit. Có thể rà tiếp luồng chỉnh sửa Blog và kiểm tra thêm bằng tài khoản thực.
