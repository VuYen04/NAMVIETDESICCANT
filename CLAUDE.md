# Quy tắc vận hành dự án React + Vite

## Lệnh hệ thống
- Chạy thử local: `npm run dev`
- Kiểm tra lỗi & đóng gói: `npm run build`

## Quy trình bắt buộc cho AI
1. Không làm việc trực tiếp trên nhánh `main`. Luôn tạo hoặc chuyển sang nhánh `dev` trước khi sửa code.
2. Sau khi viết hoặc sửa tính năng, BẮT BUỘC chạy `npm run build`. Nếu có lỗi TypeScript/Vite/ESLint, phải tự đọc log và sửa đến khi build thành công 100%.
3. Khi build sạch lỗi, tự động `git add`, `git commit` và `git push origin dev` để Cloudflare tạo bản xem thử (Preview URL).
4. Tuyệt đối không tạo mới hay sửa file `.env`, không đưa API key cứng vào mã nguồn.
