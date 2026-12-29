# M8 · Biểu mẫu và phản hồi

Khách gửi lời nhắn trên trang đã xuất bản. Chủ dự án đọc phản hồi ở **Dự án → Phản hồi**. Mỗi phản hồi nằm trong MongoDB `submissions`, tách khỏi Entry, Blog, dữ liệu công khai và thao tác tạo bản nháp của M7.

## Tạo và thử một biểu mẫu

1. Mở trang trong editor, chọn **Thêm → Biểu mẫu liên hệ**. Ba trường ban đầu là họ tên, email và lời nhắn. Trong **Chung**, đặt tên biểu mẫu, nhãn nút gửi và hai thông báo thành công, thất bại.
2. Chọn biểu mẫu hoặc một trường con trực tiếp rồi bấm **Thêm** để chèn trường tiếp theo. Cũng có thể kéo trường vào form. Những ô nhập đứng riêng ngoài form vẫn chỉ tương tác trong trang.
3. Chọn trường và mở **Chung**. Nhãn hiển thị cho khách, tên dùng làm khóa dữ liệu. Dùng tên riêng cho từng trường trong cùng biểu mẫu, bắt đầu bằng chữ cái ASCII, dài tối đa 64 ký tự, chỉ thêm số, dấu gạch ngang và gạch dưới. Trường bị vô hiệu hóa không nhận dữ liệu.
4. Thử thêm ô đồng ý bắt buộc và danh sách chọn. Nhập nhãn và giá trị riêng cho mỗi lựa chọn. Thử đặt hai trường trùng tên, lưu nháp phải báo lỗi và giữ nguyên bản đang công khai.
5. **Xem trước** rồi bỏ trống trường bắt buộc và nhập email sai. Con trỏ đến trường sai đầu tiên. Nhập đúng vẫn chỉ kiểm tra tại chỗ. Kiểm tra Network không có POST gửi phản hồi.
6. **Lưu nháp → Xuất bản** và đảm bảo dự án công khai. Mở URL bằng cửa sổ ẩn danh. Gửi một lần rồi kiểm tra thông báo thành công. Thử gửi lại từ tab cũ sau khi đổi tên trường và xuất bản lại. Phiên bản không khớp yêu cầu tải lại.
7. Vào **Dự án → Phản hồi**. Lọc theo trang và biểu mẫu, mở hàng để xem dữ liệu, thử Escape khi xác nhận xóa rồi xóa thật trên dữ liệu thử. Chủ dự án vẫn xem được phản hồi lịch sử sau khi ẩn trang. Xóa dự án sẽ xóa phản hồi đi kèm.

Để thử trên DB riêng, chạy `npm.cmd run test:manual` từ thư mục gốc với Docker MongoDB đang chạy. Dùng tài khoản và URL in trong terminal. Kết thúc bằng `q` rồi Enter để dọn DB thử. Không cần thêm biến môi trường cho M8.

## Hợp đồng

- Mỗi trang tối đa 10 biểu mẫu tĩnh. Mỗi biểu mẫu có 1–30 trường đang bật. Đặt ngoài dữ liệu động. Không lồng form, dùng form trong thành phần chung hoặc đặt danh sách động hay tham chiếu thành phần chung bên trong form.
- Hỗ trợ ô văn bản ngắn (text, email, tel, URL HTTP/HTTPS, search), đoạn văn, danh sách chọn, nhóm radio, checkbox, công tắc, thanh trượt và ngày. Giới hạn 500 ký tự cho ô ngắn, 5.000 cho đoạn văn và 100 lựa chọn. Giá trị bật/tắt là boolean, thanh trượt dùng số. Ngày theo YYYY-MM-DD.
- [layout-core/forms](../packages/layout-core/forms.ts) đọc cấu hình và tạo dấu phiên bản từ phần định nghĩa form. [Validator](../packages/layout-core/validate-submission.ts) dùng chung trên trình duyệt và Nest. Server tự lấy bản đã xuất bản theo project, page và block ID. Phiên bản chỉ giúp phát hiện cấu hình cũ, không cấp quyền.
- `POST /api/v1/public/projects/:projectId/pages/:pageId/forms/:formId/submissions` nhận `{requestId,version,values,website}`. UUID v4 giữ nguyên khi thử gửi lại cùng dữ liệu sau lỗi mạng. Trường bẫy `website` phải trống hoặc vắng mặt. Xác nhận thành công bằng 201 và `{ok:true}`. Lỗi 400 có thể kèm `fieldErrors` theo tên trường. Không có trang hoặc form công khai trả 404, phiên bản cũ trả 409, quá giới hạn trả 429.
- `GET /api/v1/projects/:projectId/submissions?page=1&pageId=…&formId=…` cần JWT chủ dự án. Bộ lọc tùy chọn. Mỗi trang 20 phản hồi mới nhất trước, kèm các biểu mẫu từng nhận dữ liệu. `DELETE /api/v1/projects/:projectId/submissions/:id` cũng yêu cầu chủ dự án.
- Khóa duy nhất gồm projectId, pageId, formId và requestId. Lưu tên trang, tên biểu mẫu, nhãn và giá trị trường tại thời điểm gửi. Không đưa dữ liệu trả lời vào layout, URL hoặc log lỗi. Cấu hình form và giá trị mặc định là nội dung công khai, không dùng để chứa bí mật.

## Giới hạn và tham khảo

Giới hạn 20 lần thử mỗi phút trên một IP và một dự án, tính cả lần bị từ chối. Bộ đếm nằm trong bộ nhớ từng tiến trình, tối đa 10.000 nhóm. Khi chạy qua proxy cần kiểm tra IP mà Nest nhận được. M8 không gửi email, nhận tệp đính kèm hay chuyển phản hồi đến webhook.

Cách chèn biểu mẫu kèm trạng thái gửi tham khảo [Webflow](https://help.webflow.com/hc/en-us/articles/33961347548563-How-do-I-add-forms-in-Webflow). Cách thêm trường trên canvas tham khảo [Framer](https://www.framer.com/help/articles/add-different-field-types-to-native-form/). Đã đối chiếu [tùy chọn lọc spam của Framer](https://www.framer.com/help/articles/enable-spam-protection/). M8 chỉ dùng trường bẫy và giới hạn tần suất để giảm spam.

Xem [kết quả kiểm tra](../task/task-59.md).
