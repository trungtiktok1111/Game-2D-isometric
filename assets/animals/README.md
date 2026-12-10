# Thú chạy 8 hướng

Mỗi tệp `<id>_run.png` là PNG RGBA 640×1280, gồm 8 hàng hướng và 4 cột khung chạy. Mỗi ô 160×160; điểm neo chân `(80, 144)` và nền ngoài nhân vật trong suốt. Thứ tự hàng: **E, SE, S, SW, W, NW, N, NE**. Trong từng hàng, khung 0–3 là các pha bước chân/cuộn thân khác nhau và phát lặp lại.

| Loài trong game | ID | Nhịp (fps) |
|---|---|---:|
| Sói Xám | `soi_xam` | 10 |
| Sói Đen | `soi_den` | 10 |
| Hỏa Lang | `hoa_lang` | 10 |
| Gấu Mèo | `gau_meo` | 9 |
| Rắn Độc | `ran_doc` | 10 |
| Hắc Hổ | `hac_ho` | 11 |
| Bọ Cạp Sa Mạc | `bo_cap` | 9 |
| Gấu Đen | `gau_den` | 8 |

`js/animal-sprites.js` chọn atlas theo ID quái; `js/render.js` vẽ sprite khi quái di chuyển. Khi ảnh chưa nạp hoặc quái thực hiện tư thế khác, game dùng hình vẽ sẵn. Những loài khác vẫn dùng hệ vẽ hiện có.

Để thêm loài: chuẩn bị ảnh nguồn 4 cột × 8 hàng với đủ 32 tư thế, chạy `python tools/build_animals.py <source-dir> assets/animals` (cần Pillow, NumPy, SciPy), rồi khai báo ID/tỉ lệ ở `js/animal-sprites.js`. Script chỉ đóng gói các khung đã vẽ, không sinh thêm tư thế.
