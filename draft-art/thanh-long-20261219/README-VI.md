# Thanh Long Thành — bộ nguồn thử nghiệm (19/12/2026)

**Đính chính theo yêu cầu mới nhất: KHÔNG vẽ lại tường thành.** Hai ảnh tường X/Y mới bị loại vì không có hành lang tuần tra trên mặt thành. Lưu ở `rejected/` để không lẫn vào nguồn sẽ dùng. Nhánh main đã có `ht_tuong_u.webp`, `ht_tuong_v.webp`, `ht_tuong_goc.webp`, `ht_thap_tuong.webp`; giữ nguyên bộ cũ, chưa xác nhận lại đường đi trên cao. Bản bố trí sau chỉnh sửa là `map-plan-reuse-walls.json`; ảnh QA và bản bố trí test trước đây còn hiển thị hai tường bị loại, chỉ là bằng chứng lịch sử. 19 ảnh nguồn còn lại là ứng viên (13 mới, 6 trước đó), chưa đăng ký kho chính thức.


Bộ cảnh gốc: quảng trường tiếp dẫn thành thị tiên hiệp, do người dùng cung cấp. **DRAFT / HOLD — không phải kho tài nguyên chính thức. Không merge nhánh này vào game live.**

## 21 ảnh nguồn PNG
- 6 ảnh đã vẽ ở lượt trước: Điện Tiếp Dẫn, tạp hóa, dược phường, xưởng đúc kiếm, tùng cổ thụ, đèn đá.
- 15 ảnh mới: nền cỏ, nền đá phiến, nền hoa văn rồng, búi cỏ, hoa trắng, hoa hồng tím, bụi lá xanh, cây hoa hồng, tùng nhỏ, đá thấp, đá cảnh đứng, cờ thành, tường X, tường Y, tháp canh.

## Nền
Lưới thực tế của engine: 64×32 px ở 100%, hình thoi 2:1. Ảnh PNG master 192×96 cho từng ô ở 300%; kích thước logic của nền cỏ giữ nguyên một ô.
- 16 mảnh cỏ, 100 mảnh lát đá sử dụng theo chu kỳ 10×10.
- 12 lớp viền: 4 hướng thẳng, 4 góc ngoài, 4 góc trong; không phải vật cản.
- 1 hình rồng 6×6 rộng 1152×576 tại 300%, có 36 mảnh riêng để ghép; không lặp hình rồng trên mỗi ô.
- 165 PNG xuất kỹ thuật, xếp chính xác trong 8 atlas. `atlas-manifest.json` ghi tọa độ pixel; giải nén riêng bằng `python split-atlases.py` (Pillow).
- Các ảnh nguồn hình phẳng là nhìn thẳng từ trên xuống; phép chiếu kỹ thuật đưa chúng về lưới 2:1; không dùng ảnh nguồn thẳng làm tile gameplay.

## Kiểm thử
- Ráp 4×4 nền: 0 pixel hở, 0 pixel chồng, phủ chính xác hình thoi tổng. Đây là kiểm tra raster mép, không bảo đảm hoàn hảo màu ở mọi biên lặp.
- Dùng bản engine đang lưu trong workspace (Game.Map, MapEdit, Render, Player, đường đi và microcollision). Lớp vẽ nền mới là adapter thử nghiệm, chưa tích hợp vào game live. Ảnh kiểm thử từng vật tại 100%, 200%, 300%.
- 18 vật thể đều tải ảnh PNG; 14 vật cản chặn tại tâm và đường thẳng xuyên tâm; 4 vật trang trí thấp đi qua được; 18/18 tuyến vượt qua hoặc đi vòng đến đích theo collider đề xuất.
- Sân 55 vị trí cùng 5 điểm đích; xem báo cáo runtime sau render. Tất cả đề xuất collider/anchor chỉ là thử nghiệm, không được gắn nhãn xác nhận chính thức.
- Ảnh phối cảnh và ảnh nền 300%: xem evidence. Các tệp `asset-review.json`, `tile-coverage.json`, `runtime-report.json` lưu đo đạc và trạng thái.
- Số đo mái/thân của các nhà trước chưa đạt ngưỡng 1 độ ở ít nhất một cạnh; điện chính không đủ chiều cao mục tiêu 3x. Tường X còn một đoạn lệch > 1°, hai hướng chưa được chứng nhận ráp nối hoàn hảo; tháp cần đo lại chân đế theo các cạnh thật (đo tự động lấy đường silhouette chưa đúng cạnh); cờ có alpha thấp diện rộng; búi cỏ có viền alpha mềm. Kiểm tra hình học mái, bóng, độ khít chân vật, che khuất và tỷ lệ so với ảnh bối cảnh còn phải duyệt thủ công. Không xác nhận gấp đôi tài nguyên cũ khi chưa có đối chiếu kích thước gốc.
- Không thay đổi registry, kho 407 tài nguyên, map đang deploy hoặc dữ liệu game người chơi.

## Tái lập
`python split-atlases.py` tái tạo các PNG riêng nguyên pixel. `python export.py` xây lại các tile từ các ảnh nguồn, cần Python + Pillow + numpy. `GAME_ROOT=/path/to/engine node render-city.js` cần bản engine có tests/load và module @napi-rs/canvas. Đây là harness kiểm thử riêng, không phải file index game.
