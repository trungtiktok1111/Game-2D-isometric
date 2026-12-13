# Thanh Thạch Thôn — bản dựng thử để duyệt mặt bằng

**Map ID:** `lang_hoa_binh` (giữ ID cũ để bảo toàn bản lưu, nhiệm vụ và cổng). **Trạng thái:** khu mẫu kỹ thuật đang chơi được; **chưa duyệt mỹ thuật, chưa hoàn thành map**. Đây là thôn đầu tiên trong thứ tự làm lại thôn → trấn → huyện. Nhân vật tạo mới bắt đầu ở thôn; nhân vật đã lưu giữ map và tọa độ cũ nếu ô vẫn đi được, hoặc chuyển sang ô đi được gần đó khi bản vẽ mới chặn ô cũ.

## Hai bản xem sinh từ cùng dữ liệu chạy

- [Mặt bằng tọa độ](thanh-thach-thon-plan.png): phần lõi 96×96; đỏ = spawn, chấm vàng = NPC, viền vàng = footprint, xanh lam = suối, nâu = đường, nâu sáng = cầu.
- [Toàn cảnh isometric nháp](thanh-thach-thon-isometric-draft.png): phép chiếu 64×32 hiện hành, sprite WebP hiện có. Tỷ lệ và khoảng trống có thể đánh giá; đây **không** phải tranh vẽ cuối hoặc ảnh gameplay.
- Cả hai được dựng lại từ `js/data/thanh-thach.js` và map sau khi `js/data/wild.js` ghép vành bãi, bằng `python tools/render-thanh-thach-preview.py`. Khi đổi tọa độ, chạy lại lệnh này; không sửa trực tiếp hai ảnh.

## Địa lý và mặt bằng

Lõi thôn: 96×96 ô; trong game lõi đặt tại `(72,72)` của bản đồ 240×240. Tọa độ dưới đây thuộc **lõi**, trừ khi ghi là tọa độ chạy. `x` tăng theo một trục đất, `y` theo trục còn lại; trên ảnh isometric hai trục chiếu thành `(32,16)` và `(-32,16)` pixel mỗi ô.

| Khu/chức năng | Tọa độ lõi | Quy tắc |
| --- | --- | --- |
| Suối | `x=23..26, y=2..93`; nối tiếp ra vành bãi đến gần hai biên | Chặn đi; không thể băng qua dòng nước. |
| Cầu chính | `x=23..26, y=47..49` | Nền ván, rộng 3 ô; khớp đường chính. |
| Cầu ngõ nam | `x=23..26, y=69..70` | Rộng 2 ô, dẫn tới tuyến vòng khu dân cư. |
| Đường chính | `(3,47)` → `(92,47)`, rộng 3 ô | Lục Thủy Cốc → cầu → sân → hướng Đế Đô. |
| Sân sinh hoạt | `x=38..58, y=36..54` | Nền đất nện đi được; giữ trống quanh điểm xuất hiện. |
| Điểm tạo nhân vật | `(48,49)` = `(120,121)` khi chơi | Ở sân an toàn, không ở cổng/bãi quái. |
| Đình và thềm | nhà mẫu `(45,31)`; thềm `x=43..52,y=35` | Vị trí chức năng đã chốt, cần vẽ đình riêng cùng họ nhà tranh. |
| Giếng và cây đa | `(54,40)` và `(38,32)` | Chân có va chạm; giếng là tài nguyên tạm chờ duyệt. |
| Cụm nhà | bắc sân `y=15..34`; đông `x=62..88`; nam `y=57..80` | Nhà quay ra đường, chừa ô đứng tương tác; chưa có bộ cửa/hiên chuyên biệt. |
| Ruộng lúa | `x=53..84,y=79..88` và `x=30..40,y=81..89` | Khoảnh cố định theo khu canh tác, tránh lấn ngõ. |
| Lũy tre | tây suối, phía bắc và rìa đông | Cụm cây theo vùng, không trộn cây tuyết/sa mạc. |
| NPC | `(44,43)`, `(51,43)`, `(41,51)`, `(55,51)` | Rương, dịch vụ, rèn và thương nhân tiếp cận được từ sân. |

Vành bãi 72 ô quanh lõi hiện vẫn do hệ thống `wild.js` tạo. Phần này là **bản nháp kỹ thuật**: địa hình, đám cây và bãi quái chưa được duyệt từng phân khu. Suối đã nối qua vành, với cầu tại vòng đường phía bắc và nam; cần quy hoạch lại vành bãi và đoạn chuyển tiếp như chính khu thôn trước khi nghiệm thu cả map.

## Kết nối hiện hành

