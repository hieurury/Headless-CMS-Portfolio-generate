# Task 15 · TD-01 · Mỗi tài khoản quản lý bài của mình

Tất cả route /posts lấy authorId từ JWT. Lọc theo chủ sở hữu ngay trong query đọc, ghi, tăng view và xóa theo loại bài. Chỉ tạo hoặc đổi sang PostType của cùng người dùng. Trả 404 cho ID khác chủ hoặc không tồn tại, danh sách chỉ chứa bài của người gọi. Đăng xuất xóa store bài và loại bài.

Đã thay dependency MongoDB tạm bằng MongoDB Docker local và database riêng cho mỗi lần chạy. 16/16 ca HTTP đạt với hai tài khoản kiểm tra, bao gồm xóa dây chuyền có dữ liệu không nhất quán. TypeScript backend đạt. Route công khai giữ điều kiện xuất bản. Việc tiếp theo là lọc trường công khai.
