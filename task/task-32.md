# Task 32 · Chẩn đoán lỗi Gemini khi tạo layout

## Mục tiêu

Phân biệt mã HTTP gốc của Gemini với 503 do backend trả cho client. Giữ nguyên hợp đồng của `POST /api/v1/ai/generate-layout`.

## Thay đổi

- [Bộ ghi lỗi Gemini](../src/ai/gemini-diagnostics.ts) ghi log ở bước `intent`, `copywriter`, `layout` hoặc `administrator` trước khi lỗi đi qua công cụ và dịch vụ. Lỗi xử lý nội bộ được ghi riêng ở `processing`.
- Tìm dòng `[Gemini]` trong terminal backend. `httpStatus` là mã HTTP khi có, `providerStatus` là trạng thái RPC đã nhận diện. `reasonSource` phân biệt mã có cấu trúc, nhận diện qua mẫu thông báo, trạng thái và nguyên nhân chưa rõ. `retryAfterSeconds` chỉ xuất hiện khi có chỉ dẫn thời gian chờ từ Google.
- Chỉ ghi mã có trong danh sách cho phép và số. Không ghi nguyên văn lỗi SDK, URL Gemini, header, prompt, kết quả AI hay stack trace. Bỏ chuỗi truy vấn khỏi log của bộ lọc HTTP. Không thay đổi cách lưu lịch sử AI trong bộ nhớ.

## Xác minh và giới hạn

Kiểm tra kiểu backend bằng `tsc -p tsconfig.build.json --noEmit --incremental false` thành công. Chưa gửi yêu cầu Gemini thật, chưa chạy kiểm thử tích hợp. Không thể khôi phục lỗi gốc từ dòng 503 đã ghi trước khi sửa. Đối chiếu log ở lần gọi tiếp theo. Không thêm retry hoặc đổi model.
