# M4 · Block và trình chỉnh sửa trang

[Danh mục block](../src/blocks/catalog.ts) kết hợp [định nghĩa của từng loại](../src/blocks/definitions) với [quy tắc lồng block và giới hạn lưới](../src/blocks/rules.ts). Các file này là TypeScript thuần. Khi thêm block, khai báo quy tắc, thêm file định nghĩa, đăng ký trong danh mục rồi nối React component và icon vào [registry của client](../client/src/core/registry/index.tsx). TypeScript kiểm tra đủ khóa. [Backend](../src/components/registry/component-registry.ts) tạo schema từ cùng danh mục. [AI](../src/ai/blocks/block-defs.ts) chỉ nhận các loại cho phép tạo.

## Khả năng của từng loại

| Loại | Có trong 8 loại seed cũ | Seed M4 | Sửa, lưu và hiển thị | AI tạo | Quy tắc |
| --- | --- | --- | --- | --- | --- |
| `nav-bar-wrapper`, `container` | Có | Có | Có | Có | Giữ cây con hiện có. AI tạo tối đa một con trực tiếp. |
| `columns`, `rows` | Có | Có | Có | Có | Editor 1–12 ô. AI 2–4 ô, số con phải khớp. |
| `heading`, `link`, `button`, `icon` | Có | Có | Có | Có | Block lá. |
| `flex` | Chưa | Có | Có | Có | Có thể chứa nhiều con. |
| `image`, `badge`, `description` | Chưa | Có | Có | Có | Block lá. |
| `table` | Chưa | Có | Có | Chưa | Dữ liệu bảng lưu trong `tableData`. |
| **Tổng** | **8** | **13** | **13** | **12** | |

- [Đồng bộ MongoDB](../src/components/components.repository.ts) dùng `$setOnInsert` để thêm loại còn thiếu. Bản ghi đã tồn tại có thể giữ schema cũ. Chỉ xóa loại đã loại bỏ có `isBuiltIn: true`. Đã bỏ `image` và `badge` khỏi danh sách xóa. Không chạy migration.
- Layout đã lưu giữ ID, thứ tự và cây con. `_empty` đánh dấu vị trí có thể điền. `_colpad` là ô đệm cũ. `_column` bao các con trong dữ liệu cũ. Các khóa nội bộ này không xuất hiện trong danh mục tạo mới.
- [Prompt](../src/ai/agents/laygent/system-prompt.ts) lấy lựa chọn từ danh mục. Ví dụ nút dùng `solid`, `outline` hoặc `ghost`. [Bộ kiểm tra layout AI](../src/ai/normalize-node.ts) báo lỗi khi loại block, lựa chọn hoặc cấu trúc con vi phạm quy tắc tạo. Giới hạn này chỉ áp dụng cho dữ liệu AI tạo.
- Vite cần thư mục `src/blocks` ở gốc repo. Docker Compose dùng gốc repo làm ngữ cảnh build client. [Danh sách file cho phép](../client/Dockerfile.dockerignore) giới hạn đầu vào ở mã client cùng các file `catalog.ts`, `types.ts`, `rules.ts` và `definitions/*.ts` trong `src/blocks`. Bước build dùng Node 22 để đáp ứng yêu cầu của `lib0`. Cần truyền `VITE_API_URL` lúc build.

## Sửa, xem trước và lưu

[EditorCanvas](../client/src/core/renderer/EditorCanvas.tsx) xử lý thao tác kéo thả. [Các lệnh chỉnh sửa](../client/src/features/editor/commands.ts) kiểm tra vị trí trước khi di chuyển, chặn thả vào chính cây con và chặn giảm số ô nếu làm mất nội dung. [PageRenderer](../client/src/core/renderer/PageRenderer.tsx) dựng cả preview và trang công khai. Hai nơi dùng cùng cách tính vị trí và khoảng cách, nhưng preview đọc trạng thái đang sửa còn trang công khai đọc layout đã xuất bản.

