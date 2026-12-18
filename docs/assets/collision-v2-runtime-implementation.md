# Triển khai runtime ASSET-COLLISION-V2 — đợt 1 (18/12/2026)

Áp dụng cho toàn bộ dữ liệu bản đồ hiện có của Sơn Hà Xã Tắc. Không đổi camera 64×32, zoom, ID tài nguyên hay ID bản đồ. Tiêu chuẩn đầy đủ vẫn ở [V2](isometric-asset-collision-standard-v2.md). Đây là báo cáo triển khai và giới hạn nghiệm thu, **không phải xác nhận toàn bộ asset đạt chuẩn V2**.

## Đã triển khai

- `js/mapedit.js`: bỏ `keep`/ `openWays` để không miễn trừ vùng chặn NPC/cổng/spawn/bãi quái; hợp mask của các chân vật, giữ nước và khoảng rỗng địa hình. Lệnh kiểm lối trong trình chỉnh sửa báo lỗi thật, không sửa collider.
- `js/map.js`: shape cục bộ theo đơn vị ô hỗ trợ chữ nhật (x,y là góc min), tròn, elip (x,y là tâm), đa giác, union và bộ shape theo trạng thái. Dữ liệu `G.Data.PropCollision[k]` trạng thái verified có ưu tiên; khi chưa có shape đã duyệt, vẫn đọc PropFeet hoặc fallback cũ. Mười sprite cổng đã hiệu chỉnh thủ công từ hai vùng chân trên ảnh gốc (tọa độ chuẩn hóa, chuyển qua propBox và phép chiếu về lưới); không gán nhãn verified cho ảnh cũ. Phần thông giữa hai trụ không dùng collider của mái/vòm.
- Vùng chặn vi ô dùng hợp bitmask; shape mới raster hóa theo phần giao mặt bằng. `M.segmentFreeOnMap` duyệt toàn bộ vi ô đi qua, bao gồm hai phía tại góc chéo; refinePath chỉ trả đoạn an toàn. `Entity.step` kiểm lại trước dịch chuyển kể cả bước dt lớn, dừng/replan nếu đường mất hiệu lực. Khinh công giữ cơ chế kỹ năng cũ nhưng kiểm điểm đáp, kể cả khi vùng chặn đổi lúc đang bay.
- Chặn xoay screen-plane của vật đứng; lật ảnh, anchor, bóng và footprint nhất quán hơn; thao tác decal phẳng cũ vẫn tương thích. Setter trạng thái shape có thể từ chối đóng khi actor đang chiếm, cần gọi với danh sách actor; chưa có cửa động hoàn chỉnh (art open/close).
- `js/environment.js`: vật nhỏ có dữ liệu chân được chia dải che khuất khi actor tới gần; culling dựa trên khung ảnh thực. Lan can trước cầu vòm và trụ trước được xếp theo đoạn vào danh sách depth cạnh actor; selection tính nâng mặt cầu. Cầu vẫn sử dụng hình vẽ code và chưa phải surface graph đa tầng.
- Server nạp chung dữ liệu cảnh và sửa map; kiểm vị trí lẻ theo vi ô, điểm vào an toàn. Chưa xác minh từng đoạn đường gửi từ client online.
- `js/data/collision-repairs.js`: 104 lần dịch chuyển vật thể nhỏ thực tế trên 9 bản đồ, giữ ID gốc, áp trước các thao tác chỉnh sửa cá nhân và map-edits đã duyệt. Không xóa vật, không khoét mask, không đổi vị trí NPC/cổng/spawn/bãi quái hay công trình chính. Các mục di chuyển tìm vị trí phù hợp từ footprint, địa hình, chỗ trống và đường đã quy hoạch; cần duyệt lại thẩm mỹ ở gameplay.
- `index.html` được đóng dấu hash nội dung để tải code mới từ GitHub Pages.

## Bằng chứng kiểm thử

Chạy `node tools/audit-collision.js` để flood-fill vi ô thật 4 hướng từ spawn mỗi map. Mục tiêu phải nằm ngoài vi ô chặn; tính kết nối trong bán kính tương tác 1 ô (NPC/cổng) hoặc 4 ô (tâm bãi săn). Chỉ kiểm các map có trong dữ liệu runtime hiện tại, không phải tổng 62 địa danh quy hoạch.

- Trước sửa vị trí thật: 2 điểm đè collider; 60 mục tiêu bị cô lập sau khi bỏ đường xuyên giả và hiệu chỉnh cổng.
- Sau 104 chỉnh sửa: **29 map, 0 điểm đè, 0 mục tiêu bị cô lập**. Đây là kiểm tra hình học liên thông, không phải chứng nhận đã chạy thử từng lộ trình A* trên màn hình.
- `tests/collision-v2.test.js`: 7 trường hợp mới về hợp collider, nước, điểm mục tiêu không đục lỗ, đoạn nhanh, góc chéo, thay đổi collider, cổng hai trụ, trạng thái/transform, lan can và vật nhỏ. Chạy `node tests/run.js collision-v2`.
- Bộ hồi quy được chọn: 155/157 PASS. Hai lỗi còn lại cũng có trước thay đổi: auto-combat đánh tầm xa (hit from 6 tiles) và test painting kỹ năng thiếu ảnh thieulam_10 trong sparse checkout. 7/7 test V2 đạt.
- Các bài test cũ vốn phụ thuộc vào việc xoay tùy ý hay tự đục collider đã chuyển sang tiêu chí V2, giữ kiểm hồi quy khác.

## Giới hạn còn lại / việc tiếp theo

- Từng hình cây, tường, nhà, vật nhỏ cũ chưa được đo tay tất cả mặt bằng thật; fallback PropFeet, ô tường đặc và vật cũ vẫn là ước lượng. Không được nâng reviewStatus thành approved-for-runtime chỉ vì audit lối đi đạt.
- Vi ô mới chống cắt đoạn theo điểm chân; clearance riêng theo thân/ngựa/quái lớn phải đo từ asset và kiểm hành vi trước khi bật. Chưa có phép thử mọi hình học liên tục ở cạnh ngoài raster.
- Các cửa thật cần sprite/layer theo trạng thái và liên kết gameplay; cầu thang, đường dốc, thuyền dưới cầu, mái hiên/mái nhà cần surface graph và lớp che khuất đầy đủ. Khinh công hiện vẫn vượt chướng ngại theo cơ chế cũ, chưa phân loại vật cao/thấp.
- Server đã dùng mask chung tại điểm báo vị trí; kiểm toàn đoạn online cần giao thức waypoint/khinh công có xác thực, tránh sửa sai do nội suy mạng.
- Trình duyệt cục bộ không khởi động được Chromium (binary thiếu); chưa nghiệm thu bằng hình ảnh gameplay từng tài nguyên, map, đường đi hoặc FPS. Không coi kết quả logic là duyệt thẩm mỹ. 