| Đầu trong lõi | Cổng ngoài khi chơi | Đích | Điều cần kiểm |
| --- | --- | --- | --- |
| Tây `(3,47)` | `(3,129)` | Lục Thủy Cốc `huongthuy` | Đi từ sân qua cầu chính đến cổng; chiều về vào đường dẫn. |
| Đông `(92,47)` | `(236,125)` | Sơn Hà Đế Đô `duongchau` | Đi từ sân qua trục đường chính; chiều về trở lại gần cổng ngoài. |

Các tọa độ cổng ngoài phụ thuộc mô hình ghép vành ở `wild.js`; thay đổi chúng phải thử cả hai chiều. Đường nội bộ kiểm: spawn → 4 NPC; spawn → hai cầu; spawn → hai cổng; spawn → các bãi quái; ô nước không đi được, ô cầu đi được. Map hiện chưa có cổng trực tiếp sang các thôn/trấn khác; không tự thêm một tuyến chưa duyệt vào địa đồ.

## Danh mục tài nguyên theo bối cảnh đồng bằng lúa nước

| Nhóm | Tài nguyên hiện đang đặt | Trạng thái trước nghiệm thu |
| --- | --- | --- |
| Nhà ở, kho, chuồng, cối, chòi | `dq_nha_tranh`, `dq_nha_vach_dat`, `dq_kho_lua`, `dq_chuong_trau`, `dq_coi_xay_lua`, `dq_choi_canh_ruong` | Dùng thử đúng khí hậu; ảnh nguồn nhỏ, cần xem nét và góc cạnh nhân vật ở zoom chơi. |
| Cây/rừng/ruộng | `dq_cay_da`, `dq_bui_tre`, `dq_khom_lua_chin` | Đúng bối cảnh; thiếu biến thể tán, bờ ruộng, lúa non và dải chuyển tiếp đất/ruộng. |
| Đạo cụ nông nghiệp | `dq_dong_rom`, `dq_xe_keo_thoc`, `dq_sap_phoi_lua`, `dq_bao_thoc`, `dq_bu_nhin`, `dq_coi_gia_gao` | Dùng thử; cần kiểm anchor/chân chặn và độ nét. |
| Đình, giếng | Nhà `dq_nha_vach_dat` làm mốc đình; `kt1_gieng_da` | **Tạm.** Cần vẽ đình, hiên, thềm, giếng cùng họ Thanh Thạch; giếng hiện chỉ là mẫu vật liệu trung tính. |
| Nền/chuyển tiếp | Nền grass/dirt/water/plank do engine tô màu | **Thiếu bộ tile vẽ tay:** cỏ–đất, đường–cỏ, các mép/góc bờ suối, mặt nước, đầu cầu, bờ ruộng và vệt mòn. |
| Cầu và rào | Chỉ nền plank, chưa có sprite cầu/lan can/đầu cầu; bộ `dq_cau_tre`, `dq_hang_rao_tre_thang` tồn tại nhưng chưa ráp đúng hai hướng | **Thiếu bộ cầu ráp được theo trục, đầu nối, góc/rào và lớp che.** Không đặt sprite cầu sai hướng chỉ để lấp khoảng trống. |
| NPC và rìa bãi quái | NPC dịch vụ hiện có; cây bãi từ bộ grass dùng chung | Cần duyệt góc NPC và tạo/kiểm bộ rìa đồng bằng theo bản thiết kế vành bãi. |

Các tài nguyên mới cần cùng phép chiếu 2:1, hai mặt nhìn thấy của nhà/cầu, ánh sáng, tỷ lệ, chân neo và footprint; đủ biến thể/cạnh/góc để ghép thành cảnh liên tục. Không dùng tài nguyên tuyết, sa mạc hoặc sơn môn để lấp chỗ thiếu. Trước khi coi map là hoàn thiện, vẽ bộ còn thiếu, tích hợp và duyệt ảnh gameplay thật với nhân vật, NPC, ngựa, va chạm và che khuất.

## Cổng duyệt

1. **Duyệt mặt bằng và mật độ:** xem hai ảnh trên; chỉnh lại vị trí suối, cầu, sân, cụm nhà, ruộng, tuyến sang Đế Đô/Lục Thủy và vị trí spawn theo ý chủ game.
2. **Duyệt bộ tài nguyên:** vẽ đủ phần thiếu đúng bối cảnh, đặc biệt nền/chuyển tiếp, đình, cầu/đầu cầu; xem mẫu cạnh nhân vật ở camera gameplay trước khi nhân rộng.
3. **Duyệt cảnh trong game:** ảnh/chơi thực, kiểm đường, tỷ lệ, nét, lớp mái/tán che người, NPC, ngựa và camera.
4. **Duyệt vành bãi + cổng hai chiều:** bố trí quái và kiểm toàn map 240×240, không chỉ lõi 96×96.
