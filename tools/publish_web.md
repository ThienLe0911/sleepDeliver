# Đưa bản build lên để chơi

1. `npm ci && npm run build` ra `dist/` (tĩnh, gzip dưới 3 MB).
2. Mở `dist/index.html` qua server tĩnh bất kỳ (`npm run preview`) để kiểm.
3. Đưa lên artifact: dùng `publish_files` cho mọi file trong `dist/` (giữ cấu trúc thư mục; nền tảng chỉ nhận
   các đuôi `.html .js .css .json .png .jpg .svg .mp3 .ogg .wav .woff2 .wasm` v.v.; file đuôi lạ phải đổi thành `.txt`
   hoặc nhúng vào trang). Bản build web của dự án chỉ dùng các đuôi này.
4. Kiểm bằng cách mở link, bấm "Bấm để bắt đầu".