[Lịch sử](../client/src/features/editor/history.ts) gồm các bước đã qua, hiện tại, các bước có thể làm lại và mốc đã lưu. Các lần gõ liên tiếp vào cùng trường của cùng block cách nhau dưới một giây được gộp. Sửa sau undo sẽ xóa nhánh redo. Nếu tiếp tục gõ khi đang lưu, phản hồi từ server chỉ cập nhật mốc đã gửi. Tải lại trang bắt đầu lịch sử mới. Lịch sử chỉ tồn tại trong phiên. [M5](M5_PAGE_DRAFTS.md) lưu một nháp riêng cho mỗi trang.

## Trách nhiệm trong editor

- [PageEditorPage](../client/src/pages/editor/PageEditorPage.tsx) điều phối dữ liệu, lựa chọn và thao tác. Chuyển sang ID trang khác tạo phiên mới. [Toolbar](../client/src/pages/editor/components/EditorToolbar.tsx), [sidebar](../client/src/pages/editor/components/EditorSidebars.tsx), [vùng dựng trang](../client/src/pages/editor/components/EditorViewport.tsx) và [khung chia với AI](../client/src/pages/editor/components/EditorSplitView.tsx) quản lý giao diện riêng.
- [useInsertionTarget](../client/src/features/editor/useInsertionTarget.ts) giữ một vị trí chèn tại mỗi thời điểm. [useEditorShortcuts](../client/src/features/editor/useEditorShortcuts.ts) xử lý phím tắt. [useEditorSave](../client/src/features/editor/useEditorSave.ts) quản lý ảnh đang chờ, gọi UploadService của client và lưu layout bằng API trang hiện có.
- Các block React không đọc `EditorContext`. Canvas chặn điều hướng khi sửa. Bảng chỉ bật thao tác sửa khi nhận callback từ editor. [EditableImage](../client/src/components/editor/EditableImage.tsx) mở kho media và hiển thị ảnh chờ. Trang khách không hiển thị nút chọn ảnh và không tải ảnh thay thế từ dịch vụ khác khi URL bị lỗi.

## Tự thử trên Chrome

1. Mở [phiên thử riêng](TEST_M2_M3.md#mở-một-phiên-riêng) bằng `npm.cmd run test:manual` và đăng nhập với `an@example.test`, dùng `TEST_PASSWORD` mà terminal vừa in. Phiên này dùng một database MongoDB riêng.
2. Mở [editor trang Home](http://127.0.0.1:5187/an-demo/dashboard/portfolios/00000000000000000000000b/pages/000000000000000000000015/edit). Đổi tiêu đề “Dự án” thành “Dự án M4”. Undo phải trả về tiêu đề cũ và tắt nút lưu. Redo, lưu nháp rồi xuất bản.
3. Chọn **Thêm → Block → Bảng dữ liệu**. Trong Layers, kéo bảng lên trước Container. Undo và redo để kiểm tra thứ tự rồi lưu nháp và xuất bản.
4. So sánh preview với [trang công khai](http://127.0.0.1:5187/an-demo/portfolio/home). Bảng nằm trước tiêu đề, nội dung từng ô giống nhau, khách không thấy điều khiển sửa bảng. Tải lại editor để kiểm tra dữ liệu đã lưu.
5. Chọn **Thêm → Bố cục → Chia hàng**. Gộp hai ô trống rồi tách lại thành hai ô. Kết thúc bằng **q** và **Enter** ở terminal, đợi xác nhận xóa database tạm.

Các ca tự động nằm trong [catalog.spec.ts](../src/blocks/catalog.spec.ts), [editor-m4.test.mjs](../client/test/editor-m4.test.mjs) và [kiểm tra HTTP](../test/m0/legacy.e2e-spec.ts). Xem mức xác minh trong [task 25](../task/task-25.md) và lần tách cuối ở [task 26](../task/task-26.md).

## Tài liệu đối chiếu

Cách khai báo metadata dùng chung tham khảo [WordPress Block Editor](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/). Editor dùng [reducer của React](https://react.dev/learn/extracting-state-logic-into-a-reducer) với mô hình lịch sử [past, present, future của Redux](https://redux.js.org/usage/implementing-undo-history).
