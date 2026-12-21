# M2 · Schema lồng nhau và form nhập liệu

## Dùng trên dashboard

Đăng nhập và mở **Dashboard → Collections**. Bấm **Tạo Collection** để bắt đầu. Tạo một Collection có tên `Employees` và cấu hình như bảng sau.

| Nhãn | Khóa | Kiểu | Điều kiện |
| --- | --- | --- | --- |
| Hồ sơ | `profile` | Nhóm trường | Bắt buộc |
| Kỹ năng | `skills` bên trong Hồ sơ | Danh sách, kiểu phần tử Nhóm trường | Bắt buộc |
| Tên | `name` bên trong từng kỹ năng | Văn bản | Bắt buộc, tối đa 40 ký tự |
| Cấp độ | `level` bên trong từng kỹ năng | Số | Bắt buộc, 0 đến 5 |
| Đang sử dụng | `active` bên trong từng kỹ năng | Đúng / Sai | Bắt buộc |

Sau khi lưu Collection, chọn **Thêm bản ghi**. Bấm **Thêm phần tử** hai lần. Nhập cấp độ 0 và chọn Sai cho kỹ năng đầu, nhập cấp độ 6 cho kỹ năng thứ hai rồi lưu. Form chỉ ra `profile.skills[1].level`. Sửa thành 5, lưu và mở lại để đối chiếu.

Bật **Dùng trường** để ghi giá trị cho trường tùy chọn. Tắt khi sửa để gỡ giá trị đó. Bản ghi mới có trạng thái draft. Form chỉ sửa dữ liệu, giữ trạng thái và ngày xuất bản hiện có. Danh sách Collections chỉ hiển thị loại custom. Blog vẫn dùng trình sửa cũ trong Portfolio.

## Giao tiếp với backend

Mọi route yêu cầu JWT và quyền sở hữu. Ví dụ body cho `POST /api/v1/collections`

```json
{
  "name": "Employees",
  "fields": [
    {
      "key": "profile", "label": "Hồ sơ", "required": true,
      "schema": {
        "type": "object",
        "fields": [
          {
            "key": "skills", "label": "Kỹ năng", "required": true,
            "schema": {
              "type": "array",
              "items": {
                "type": "object",
                "fields": [
                  { "key": "name", "label": "Tên", "required": true, "schema": { "type": "text", "maxLength": 40 } },
                  { "key": "level", "label": "Cấp độ", "required": true, "schema": { "type": "number", "min": 0, "max": 5 } },
                  { "key": "active", "label": "Đang sử dụng", "required": true, "schema": { "type": "boolean" } }
                ]
              }
            }
          }
        ]
      }
    }
  ]
}
```

Dùng `id` trả về để gọi `POST /api/v1/collections/:id/entries`

```json
{
  "data": {
    "profile": {
      "skills": [
        { "name": "Docker", "level": 0, "active": false },
        { "name": "React", "level": 5, "active": true }
      ]
    }
  }
}
```

- Backend sinh ID cho từng trường, kể cả trường con. Khóa duy nhất trong mỗi nhóm, khớp `^[A-Za-z_][A-Za-z0-9_]*$` và không được trùng tên thuộc tính của Object.prototype hoặc `prototype`. Schema được cố định khi tạo. Thay đổi cấu trúc đã có dữ liệu cần đánh giá tác động riêng.
- Schema tối đa 8 tầng và 200 nút kiểu dữ liệu. Mỗi mảng hoặc danh sách liên kết tối đa 200 phần tử. JSON cũng chịu giới hạn độ sâu tính từ trường gốc. Backend kiểm tra kiểu thực, khóa lạ, trường bắt buộc, khoảng số và độ dài văn bản. Lỗi đầu tiên trả HTTP 400 kèm `fieldPath` và `message`. Chỉ số mảng bắt đầu từ 0.
- `json` lưu cấu trúc JSON tùy ý trong giới hạn trên. Form phân tích văn bản JSON khi lưu. Khóa chứa dấu chấm, ký tự null, bắt đầu bằng $ hoặc trùng tên thuộc tính dành riêng bị từ chối.
- `relation` nhận `targetCollectionId` và `multiple`. Giá trị là một ID hoặc mảng ID không trùng. Đích phải là Collection có sẵn cùng tài khoản, gồm cả Blog. Server kiểm tra ID bản ghi theo Collection và chủ sở hữu khi ghi. Các ID được kiểm tra theo nhóm, dữ liệu đích vẫn nằm tại nguồn. Không tự cấp quyền public, không xóa dây chuyền. Nếu đích bị xóa sau đó, form hiển thị liên kết không còn khả dụng.
- `PATCH /api/v1/collections/:id/entries/:entryId` giữ các khóa cấp gốc bỏ qua. Mỗi object hoặc mảng gửi lên thay thế toàn bộ giá trị của trường đó. Gửi `{"unset":["note"]}` để xóa trường tùy chọn cấp gốc `note` nếu schema có trường này. Không xóa trường bắt buộc, không gửi cùng khóa trong cả data và unset. Blog không nhận unset.

## Vị trí mã nguồn

- [Kiểm tra định nghĩa](../src/content/field-schema.ts) và [kiểm tra dữ liệu](../src/content/entry-validation.ts) chạy khi ghi qua [ContentService](../src/content/content.service.ts).
- [SchemaBuilder](../client/src/features/collections/SchemaBuilder.tsx) định nghĩa trường. [EntryForm](../client/src/features/collections/EntryForm.tsx) tạo form đệ quy. [formValues](../client/src/features/collections/formValues.ts) chuyển đổi giá trị khi tải và lưu.
- [ERD hiện tại](ARCHITECTURE.md#erd-hien-tai) mô tả nơi lưu. M3 sẽ quyết định từng Project được đọc gì.
- Kiểm tra HTTP bằng `npm run test:m0` trên MongoDB Docker và kiểm tra hàm chuyển đổi bằng `node --test client/test/collection-forms.test.mjs` với Node hỗ trợ chạy TypeScript trực tiếp.
