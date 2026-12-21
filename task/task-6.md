# Task 6 · Phase 7 · Accounts và Auth

AccountsRepository quản lý đăng nhập, token và mã xác thực. UserProfilesRepository quản lý thông tin hồ sơ, truy vấn username và sitemap. AccountsService điều phối hai lần ghi tuần tự. Luồng đổi mật khẩu qua module sở hữu Account.

## Đối chiếu

Rà đăng ký, xác nhận email, đăng nhập bằng username/email, refresh, logout và reset. Không đổi TTL, claim, cách hash hay thứ tự ghi. Tạo account và profile vẫn có thể thành công một phần. Chưa gửi OTP thật.

## Bàn giao

Tách việc bảo đảm nhất quán hai lần ghi và kiểm tra đăng nhập thật khỏi refactor. Kiểm tra tổng hợp ở task-11.
