# Kiểm kho 407 ID – sàng lọc V3 ngày 18/12/2026

Baseline: commit `5e54322be3a8aeb3124c0bc9235089d6bafc245e`. Lấy chính danh sách ME.catalog() từ runtime, không lấy số mục từ ảnh gửi. **Đã xem hình đại diện 407/407 ID**; đây là sàng lọc hình ảnh, không phải nghiệm thu 15 GEO/ART/COL/NAV/Z/MAP/PERF của từng tài nguyên.

| Nhóm | Cách ly C | Sửa B | Chưa đủ chứng cứ | Công cụ D | Tổng |
|---|---:|---:|---:|---:|---:|
| Công trình | 18 | 0 | 26 | 0 | 44 |
| Tường/cổng | 10 | 0 | 8 | 0 | 18 |
| Sạp | 1 | 0 | 24 | 0 | 25 |
| Cảnh nước, sân, cầu | 3 | 3 | 14 | 0 | 20 |
| Đồ vật | 7 | 0 | 39 | 0 | 46 |
| Cây cỏ | 0 | 4 | 42 | 0 | 46 |
| Cảnh cũ | 2 | 0 | 6 | 0 | 8 |
| Nền | 0 | 1 | 4 | 1 | 6 |
| Quái/Boss | 114 | 80 | 0 | 0 | 194 |
| **Tổng** | **155** | **88** | **163** | **1** | **407** |

## Bằng chứng và giới hạn
- [inventory.csv](inventory.csv): đúng 407 dòng ID, trường lỗi/đề xuất thay thế, hash file thực, kích thước ảnh export (không tự coi là master), nhóm, bằng chứng hình, map/instance được tìm thấy. [review.json](review.json) là bản máy đọc của cùng hồ sơ.
- [evidence/](evidence/): 11 tấm ảnh kiểm 207 ảnh vật thể, 7 tấm thumbnail runtime chứa 194 mục Quái/Boss, 5 tấm xem frame đầu của 8 hướng của 41 atlas được kho sử dụng, và 1 tấm 6 nền × 4 climate swatch. Không phải đầy đủ tất cả frame của atlas, master gốc, hướng biến thể của công trình hay thử đặt thực tế. Không kết luận tất cả các mục còn lại đạt V3.
- 51 FieldMonsterDefs dùng CreatureArt placeholder → 102 ID; 10 Boss thế giới dùng Figure.human procedural; Gấu Đen (2 tier) là atlas hổ trắng ở cả 8 hướng. 114 C actor = 62 hình/loài độc lập; 41 C vật thể = 103 đợt thay thế hình cơ sở (actor còn phải vẽ các trạng thái và 8 hướng). 80 B actor có atlas run, chưa đủ trạng thái riêng. Sáu atlas khác không có ID trong kho 407 ở baseline.
- 41 C vật thể gồm sai góc trực quan nghiêm trọng, khối tường/cổng mẫu và 2 cảnh thuộc danh sách slab đã cấm. Mỗi mục có mô tả riêng. Các phán đoán C về hình học là **sàng lọc**, không phải phép đo tất cả cạnh; đèn đá tuyết có thêm một cạnh đo thủ công độc lập. Không ép cây, đá, mái dốc/vòm tự nhiên theo cạnh lưới. Không tự nhận 163 mục chưa đủ chứng cứ là A. A approved-for-runtime: 0.
- Quét 29 map được đăng ký, áp dữ liệu đóng gói MapEdits tại baseline, đếm cảnh vật và bãi/quái tham chiếu, mặt nền; không bao quát save cục bộ, map tự tạo, spawn động ngoài dữ liệu, hoặc cache trình duyệt. 85 ID C có tham chiếu tìm thấy, 70 chưa tìm thấy; không suy ra 70 ID này an toàn để xóa file. Cả 155 được giữ ID/file cho khả năng khôi phục. Không sửa map, số lượng quái, collider, overlay hoặc camera trong đợt này.
- Mục gnd:5 là ô khoảng trống/chặn có chức năng editor, D giữ chức năng, không phải hình vẽ thay thế.

## Chính sách đặt mới
Kho đầy đủ ME.fullCatalog() vẫn có 407 ID để tra cứu, mở save, đọc dữ liệu cũ; ME.catalog()/ME.availableCatalog() giới hạn 252 mục không C. Editor hiện số mục khả dụng theo bộ lọc cũ; số cách ly có trong hồ sơ này. Giữ nguyên cả mapedit.js và mapedit-ui.js. Cơ chế cách ly riêng asset-quarantine-v3.js chỉ lọc danh sách và ngăn tạo/nhân bản, không truy cập mạng/tài khoản/xuất bản. ME.place/ME.copy từ chối ID C, vẫn cho di chuyển/xóa/undo các instance cũ. Không coi 252 là đã đạt chuẩn hay làm mất đồ trên map. Các mục B/NOT_CHECKED cần duyệt tiếp trước khi cấp trạng thái đạt chuẩn. Việc khôi phục từ C cần có hình master, manifest đo thật, trạng thái QA và duyệt chủ game.

## Vẽ lại
Bắt đầu với `tl_den_da` (đèn đá tuyết gần chính diện, 56 instance trong Sơn Môn Côn Lôn). [Guide hình học 2:1](drafts/tl_den_da-geometry-guide.png) và [thông số dự kiến](drafts/tl_den_da-guide.json) được dựng trước; đây là thông số đề xuất, giữ kích thước hiển thị cũ xấp xỉ 54×113 px. [Đo cạnh cũ](evidence/tl_den_da-measured-old.png) cho thấy cạnh dưới mặt bệ ngang ~0°, khác trục ±26.565°. Dữ liệu chân và va chạm mới chỉ được đề xuất, chưa tích hợp. Các hình vẽ mới ở drafts, không đăng ký runtime trước khi đo/kiểm và duyệt.

Tiếp theo: ưu tiên family tường/cổng dùng nhiều bản đồ, kiến trúc sai rõ, prop sai góc, Gấu Đen sai loài rồi quái placeholder/Boss thế giới. Với từng asset, dựng guide, vẽ thử, đo từ hình thật, xuất alpha/master 3×, kiểm vùng chân/che và bản đồ chứa ID, duyệt rồi mới thay cùng ID hoặc migrate. Không thay hàng loạt bằng một ảnh hoặc xoay PNG.

**Bản vẽ thử 01:** [PNG gốc](drafts/tl_den_da-redraw-v1.png), [kết quả đo viền đáy](drafts/tl_den_da-redraw-v1-review.json), [ảnh đo](evidence/tl_den_da-redraw-v1-measured.jpg). Đã vẽ lại từ guide, hai mặt bên và mặt trên hiện rõ; PNG có alpha thật. Góc viền đáy vẫn chênh khoảng 2–3°; chưa đủ kiểm mốc, chưa đạt nghiệm thu, chưa thay file trong assets/town. Không coi bản nháp là tài nguyên hoàn chỉnh.
