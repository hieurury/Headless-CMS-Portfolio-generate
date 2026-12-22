# Task 35 · CSS Compiler khi xuất bản

## Mục tiêu và thay đổi

Dùng [compiler](../packages/layout-core/compiler.ts) để sinh CSS cho layout đã kiểm tra và lưu cùng lần ghi Page công khai. API trả `compiledCss` và `styleVersion`. Trang cũ dùng cùng compiler khi đọc, chỉ lưu CSS vào lần publish tiếp theo. Mỗi block nhân bản cho Entry mang `styleId` của mẫu. API từ chối trường nội bộ này khi ghi layout.

Public dùng media query. Preview dùng container query theo khung trang và đổi vw sang cqw trong các thuộc tính CSS do compiler quản lý. Bản kéo rời khỏi khung dùng chiều rộng khi kéo. Giữ cơ chế tương tác riêng của canvas. React chỉ theo dõi thay đổi breakpoint cho các thuộc tính riêng bên trong component cần cập nhật. Đã điều chỉnh các kỳ vọng kiểm thử API và binding cho trường mới.

## Xác minh, giới hạn và bước tiếp

Hai lệnh kiểm tra kiểu frontend và backend bằng `tsc --noEmit` đều đạt. Đã rà luồng tạo, lưu nháp, publish, truy vấn công khai, selector theo mẫu và diff. Chưa chạy build, bộ test, trình duyệt hay gọi MongoDB. Cần [đối chiếu thủ công](../docs/M6_2_1_EDITOR_UI.md) các breakpoint, trang cũ, dữ liệu động và tính độc lập giữa nháp với bản công khai. Khi thay quy tắc compiler trong bản kế tiếp, tăng STYLE_VERSION.
