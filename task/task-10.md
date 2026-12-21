# Task 10 · Phase 11 · Cấu hình và kiểu dùng chung

Gom cách chọn model Gemini theo vai trò. Bổ sung hai file .env.example, giữ bí mật trống. Tách kiểu bản ghi Explore khỏi JSON trả về. Dùng PublicMetaDto và bỏ ép kiểu dư trong bộ lọc HttpException.

## Đối chiếu

Đối chiếu biến trong API, Vite, client/api và SST. Backend cần GEMINI_API_KEY lúc khởi động đầy đủ. JWT_SECRET trên SST khác cặp khóa JWT backend. Không thay file môi trường cá nhân. Log khởi động AI nay dùng cùng giá trị mặc định với administrator.

## Bàn giao

Cấp biến riêng cho môi trường thực khi kiểm tra tích hợp. Không thay bằng nhà cung cấp giả. Xem PROJECT_CONTEXT.md.
