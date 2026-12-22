# Task 33 · M6.2.1 · UI editor

## Mục tiêu

Thay menu chọn và thanh cuộn mặc định trong editor, thống nhất điều khiển với Radix UI và Tailwind.

## Thay đổi

- Thêm dependency `radix-ui` vào client và cập nhật lockfile. [Bộ UI](../client/src/components/ui) gồm điều khiển nhập liệu, lựa chọn, màu, thanh trượt, menu, tooltip, dialog, tab và vùng cuộn.
- Áp dụng cho toolbar, canvas, Chèn, Layers, Thuộc tính, SEO, cài đặt, nhập nhanh và dữ liệu động. Ẩn thanh cuộn canvas, giữ cuộn và kéo. Shift+1 vừa trang, Shift+2 vừa vùng chọn. Thêm quy ước vào [AGENTS.md](../AGENTS.md).
- Màu nền, chiều cao điều khiển và trạng thái focus dùng chung để thao tác được trên sidebar hẹp ở cả hai theme. Popup tách khỏi vùng bị cắt. Chỉ menu nổi có bóng, hiệu ứng tôn trọng giảm chuyển động.

## Xác minh và bước tiếp

Frontend qua `tsc --noEmit`. Rà source không còn select HTML trực tiếp tại Page Editor và dữ liệu động, đã xem diff. Chưa build, chạy test hay mở trình duyệt theo yêu cầu. Phạm vi là editor, không đổi các trang dashboard khác hoặc áp dụng giao diện editor lên Portfolio. Danh sách icon hiển thị tối đa 80 kết quả mỗi lần tìm. Kiểm tra tương tác, bàn phím, hai theme và thu phóng theo [hướng dẫn](../docs/M6_2_1_EDITOR_UI.md).
