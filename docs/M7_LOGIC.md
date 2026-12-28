# M7 · Hành vi của trang

## Tự thử

1. Mở một Page trong editor. Chọn **Hành vi → Chèn quiz**. Thao tác này thêm nhóm khối vào cuối trang và đặt các luồng trong cùng một lần Undo. Nếu đang sửa biến hoặc luồng, chọn **Áp dụng** trước.
2. Chuyển sang **Xem trước**. Chọn 5 rồi 12 để thấy 2/2. Chọn **Làm lại**, thử 6 rồi 9 để thấy 0/2. Quay lại chế độ chỉnh sửa để đổi câu hỏi và nhãn nút. Điểm được tính trong luồng của nút, thay nhãn không tự đổi đáp án.
3. Mở **Gỡ lỗi logic** để xem biến, 60 bước gần nhất, điều kiện bị bỏ qua và lỗi. Có thể chạy luồng thủ công. **Đặt lại** khởi tạo lại trang và chạy sự kiện tải. Nút **Làm lại** trong quiz chỉ tác động đến quiz đó.
4. Lưu nháp, tải lại rồi xem trước. Sau khi xuất bản, khách thấy quiz nhưng không có trình gỡ lỗi. Điểm chỉ tồn tại trong lần mở trang. Một trang có thể có nhiều quiz trong giới hạn dưới đây.
5. Thử xóa một nút được tham chiếu. Xem trước và lưu báo lỗi. Dùng Undo hoặc sửa đích trong Hành vi. Gỡ luồng và biến khi muốn bỏ hẳn, kể cả khi đã xóa các khối.

## Cách chạy

[Hợp đồng](../packages/layout-core/logic.ts) lưu ở `PageLayout.logic`, cùng vòng đời nháp và xuất bản với Page. Trang cũ không có thuộc tính này. [Trình thực thi](../client/src/features/logic/engine.ts) dùng cùng quy tắc cho Xem trước và trang công khai.

- Biến có kiểu chuỗi, số hoặc boolean. Tên trong biểu thức `{{score1}}` phải khớp với tên biến. Giá trị ban đầu và nội dung hành vi trên trang đã xuất bản là dữ liệu công khai. Không đặt thông tin xác thực ở đây.
- Sự kiện tải trang, nhấn nút hoặc liên kết, thay đổi trường nhập liệu và chạy thủ công. Nút có luồng nhấn sẽ chạy luồng thay cho liên kết mặc định. Để chuyển trang, dùng hành động điều hướng với đường dẫn nội bộ hoặc điểm neo.
- Mỗi bước có thể kiểm tra biến trước khi chạy. Có thể gán, cộng, đảo boolean, lấy giá trị vừa nhập, ẩn/hiện khối, thay chữ, tải lại danh sách có điều khiển, gọi luồng thủ công, điều hướng, đặt lại hoặc tạo Entry nháp. Không chạy mã tùy ý.
- Giới hạn 32 biến, 32 luồng, 32 bước mỗi luồng và 128 bước trên trang. Một sự kiện dùng tối đa 64 bước, kể cả gọi lồng và bước bị bỏ qua. Lỗi dừng luồng, các bước đã chạy vẫn có hiệu lực. Không hỗ trợ hành vi riêng trên từng bản sao trong danh sách lặp.
- Hành vi thuộc Page. Mẫu khối M6.6 chỉ mang cấu trúc hiển thị. Khi dùng lại khối trên trang khác, kiểm tra và gắn hành vi cho trang đích.

## Tạo bản nháp thật

Chọn một Collection tùy chỉnh trong nguồn Project, cấp các trường đơn kiểu text, number hoặc boolean và gắn biến cùng kiểu. Ánh xạ đủ các trường bắt buộc. Lưu nháp Page trước khi chạy. Ở Xem trước, chủ sở hữu phải xác nhận thao tác. Kiểm tra Entry trong Dashboard → Collections.

`POST /api/v1/projects/:projectId/pages/:pageId/logic/draft` yêu cầu JWT. [ProjectLogicService](../src/projects/project-logic.service.ts) đọc cấu hình từ Page đã lưu, đối chiếu bước và ánh xạ, kiểm tra chủ sở hữu, nguồn, trường và giá trị, rồi gọi ContentService. Không tự cấp quyền từ cấu hình đọc công khai. Không tạo bài Blog, không xuất bản, không ghi khi tải trang hay thay đổi giá trị. Trang công khai không nhận ánh xạ ghi và không được gọi thao tác này. Việc nhận form từ khách thuộc M8.

## Tham khảo

Cấu trúc sự kiện, đích và chuỗi hành động tham khảo [Webflow Interactions](https://help.webflow.com/hc/en-us/articles/42832301823635-Intro-to-Interactions-with-GSAP). Cách gắn sự kiện và thử hành vi trong Preview tham khảo [Framer Events](https://www.framer.com/help/articles/using-event-variables/) và [Framer Academy](https://www.framer.com/academy/lessons/framer-animations-component-interactions).
