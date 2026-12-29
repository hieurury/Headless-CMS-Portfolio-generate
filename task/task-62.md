# Task 62 · Chuẩn hóa UI M8.1

## Mục tiêu và phạm vi

Dùng chung điều hướng, bảng, nút, trạng thái và xác nhận trong các luồng Collections, nguồn dự án và hộp thư. Giữ hành vi của editor và block công khai. Xem [hướng dẫn M8.1](../docs/M8_1_DESIGN_SYSTEM.md).

## Thay đổi

- Tích hợp các component shadcn/ui với Radix UI, Tailwind và theme hiện có. Thêm layout dashboard và Sidebar lọc được theo tên và slug.
- Dùng chung Breadcrumb cho Collections, dự án, hộp thư, editor và website. DataTable phục vụ Collection, Entry, Blog và danh sách dự án. Hộp xác nhận toàn ứng dụng dùng ConfirmDialog.
- agy soạn mã trạng thái và hộp xác nhận song song. Codex rà soát, điều chỉnh, tích hợp và kiểm tra.
- Sửa lockfile chứa React 19.3.1 và React DOM 19.2.6 gây màn hình trắng. Ghim cả hai về 19.2.6, đồng bộ cách Vite phân giải thư viện. Thêm 5 ca kiểm thử kết xuất component thật.

## Kết quả

- Build backend, build client development, 100 ca Jest backend, 75 ca HTTP với MongoDB Docker và 37 ca client đạt. Kiểm tra tương thích lockfile bằng `npm ci --dry-run --ignore-scripts`.
- Chrome với Nest và MongoDB riêng. Đã đăng nhập, tìm qua menu mobile, tạo Collection có trường Number, lưu và sửa Entry từ 42 thành 43 rồi tải lại. Đã thử hủy xóa bài Blog và hủy gỡ nguồn. Lưu quyền dự án trả 200 và giữ đúng bản ghi cùng trường đã chọn.
- Đã kiểm tra giao diện VI tối, EN sáng, màn hình 375 và 390 px, Select bằng bàn phím, giữ hoặc bỏ thay đổi khi chuyển dự án, chọn lớp cha trong editor, breadcrumb trang công khai. Thử biểu mẫu trên trang đã xuất bản trong phiên riêng. Gửi trả 201, đọc và hủy xóa thành công, xóa trả 200. Đã dọn database của phiên.
- ESLint phạm vi thay đổi không có lỗi. Còn 5 cảnh báo Fast Refresh ở NavigationBlocks vì file xuất bản đồ đăng ký block. Vite cảnh báo bundle lớn.

## Giới hạn và tiếp theo

M8.1 đang ở workspace, chưa commit hoặc push. Chưa chuyển toàn bộ màn hình cũ sang biến thể Button mới. Chưa kiểm tra production, Safari hay Firefox. Không đổi API, không migration dữ liệu chính, không deploy. Mốc tiếp theo trên roadmap là M9.
