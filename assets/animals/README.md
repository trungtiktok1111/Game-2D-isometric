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
| Nhím Gai | `nhim_gai` | 9 |
| Linh Dương Thảo Nguyên | `linh_duong` | 9 |
| Thạch Quy | `thach_quy` | 7 |
| Sơn Viên | `bach_vien` | 8 |
| Băng Báo | `bang_bao` | 11 |
| Sa Báo | `sa_bao` | 11 |
| Viêm Tích | `viem_tich` | 10 |
| Ấu Viêm Long | `viem_long` | 10 |
| Boss Thạch Quy Vương | `thach_quy_vuong` | 7 |
| Mãng Xà | `mang_xa` | 9 |
| Hoàng Sa Cự Xà | `sa_xa` | 9 |
| Hỏa Xà | `hoa_xa` | 10 |
| Heo Trắng | `heo_trang` | 9 |
| Hổ Tuyết | `ho_tuyet` | 11 |

`js/animal-sprites.js` chọn atlas theo ID quái; `js/render.js` vẽ sprite theo cả 8 hướng. Khi đi/chạy, game lặp bốn khung chuyển động thật. Khi đứng, đánh hoặc chết, game tạm dùng một tư thế từ atlas và phép biến dạng hiện có; các trạng thái này chưa có bộ khung vẽ riêng. Nếu ảnh chưa nạp, game dùng hình vẽ dự phòng.

## Bổ sung 25 atlas vẽ tay

Tất cả có lưới 640×1280, 8 hướng × 4 khung, ô 160×160, chân tại (80,144), nền alpha. Định dạng WebP để tải theo vùng mà không làm nặng toàn bộ game.

| Vùng | Quái được vẽ lại | Loài mới |
|---|---|---|
| Hương Thủy Động | — | Linh Hồ Lục Diệp, Độc Chu Lâm |
| Mạc Bắc Thảo Nguyên | Sơn Tặc, Mộc Nhân Trận | Ngựa Hoang Mạc Bắc, Bàn Giác Cừu |
| Thanh Thành Sơn | Thích Khách | Sơn Quỷ Rêu Phong, Kiếm Linh Cổ Thành |
| Tuyết Sơn Đỉnh | Băng Nhân | Băng Hồ, Tuyết Yêu |
| Hoàng Sa Cổ Đạo | Xác Ướp Cổ Mộ, Sa Mạc Đạo Tặc | Sa Trùng Giáp Vàng, Linh Miêu Sa Mạc |
| Hỏa Long Cốc | Dung Nham Cự Nhân, Ma Tướng Hỏa Ngục | Hỏa Biến Tích, Hỏa Viên |
| Boss | Hắc Phong Trại Chủ, Thanh Thành Kiếm Chủ, Tuyết Sơn Lão Yêu, Sa Mạc Vương, Hỏa Long Đế | — |

Tổng hiện có **41 quái thường và 6 boss**, tất cả đều có atlas chạy 8 hướng. Năm boss hình người nay thay hình vẽ đơn giản bằng sprite vẽ tay; Thạch Quy Vương dùng atlas PNG từ bộ trước.

Để thêm loài: chuẩn bị ảnh nguồn 4 cột × 8 hàng với đủ 32 tư thế, chạy `python tools/pack_enemy_atlas.py source.png assets/animals/id_run.webp` (cần Pillow), rồi khai báo ID, tỉ lệ và `format: 'webp'` ở `js/animal-sprites.js`. Script chỉ đóng gói các khung đã vẽ, không sinh thêm tư thế.
