# Võ Lâm Demo — Game 2D Isometric Kiếm Hiệp

Bản demo **single-player** chạy ngay trong trình duyệt, lấy cảm hứng từ bố cục và hệ thống của các MMORPG kiếm hiệp isometric (Võ Lâm Truyền Kỳ 2.0). Toàn bộ đồ họa là **hình khối/emoji tự vẽ bằng canvas**, không dùng asset của game gốc. Không cần server, không cần build.

## Quy chuẩn thiết kế và dựng map

Mọi map chơi mới hoặc map dựng lại phải theo [quy chuẩn dựng map 2.5D isometric đã được chủ game duyệt](docs/isometric-map-production-standard.md) và [chuẩn camera hiện tại](docs/isometric-camera-standard.md). Quy trình: duyệt mặt bằng lưới và bản xem isometric → dựng một khu mẫu tại camera gameplay → kiểm tỷ lệ, va chạm, che khuất và tuyến hai chiều → mở rộng từng map. Hai ảnh gameplay do chủ game cung cấp là chuẩn góc nhìn; ảnh toàn cảnh là tham chiếu bố cục. Chỉ báo map hoàn thành sau khi cảnh chạy trong game đạt tiêu chí trong tài liệu.

## Chơi thử

- **Mở trực tiếp:** double-click `index.html` (chạy được cả qua `file://`).
- **Hoặc chạy server tĩnh:** `python3 -m http.server 8000` rồi vào `http://localhost:8000`.
- **GitHub Pages:** bật Pages cho nhánh `main`, thư mục gốc.

Tiến trình (cấp, túi đồ, trang bị, tiền, kỹ năng, vị trí) tự lưu vào `localStorage` mỗi 10 giây. Nút **DEV** ở góc phải giúp xem nhanh mọi hệ thống: Lv60/99, thêm tiền, gọi Boss, mở Công thành, bộ đồ + ngựa, xóa dữ liệu.

## Điều khiển

| Phím / thao tác | Chức năng |
|---|---|
| Click trái | Di chuyển (tự tìm đường); click quái để chọn mục tiêu; click NPC để nói chuyện; click một hiệp khách để xem thông tin + trang bị |
| Click chữ trên màn hình | Dòng nhiệm vụ ở khung *Nhiệm vụ Theo Dấu* → tự đi tới nơi nhận/làm nhiệm vụ; **tên người trong chat** → bảng thông tin + trang bị; **thành viên tổ đội** → xem họ đang ở đâu |
| Chuột phải / `Esc` | Hủy di chuyển, đóng bảng trên cùng |
| `1`–`9` | Dùng kỹ năng ở thanh kỹ năng |
| `H` | Bật/tắt Tự động đánh (khi đang chạy Hành Trình thì dừng hẳn Hành Trình) |
| `L` | Bảng **Thông Thiên Lệnh** (dịch chuyển tức thời) |
| `F3` | Dùng **Hồi Thành Phù** |
| `U` | Bật/tắt **Tự Động Hành Trình** (người chơi tự làm mọi việc) |
| `Alt+Space` | Bật/tắt Tự động nhặt |
| `I` `C` `K` | Vật phẩm / Nhân vật / Kỹ năng |
| `J` `M` `B` `T` `G` | Trợ Thủ / Bản đồ đề xuất / Cửa hàng / Chợ / Bang hội |
| `P` | Bắt đầu chiến trường Tống – Kim |
| `Z` | Lên/xuống ngựa |
| `F1` `F2` | Uống Kim Sang Dược / Hồi Khí Tán |
| `Enter` | Gõ chat |

## Các hệ thống đã có

1. **Bản đồ isometric** 7 map (Sơn Hà Đế Đô … Hàn Ngọc Phong, Kim Sa Cổ Đạo, Xích Viêm Cốc), camera mượt, bản đồ nhỏ kiểu Võ Lâm (cửa sổ nhìn cảnh thật quanh người chơi, rộng gấp ~2,5 màn hình; nút ⛶ phóng khung gấp đôi để thấy gấp đôi), cổng chuyển map có thanh tiến trình, tìm đường A\* 8 hướng.
2. **HUD**: HP / MP / Thể lực / EXP, icon buff, đèn lồng, nhiệm vụ theo dõi, thông báo nổi.
3. **Chat nhiều tab** (Tổng Hợp / Mật / Tên / Bang hội / Môn phái / Khác), mỗi kênh có luật riêng: **Bang hội** cần vào bang, **Môn phái** cần có phái, **Mật** gõ `tên nội dung`, **Tên** gom tin nhắc đến bạn. Lệnh: `/w tên nội dung` nhắn riêng, `/r nội dung` trả lời người vừa nhắn, `@tên` nhắc tên, `/help`. Bot đọc tin và trả lời theo ngữ cảnh (hỏi boss, nơi luyện cấp theo cấp của bạn, tổ đội, mua bán, bang hội, cảm ơn, chào hỏi).
4. **Thanh kỹ năng + cây kỹ năng** 28 kỹ năng (mỗi môn phái có hiệu ứng ký hiệu riêng: Pháp Luân vàng, Thái Cực xoay, khí độc bong bóng, hoa sen nở, chùm ám khí) (4 vũ khí × 7 bậc), điểm kỹ năng, cooldown, kéo-thả.
5. **Auto-combat + auto-farm theo tọa độ**: tự chọn mục tiêu, tự nhặt, tự uống thuốc, đi qua tối đa 5 waypoint; bảng **Trợ Thủ Kiếm Hiệp** đủ tùy chọn.
6. **Quái vật có AI**: lang thang, aggro, đuổi, đánh, chết, rớt đồ, hồi sinh.
7. **Trang bị paper-doll, tooltip nhiều dòng, hệ ngũ hành** (Kim › Mộc › Thổ › Thủy › Hỏa › Kim: ×1.3 / ×0.7), độ bền (vũ khí hao 0,01/đòn ≈ vài giờ cày, báo chat khi còn 20% và khi hỏng — vũ khí hỏng mất hết chỉ số; **Thợ Rèn → "Sửa trang bị"** sửa toàn bộ với phí ≈10% giá món theo phần hao, bot Tự Động Hành Trình tự sửa ở thành). Trang bị theo 9 bậc cấp (Lv10 → Lv90) cho vũ khí, mũ, áo, giày, dây chuyền, nhẫn; **6 bộ 3 món** (Trấn Phái Lv20, Huyền Thiết Lv40, Long Vân Lv60, Hắc Long Lv70, Cửu Thiên Lv80, Thiên Mệnh Lv90) thưởng thêm khi mặc 2 và 3 món. **10 ô trang bị** (vũ khí, mũ, trang phục, thắt lưng, giày, hộ uyển, dây chuyền, ngọc bội, nhẫn trên, nhẫn dưới) + ngựa; thắt lưng / hộ uyển / ngọc bội có 5 bậc Lv1 → Lv80. **Kích hoạt ngũ hành**: mỗi món mang một hệ (định khi rơi ra) và 2 dòng thuộc tính ẩn; 20 mũi tên nối các ô, mũi tên A→B sáng khi hệ của A *sinh* ra hệ của B (Kim→Thủy→Mộc→Hỏa→Thổ→Kim) và mở 1 dòng ẩn của B. Tab **Ngũ Hành** trong bảng nhân vật vẽ sơ đồ ngũ giác, đếm số dòng đã sáng (n/20); tooltip ghi rõ dòng nào còn thiếu món gì hệ gì. Quái, boss, phó bản rơi đúng bậc; Phòng thủ giảm sát thương theo hiệu suất giảm dần (tối đa 80%); thuốc hồi một phần máu tối đa.
8. **Bản đồ đề xuất** theo mốc 10 cấp, tự đánh dấu mốc hiện tại.
9. **NPC hội thoại phân nhánh** và **thưởng mốc cấp** (Lv10 … Lv89).
10. **Boss thế giới** với thanh máu lớn, đòn AoE, chia thưởng theo đóng góp. Boss **giữ nguyên máu** khi bạn chết hoặc rời đi (hồi dần, sau 10 phút mới hồi đầy); đồng đội trong bang/đội thật sự chạy tới đánh cùng, đóng góp một phần nhỏ sát thương.
11. **Chợ + Cửa hàng + 3 loại tiền** (Ngân lượng / Xu / Kim Bính), rao bán, đánh giá, hủy bán, bot mua bán.
12. **Bang hội**: tên + chức danh trên đầu nhân vật, bot cùng bang, gia nhập / chuyển / rời bang (nhấn hai lần để xác nhận). **Điểm cống hiến** tăng khi giết quái, hạ boss, qua phó bản, chiến trường, nhiệm vụ ngày; đủ điểm thì thăng chức Bang Chúng → Đường Chủ → Trưởng Lão → Phó Bang, mỗi chức cộng % EXP và có **lương bang ngày** Ngân Lượng.
13. **Chiến trường Tống – Kim** (180 giây) là **bản đồ riêng `Thiên Môn Quan`** (ngoài thành nên dùng được kỹ năng; vào bằng phím `P` / Sứ Giả Chiến Trường, rời giữa chừng = bỏ cuộc, hết trận tự về Sơn Hà Đế Đô sau 8 giây; bấm bot địch để chọn đánh, kỹ năng và tự đánh đều trúng bot địch): phe Tống và Kim cân bằng quân số, **cướp cờ** bằng cách đứng đông hơn quanh cờ địch (thanh tiến độ trên cờ, cờ bị cướp nghỉ 20 giây), bị hạ thì nằm 5 giây rồi hồi sinh ở cờ nhà, tính **chiến công** (hạ địch, cướp cờ) để nhận thêm Ngân Lượng, EXP, rương và Huyền Tinh khi kết thúc.
14. **Cưỡi ngựa**: ô trang bị riêng, tăng tốc độ di chuyển.
15. **Tự Động Hành Trình** (phím `U`, bảng Trợ Thủ › tab *Hành Trình*): nhân vật tự chơi như người thật, đi bộ qua cổng giữa các bản đồ, tự bấm mọi việc. Chọn **mục tiêu**: *Tự do* (nhiệm vụ → phó bản → boss → luyện cấp ở bản đồ hợp cấp), *Chạy chuỗi nhiệm vụ*, *Cày một bản đồ*, *Săn một boss*, *Chạy phó bản*, *Chiến trường* — kèm **dừng khi đạt cấp N**. Các việc phụ bật/tắt riêng: nhận/làm/trả nhiệm vụ, về thành mua thuốc khi sắp hết, mặc đồ tốt nhất + mua đồ + bán đồ thừa + mở rương, học và xếp kỹ năng, vào môn phái, phó bản mỗi ngày, săn boss khi đủ mạnh, cường hóa/khảm/ghép ngọc (không vượt mức an toàn khi thiếu sách bảo hộ), ấp trứng thú cưng, quà ngày + mốc cấp + lương bang, chiến trường định kỳ, cưỡi ngựa khi đi xa, **dùng Thông Thiên Lệnh** (đi tức thì tới bản đồ cần đến, lệnh bài không hao; chưa có thì tự mua bằng Kim Bính) và **dùng Hồi Thành Phù** (về thành khi ở xa, không có lệnh bài thì tự giữ 3 phù). Việc vặt ở thành làm được ở bất kỳ thành nào, kể cả nơi phù đưa về. Có ngưỡng uống thuốc HP/MP, số thuốc mua, tiền giữ lại. An toàn: chết nhiều ở một nơi thì tránh nơi đó hoặc quay về *Tự do*, boss mà chết liên tiếp thì tạm bỏ, không bỏ boss giữa trận chỉ vì máu tụt nhẹ, kẹt không lên EXP thì đánh mọi quái còn sống. Bạn click / WASD thì Hành Trình tự nhường vài giây. Cấu hình được lưu theo nhân vật (luôn tắt khi mở lại game).
16. **Chữ bấm được**: nhấp dòng trong *Nhiệm vụ Theo Dấu* và nhân vật tự đi (qua cổng, nhiều bản đồ) tới Quan Sư để nhận/trả, hoặc tới đúng khu quái / trùm / bản đồ cần đến; tới nơi NPC thì tự mở hội thoại. Nhấp **tên người trong chat** hoặc click người trên bản đồ để mở bảng *Thông tin hiệp khách* (cấp, phe, bang, môn phái, chiến lực, vị trí cập nhật sống, trang bị; nút Đi tới / Nhắn riêng / Mời vào tổ đội). Trang bị của bot được suy ra ổn định từ tên + cấp. Mọi thao tác di chuyển tay hủy chuyến tự đi.
17. **Tổ đội thật** (tối đa 5 người): lập bằng nút *Mời vào tổ đội*, lệnh chat `/moi tên`, `/roi` (lần đầu tự gom bạn cùng bang/phe). Đồng đội đi theo qua mọi bản đồ (đến sau vài giây), **cùng đánh quái**: người chơi nhận **+10% EXP mỗi đồng đội ở gần (tối đa +40%)**, quái đồng đội hạ chia cho bạn 50% EXP, vẫn rơi đồ và **tính vào nhiệm vụ diệt quái đang làm**. Đồng đội không tụt quá 8 cấp so với bạn. Nhiệm vụ tổ đội ở Quan Sư (*Đồng Đội Trừ Hại* diệt 60 quái, *Cùng Hạ Trùm*, *Cùng Vượt Phó Bản*): làm lại mỗi ngày, thưởng nhân theo số người. Nhấp thành viên trong khung tổ đội để xem họ ở đâu (bản đồ nhỏ nhấp nháy chỉ chỗ). Tự Động Hành Trình cũng nhận/trả/làm nhiệm vụ tổ đội.
18. **Hồi Thành Phù, Rương Chứa Đồ, Thông Thiên Lệnh** (phím `F3` dùng phù, `L` mở bảng Thông Thiên Lệnh):
    - **Hồi Thành Phù** (Tạp Hóa, Ng.lượng, dùng một lần): về **thành trì gần nhất bạn giao dịch (mua/bán/đăng chợ) hoặc gửi đồ vào rương** — hiện chỉ có Sơn Hà Đế Đô là thành trì (`town:true` trong `js/data/maps.js`, thêm thành mới chỉ cần đặt cờ này). Không dùng được trong phó bản/chiến trường; phù chỉ mất khi đi thành công.
    - **Rương Chứa Đồ** (NPC ở Sơn Hà Đế Đô, 48 ô, lưu theo nhân vật, lưu game v3): khác túi ở chỗ **chỉ gửi/lấy được khi đứng gần điểm rương**; ở ngoài đồng thì không lấy ra được. Giữ nguyên độ bền/cường hóa/ngọc khảm. Mở rương rồi bấm món trong túi để gửi, bấm món trong rương để lấy.
    - **Thông Thiên Lệnh** (Tạp Hóa, 20 Kim Bính, không bán được): dùng **vô hạn lần**, dịch chuyển tức thời tới mọi bản đồ thường (thành trì ↔ vùng luyện cấp), chờ 3 giây giữa hai lần. Bản đồ có điều kiện (`req: {level, sect}` trên bản đồ; phó bản theo luật riêng: cấp 20 + 3 lượt/ngày) thì ngoài lệnh bài vẫn phải đủ điều kiện, bảng hiện rõ lý do khóa. Chiến trường chỉ vào qua sự kiện. Online: máy chủ nhận `travel {to, via:'tele'}` (kiểm cấp bản đồ, giới hạn tần suất, không dịch chuyển ra khỏi phó bản); việc *có* lệnh bài/phù trong túi do bản lưu của khách quyết định nên máy chủ chưa kiểm chứng được.

Ngoài ra:

- **Hoạt ảnh 8 hướng** (đứng / đi / đánh / bị đánh / chết) cho người chơi, bot, NPC **và mọi loại quái** (heo, sói, gấu mèo, hổ, rắn, mộc nhân đều có mặt trước / hông / chéo / lưng; nhân vật và quái tự quay mặt về đối thủ khi đánh); trang phục đổi theo trang bị (kiếm / đao / côn / quyền, mũ, vai giáp, ngọc bội, **đai áo theo màu giáp, giày theo bậc cấp, nhẫn theo phẩm** vẽ chồng lên cả nhân vật sprite, ánh sáng ngũ hành).
- **10 môn phái** (Thiếu Lâm, Võ Đang, Cái Bang, Nga Mi, Đường Môn, Ngũ Độc, Minh Giáo, Hoa Sơn, Côn Lôn, Cổ Mộ; mỗi phái một họ nhân vật, một hệ ngũ hành, hiệu ứng chiêu riêng và một sơn môn chỉ đệ tử vào được). **Chưởng Môn trong sơn môn** của phái mình: báo tiến độ tuyệt kỹ, giao/nhận **Môn Phái Hàng Ngày** (cùng nhiệm vụ với Quan Sư), **Truyền công** (Sư Môn Chân Khí +12% công/thủ 30 phút, giá theo cấp) và **Bảo Khố** bán thuốc giá môn phái (70%); ở Sơn Hà Đế Đô thì vẫn là nơi chọn/đổi phái: gặp Chưởng Môn ở Sơn Hà Đế Đô từ cấp 10, mỗi phái có nội công riêng và 5 tuyệt kỹ (lan tỏa, gây choáng, trúng độc, hồi máu, tăng công/thủ). Đổi phái tốn 10.000 Ngân Lượng và mất kỹ năng phái cũ (được hoàn điểm).
- **Nhiệm vụ khám phá**: *Dạo Quanh Thôn Xóm* (cấp 5, ghé 5 thôn; thưởng Hồi Thành Phù) → *Du Lãm Tứ Đại Thành* (cấp 15, ghé 4 đại thành; thưởng **Thông Thiên Lệnh**) và mỗi phái có *Về Thăm Sơn Môn* (cấp 10). Mục tiêu hiện trên bảng nhiệm vụ, bấm để tự đi tới nơi chưa ghé. Auto chỉ nhận các nhiệm vụ này khi có Thông Thiên Lệnh và dư 5 cấp (đi bộ qua vùng quái mạnh quá nguy hiểm).
- **Điểm tiềm năng & kỹ năng** (`js/stats.js`): mỗi cấp +5 điểm tiềm năng cộng vào *Sức mạnh* (sát thương), *Thân pháp* (chí mạng, chính xác), *Sinh lực* (máu tối đa), *Nội lực* (nội lực tối đa + sát thương chiêu thức). Cùng một điểm cho hiệu quả khác nhau theo phái (hệ số `affinity` trong `data/sects.js`: Thiếu Lâm nhân máu, Nga Mi nhân nội lực, Đường Môn nhân thân pháp…); có nút *Gợi ý theo phái* và *Tẩy điểm*. Điểm kỹ năng chỉ cộng vào võ công môn phái; bốn võ công cơ bản học sẵn. Mỗi phái 8 kỹ năng (Lv10…80) với cơ chế riêng: choáng, diện rộng, độc, hồi máu, **khiên, hút máu, nhiều đòn, chí mạng, kết liễu, hồi nội lực** (không hai phái trùng bộ cơ chế). Lưu game v4 (nhân vật cũ được cấp bù điểm tiềm năng).
- **Tỉ lệ & bãi quái**: công trình được phóng theo cỡ nhân vật (nhà cao ~3 người, nền chiếm ô theo cỡ đã phóng; `G.Places.scaleOf`), nhà lật ngang để mặt tiền quay ra đường/quảng trường (`FACE` trong `data/places.js`). Mỗi thôn, thành và sơn môn nằm **giữa một bản đồ rộng 240–290 ô, vành ngoài là bãi săn quái bao quanh** (như Võ Lâm Truyền Kỳ): khu dân cư là khu an toàn theo vùng (`safeZone`, `G.Map.safeAt`; trong đó không đánh được và quái không đuổi vào), bước ra cổng là bãi quái với đường mòn, ao hồ, rừng; **mỗi loại nơi có bãi quái riêng, toàn quái mới** (`data/field-monsters.js`: 51 loài **không trùng loài nào đã có trong game** (ếch, cóc, cua, rết, bọ ngựa, ve sầu, chuồn chuồn, kiến, dơi, cú, quạ, diều hâu, hạc, phượng, thằn lằn, cá sấu, mộc tinh, ma trơi, kỳ lân…; một test chặn tên trùng các giống cũ như sói, hổ, rắn, nhện…), **hình dáng do code tự vẽ** trong `js/creature-art.js` — 18 khung thân (thú bốn chân, vượn, rắn, sâu, nhện, bọ cạp, rùa, người, hồn lửa, kiếm, chim, dơi, côn trùng, ếch, cua, rết, thằn lằn, cây), mỗi loài một bảng `LOOKS` (màu, cỡ, họa tiết), đủ 8 hướng × 4 khung chạy; **chỉ là hình tạm để bạn vẽ tay lại**: vẽ atlas 640×1280 (4 cột × 8 hàng theo thứ tự Đ, ĐN, N, TN, T, TB, B, ĐB, ô 160×160, chân đặt ở (80,144)) lưu thành `assets/animals/<id>_run.webp` rồi thêm id vào `G.Data.PaintedAnimals` là game dùng ảnh vẽ tay thay hình code; mở `tools/creature-sheet.html` để xem cả 51 loài và tải PNG mẫu từng loài): thôn chỉ Lv1–9 và càng xa thôn càng cao (tối đa 9), thành chỉ Lv10–19 càng xa càng cao (tối đa 19), sơn môn Lv10–90 chia **tám khu vực đồng tâm** (Ngoại Viên → Tuyệt Đỉnh Cấm Địa, mỗi khu một dải mười cấp, `G.Map.areaAt`, tên khu hiện trên bản đồ nhỏ) dùng cho nhiệm vụ môn phái (`data/fields.js` + `data/wild.js`), cổng sang nơi khác ở mép ngoài. Sáu bản đồ quái cũ (Lục Thủy → Xích Viêm Cốc) dựng lại 160–224 ô để nhiều người cùng luyện không tranh quái. Hồi Thành Phù dùng được cả khi đang ở bãi quái của chính bản đồ đó (về lại giữa khu an toàn).
- **Cân bằng quái (máu, sát thương, EXP, đồ rơi)** — `js/data/balance.js`, không còn là con số gõ tay: chỉ số mọi quái/trùm được **suy ra từ một "người chơi tham chiếu"** (bảng `REF`: dps duy trì, máu, thủ ở mỗi 5 cấp, trang bị trễ 5 cấp, đủ kỹ năng phái, uống thuốc ở 50% máu) và các mục tiêu thiết kế: hạ một con quái cùng cấp mất **3 + 0,03·L giây** (3 giây ở Lv1 → ~5,7 giây ở Lv90) với người chơi chuẩn (người cộng điểm/trang bị kém chậm gấp ~2; test chặn: Lv99 cầm Kiếm Gỗ + kỹ năng bậc 5–8 vẫn hạ quái Lv82 trong ≤9 giây, kể cả xúm 4 con), **mất ~6% máu** mỗi con (bãi quái đông, hay xúm 3–5 con), cần **6 + 1,7·L con** để lên cấp (EXP/con = EXP cần ÷ số con), nên Lv10 ≈ 15 phút, Lv30 ≈ 1,5–2 giờ, Lv60 ≈ 6–9 giờ, Lv90 ≈ 17 giờ cày. Chênh cấp có hệ quả thật (`expMult`, `dmgInMult`, `accGap`): quái cao hơn 5 cấp đánh đau hơn và khó trúng hơn, quái thấp hơn 5/10/15/20 cấp chỉ còn 70/30/10/5% EXP; người chơi cao cấp hơn quái đánh mạnh thêm 2%/cấp (tối đa ×1,5) và nhận ít sát thương hơn (−4%/cấp, tối thiểu ×0,3). **Trang bị thường (không thuộc bộ) từ Lv10 đều mua được bằng lượng ở Tạp Hóa** (tab Trang Bị; giá ≈ 100/200/400 lần lượng thu mỗi con quái cùng cấp ở Lv10–39/40–69/70+), nên người nhiều tiền không bị kẹt vì không rơi đúng món; bộ trang bị chỉ do trùm rơi. Trùm đánh mất ~150 + 1,5·L giây cho một người, đánh quần ×1,5 sát thương; phó bản dùng cùng công thức (đợt ×0,8 máu, trùm ×0,3). **Đồ rơi**: quái và trùm **không rơi thuốc** (thuốc mua ở cửa hàng bằng lượng; test chặn tiền thuốc mỗi con quá 30% tiền thu được, đầu game 50%), chỉ rơi trang bị, nguyên liệu, ngọc, rương: mỗi quái (mọi cấp) có tối đa 5 món trang bị (đúng cấp 1,2–1,5%, cao hơn ~0,6 lần) xoay vòng để mọi món đều có nguồn, Huyền Tinh/Mảnh Sách Rèn/Ngọc/rương tăng theo cấp, trùm rơi trọn bộ phái 20%. **Hồi sinh** (`RESPAWN_MOB`, `RESPAWN_BOSS` trong `balance.js`): quái thường luôn **15 giây** bất kể cấp; trùm **10 phút**, hồi xong máu đầy ở **chỗ ngẫu nhiên** (ô đi được, ngoài khu an toàn, cách cổng ≥8 ô, có đường tới từ điểm đến) và báo hướng trong chat; chết rồi thoát/vào lại bản đồ không làm trùm sống lại sớm; chỉ đường nhiệm vụ trỏ tới chỗ trùm đang đứng. EXP/lượng một kill trùm chỉ trả gấp 2 lần một phút cày (phần thưởng chính là đồ rơi). 10 phái được cân dps về cùng mức (`SECT`: Thiếu Lâm/Cái Bang được tăng, Cổ Mộ giảm). Hiệu chỉnh lại sau khi đổi kỹ năng/chỉ số: `node tools/balance-report.js` (xem bảng) hoặc `node tools/balance-report.js --calibrate` (ghi lại `REF`/`SECT`); `tests/balance.test.js` đo bằng chính mã chiến đấu (`tests/sim/balance.js`) và chặn lệch quá khỏi mục tiêu. EXP nhiệm vụ chính ≈ 0,8 cấp (đánh trùm ≈ 1,2 cấp); Auto chỉ đi săn vật phẩm nhiệm vụ ở loài vừa sức.
- **Lò rèn** (Thợ Rèn ở Sơn Hà Đế Đô): cường hóa trang bị +1…+10 (tỉ lệ giảm dần, từ +5 thất bại sẽ tụt cấp trừ khi dùng Mảnh Sách Rèn bảo hộ), khảm 1 ngọc/món (5 loại × 3 cấp: sát thương, phòng thủ, sinh lực, nội lực, chính xác), ghép 3 ngọc thành 1 viên cấp cao hơn. Ngọc rơi từ quái cấp 5+; Kim Bính mua ngọc sơ cấp.
- **Thú cưng** (phím O): ấp Trứng Thú Cưng (Kim Bính ở Chưởng Quầy, hoặc boss rơi) ra 1 trong 5 loài; thú đi theo, tự đánh mục tiêu của bạn, nhận nửa EXP quái và tăng sát thương/sinh lực cho chủ theo cấp.
- **Thành tựu & xếp hạng** (phím Y): 21 thành tựu (quái, boss, cấp độ, cường hóa, ngọc, thú cưng, môn phái, nhiệm vụ, bản đồ, tài sản) tự trao thưởng; bảng xếp hạng Cấp độ / Lực chiến so với các cao thủ giả lập.
- **Phó bản U Minh Quật** (Quản Phó Bản ở Sơn Hà Đế Đô, từ cấp 20, 3 lượt/ngày): 3 đợt quái rồi trùm, giới hạn 10 phút, quái co giãn theo cấp bạn; thưởng EXP, Ngân Lượng, Rương Hồng Ảnh, Huyền Tinh, Ngọc, có thể có Trứng Thú Cưng. Có HUD đếm đợt/thời gian và lưu thời gian vượt nhanh nhất.
- **Tạo nhân vật** khi chơi mới: đặt tên (2-12 ký tự), 3 kiểu tóc, màu tóc/áo/da, chọn phe Tống hoặc Kim, xem trước xoay 8 hướng.
- **Điều khiển**: WASD hoặc mũi tên để đi bộ (8 hướng), cần ảo cảm ứng trên điện thoại/máy tính bảng, và phím tắt tùy chỉnh trong Hệ thống (⚙). Phím mặc định của Trợ Thủ đổi từ A sang J để nhường cho WASD.
- **Lưu trữ**: file lưu có số phiên bản (v2) và tự nâng cấp từ v1; Hệ thống có Xuất/Nhập mã sao lưu một dòng. Thêm `#quick` vào URL để bỏ qua màn tạo nhân vật.
- **Nhiệm vụ ngày** (`js/daily.js`): ba ô mỗi ngày — *Việc dân sinh* (d_1), *Việc giang hồ* (d_2), *Việc môn phái* (d_3, ở Chưởng Môn hoặc Quan Sư) — và dạng đổi theo vòng quay từng ngày: săn một loài chỉ định, thu thập vật phẩm, đưa thư (đi qua hai nơi), dẹp hai loài, thảo phạt boss, rèn luyện ở khu vực hợp cấp trong bãi săn môn phái. Cùng ngày + cùng cấp thì ai cũng nhận giống nhau; nhận rồi thì nhiệm vụ được chụp lại nên không đổi giữa chừng (qua ngày, lên cấp, lưu/nạp). Thưởng theo cấp.
- **Chuỗi nhiệm vụ 19 bước** từ Heo Trắng đến Hỏa Long Đế (nhận ở Quan Sư tại Sơn Hà Đế Đô: diệt quái, thu thập, đến bản đồ, nhập môn, hạ boss) cùng 2 nhiệm vụ ngày; tiến độ hiện ở khung Nhiệm vụ và được lưu.
- **Nội dung Lv70–99:** Kim Sa Cổ Đạo (Lv70–80, boss Sa Mạc Vương) và Xích Viêm Cốc (Lv80–90, boss Hỏa Long Đế), 8 loại quái mới, chuỗi nhiệm vụ kéo dài đến q19, mốc thưởng Lv99. Bộ Hắc Long/Cửu Thiên/Thiên Mệnh rơi từ 3 boss cuối.
- **Tự rã trang bị thông minh** (Trợ Thủ): chỉ rã món không dùng được, giữ món mạnh hơn món đang mặc và mọi món thuộc bộ.
- **7 bản đồ, 21 loại quái, 5 boss**: thêm Thúy Vân Sơn và Hàn Ngọc Phong (chủ đề tuyết), mỗi nơi có boss riêng.
- **17 chiêu thức** với tư thế riêng: chém, chém ngược, đâm, bổ, liên hoàn, xoay, nhảy chém (đao); đấm, đấm kép, chưởng hai tay, móc, liên quyền (quyền); quét, bổ, xoay côn (côn); phát khí, vận công, tụ khí (nội công). Mỗi kỹ năng dùng chiêu theo loại và cấp; đánh thường là chuỗi 3 đòn theo vũ khí đang cầm. Quái có đòn riêng: húc, cắn, vồ, quặp, mổ rắn, boss bổ / xoay / nhảy đập đất. Tên kỹ năng hiện trên đầu khi tung chiêu.
- **Hiệu ứng kỹ năng** theo loại vũ khí và hệ ngũ hành (kiếm khí, chưởng ấn, côn quét, hào quang), hạt, rung màn hình khi bạo kích / boss, hiệu ứng lên cấp.
- **Âm thanh và nhạc nền** tạo bằng Web Audio (không dùng tệp âm thanh): tiếng đánh, kỹ năng theo hệ, nhặt đồ, lên cấp, cổng dịch chuyển… và nhạc ngũ cung riêng cho thành / dã ngoại / boss. Chỉnh âm lượng ở bảng Hệ thống hoặc nút 🔊 trên HUD.
- **Sơn Hà Xã Tắc**: phím M mở địa đồ người chơi đã duyệt, hiển thị D01–D11 từ Sơn Hà Đế Đô, 10 tông môn và trạng thái cổng thực tế. Chín nhánh có map chơi và cổng hai chiều trực tiếp; **D03 Cửu Long Trấn và D09 Thanh Long Thành** chỉ là quy hoạch, chưa có map hoặc cổng. 52 bãi quái ghi trên ảnh cũng là quy hoạch; sáu vùng quái cũ và các vành săn đã có cảnh chơi riêng. Đường sáng chỉ vẽ khi cổng đi lại có ở cả hai đầu; đường đứt là kế hoạch.

- **Bản đồ chơi dựng từ tài nguyên (không dùng tranh toàn cảnh làm cảnh chơi)**: 2 thôn, 1 trấn, 2 huyện 96×96 (Thanh Thạch Thôn, Lạc Nhật Thôn, Thanh Khê Trấn, Thanh Vân Huyện, Lâm Giang Huyện), 4 thành lớn 144×144 (Phượng Hoàng Thành, Bạch Hổ Thành, Huyền Vũ Thành, Chu Tước Thành), Sơn Hà Đế Đô 50×50 và 10 sơn môn 120×100. Mỗi nơi được **sinh bằng mã** (`js/data/places.js` + `world.js`): đường, nước, cầu, quảng trường, nhà, cây… đặt theo vật cản thật; nền vẽ bằng tile của game. Mỗi khu dân cư và sơn môn đều có Rương Chứa Đồ, Chưởng Quầy, Thợ Rèn, Thương Nhân.

| Map hiện có trước khi đổi tên | Tên Sơn Hà Xã Tắc | Mã map giữ nguyên |
| --- | --- | --- |
| An Hòa Thôn | Thanh Thạch Thôn | `lang_hoa_binh` |
| Ngư Giang Thôn | Lâm Giang Huyện | `lang_ngu_ben` |
| Trúc Diêu Thôn | Thanh Khê Trấn | `lang_truc_lam` |
| Tuyết Lĩnh Huyện | Thanh Vân Huyện | `lang_tuyet_linh` |
| Sa Tuyền Huyện | Lạc Nhật Thôn | `lang_oc_dao` |
| Cẩm Tú Thành | Phượng Hoàng Thành | `thanh_do` |
| Long Hưng Thành | Huyền Vũ Thành | `bien_kinh` |
| Thủy Nguyệt Thành | Chu Tước Thành | `lam_an` |
| Phong Lăng Thành | Bạch Hổ Thành | `phuong_tuong` |
| Lạc Hà Thành | Sơn Hà Đế Đô | `duongchau` |

Sáu map quái Lục Thủy Cốc, Thương Lãng Thảo Nguyên, Thúy Vân Sơn, Hàn Ngọc Phong, Kim Sa Cổ Đạo và Xích Viêm Cốc giữ tên hiện có. Cửu Long Trấn và Thanh Long Thành mới có tên trong quy hoạch, chưa có map chạy.

- **Mặt bằng thôn, trấn và huyện hiện tại**: cổng phía tây → đường chính thẳng vào sân đình giữa khu dân cư (đình ở phía bắc sân, quay mặt nam; thềm đá, giếng, cây đa, ao, quầy hàng quanh sân); vòng ngõ ôm sân, nhà xếp thành hàng thẳng, chân nhà chạm ngõ, tất cả cùng quay mặt về nam (`Place.row`); sau nhà là vườn, phía nam là ruộng, ngoài cùng là lũy cây. Thành và sơn môn sẽ theo quy tắc riêng ở bước sau.
- 22 bot đi lại, chat và chiến đấu để tạo cảm giác đông người, **đúng cấp theo từng bản đồ** (khoảng cấp quái ±3), cùng quà đăng nhập 7 ngày.

## Chế độ online (máy chủ riêng)

Bản chơi đơn ở trên vẫn chạy như cũ (GitHub Pages, `file://`). Khi trang được phát **từ máy chủ game**, nó tự chuyển sang online: không còn "tiếp tục / chơi mới" mà là **tài khoản → chọn nhân vật (tối đa 3) → vào thế giới chung**.

```bash
cd server && npm install && npm start      # http://localhost:8080  (PORT, DATA=đường dẫn db.json, TRUST_PROXY=1 khi đứng sau proxy)
node server/test/run.js                    # kiểm thử máy chủ bằng WebSocket thật (tests/server.test.js chạy cùng node tests/run.js)
node tests/e2e/online.js                   # hai trình duyệt thật cùng vào một máy chủ thật
```

- **Máy chủ** (`server/`): `hub.js` là lõi đồng bộ, không biết mạng (kiểm thử bằng ổ cắm giả + đồng hồ giả); `index.js` phát tệp tĩnh theo danh sách cho phép (không bao giờ phát `server/`, `tests/`, `.git`) và mở WebSocket `/ws`; dữ liệu lưu `server/data/db.json` (ghi nguyên tử).
- **Giao thức**: JSON, yêu cầu `{type, id, ...}` → `{type:'res', id, ok, err|dữ liệu}`; máy chủ đẩy `join/leave/snap/chat/kicked/correct`. Trường mã nhân vật là `char`.
- **Đã có**: đăng ký/đăng nhập (scrypt, khóa tài khoản 1 phút sau 5 lần sai, một phiên mỗi tài khoản), tên nhân vật duy nhất toàn máy chủ, thế giới chung (thấy người chơi khác di chuyển, vùng quan tâm 40 ô, 5 lần/giây), chuyển bản đồ phải qua cổng (máy chủ kiểm tra), phụ bản riêng, chat Tổng hợp / Khu vực / Mật (có giới hạn tốc độ, lọc ký tự), lưu tiến trình lên máy chủ, giới hạn tốc độ và chống flood.
- **Chống gian lận hiện có**: vị trí do client gửi nhưng máy chủ kiểm tra tốc độ tối đa và ô đi được, sai thì kéo về và đá khỏi game nếu lặp lại; không tin tên/ngoại hình/chat/bản lưu từ client.
- **Chưa làm (nói thẳng)**: chiến đấu, quái, rơi đồ, túi đồ, tiền vẫn do **client** quyết định và chỉ được lưu lên máy chủ (client có thể sửa bản lưu của chính mình); quái/boss mỗi người thấy riêng; Tống–Kim cần nhiều người thật nên đang khóa ở bản online; bang hội/tổ đội/bạn bè/giao dịch giữa người chơi chưa có; chưa có chọn máy chủ, quản trị viên. Muốn chống gian lận thật sự phải chuyển dần chiến đấu và vật phẩm sang máy chủ.

## Thêm hình cho thế giới

Chỉ dùng hình nguyên (không cắt rời, không dùng tranh toàn cảnh/nền tile của gói). `tools/town_art.json` khai báo `id → [gói, tên tệp, bề rộng px hoặc 'x0.5', loại b/s/w/f/t/p]`; chạy `python3 -I tools/pack_town_art.py <thư mục gói đã giải nén>` để cắt viền trong suốt, đổi cỡ, ghi `assets/town/<id>.webp` và `js/data/props.js`. Rồi dùng id đó trong `js/data/world.js`.

## Cấu trúc

```
index.html          khung trang, nạp script bằng <script> thường (không ES module)
css/ui.css          toàn bộ giao diện HUD và panel
js/core.js          Events, Util, Const, Data
js/data/            dữ liệu tĩnh: items, skills, monsters, maps
js/map.js           tile map, camera, A*, minimap
js/entities.js      Player, Monster, Bot
js/combat.js        tính sát thương, ngũ hành, auto-combat, auto-farm
js/skills.js        học/gán/dùng kỹ năng, cooldown
js/inventory.js     túi, trang bị, tooltip, ngựa
js/economy.js       tiền tệ, cửa hàng, chợ
js/save.js          lưu/đọc localStorage (chịu được dữ liệu hỏng)
js/sects.js         môn phái: gia nhập / đổi phái, nội công
js/forge.js         lò rèn: cường hóa, khảm ngọc, ghép ngọc
js/pets.js          thú cưng: ấp trứng, đi theo, đòn phối hợp, cộng chỉ số
js/achievements.js  thành tựu: thống kê, mở khóa, thưởng
js/rank.js          lực chiến và bảng xếp hạng
js/dungeon.js       phó bản: lượt/ngày, đợt quái, trùm, thưởng
js/input.js         phím tắt tùy chỉnh, WASD, cần cảm ứng (logic)
js/touch.js         cần ảo trên thiết bị cảm ứng (DOM)
js/create.js        tạo nhân vật: kiểm tra tên/ngoại hình
js/createui.js      màn hình tạo nhân vật
js/quests.js        nhiệm vụ: nhận / tiến độ / trả
js/daily.js         nhiệm vụ ngày: ba ô, sáu dạng, đổi mỗi ngày
js/stats.js         điểm tiềm năng: 4 chỉ số, hệ số theo phái
js/chat.js guild.js dialogue.js bossfight.js pvp.js
js/anim.js figure.js hoạt ảnh: hướng, máy trạng thái, trang phục, vẽ người / quái
js/sprites.js data/sprites.js nhân vật hoạt ảnh sprite 8 hướng cho 17 hình tượng (10 phái × nam/nữ): atlas WebP `assets/sprites/<skin>_{idle,attack,death}.webp` + cảnh chạy thật 8 hướng × 10 khung cho cả 17 hình tượng (`<skin>_run.webp`; Thiếu Lâm giữ `thieulam_run.png`). Chọn lúc tạo nhân vật; bot trong thành cũng dùng. Ảnh tải lười theo trạng thái, chưa tải xong thì tạm dùng khung đứng yên / thân vẽ bằng code
tools/build_sprites.py matte.py cắt 8 ảnh chạy AI → atlas + js/data/sprites.js (`python3 tools/build_sprites.py SRC_DIR OUT_PNG OUT_JS`)
tools/build_characters.py charpack.py đóng gói bộ 17 nhân vật (idle/attack/death 12 khung) thành atlas: làm sạch viền, thu nhỏ, xếp 8 hướng (`python3 tools/build_characters.py PACK_DIR OUT_DIR js/data/sprites.js`). Bộ clip chạy cũ không dùng vì nhãn hướng sai (chạy giả = khung đứng yên + nhún/nghiêng, vẫn là dự phòng khi thiếu atlas)
tools/build_run.py gỡ nền xám/sương, chuẩn hóa cỡ & chân từng khung, xếp cảnh chạy 8 hướng cho 16 nhân vật (`python3 tools/build_run.py RUN_DIR OUT_DIR js/data/sprites.js`). Nhãn hướng đo bằng mắt: dir0=E dir1=SE dir3=S dir4=SW dir5=W dir6=NW dir7=N, bỏ dir2; bộ clip không có NE nên NE = lật gương NW
js/render.js        vẽ thực thể, cánh hoa
js/fx.js            hiệu ứng kỹ năng, hạt, rung màn hình
js/audio.js         SFX + nhạc nền thủ tục (Web Audio)
js/hud.js panels.js panels-world.js   giao diện
js/main.js          vòng lặp, input, chuyển map, Debug
js/auto.js          Tự Động Hành Trình: kế hoạch mục tiêu, đi giữa các bản đồ, việc vặt ở thành, an toàn
js/nav.js           bấm-để-đi: tìm đích của nhiệm vụ / người, tự đi qua cổng nhiều bản đồ, mở hội thoại NPC khi tới
js/charinfo.js      hồ sơ nhân vật: cấp, bang, môn phái, vị trí, trang bị (bot sinh ổn định từ tên + cấp)
js/travel.js chest.js panels-travel.js   Hồi Thành Phù, Thông Thiên Lệnh, điều kiện vào bản đồ; Rương Chứa Đồ + hai bảng giao diện
js/party.js         tổ đội thật: đồng đội đi theo, đánh quái, chia EXP, nhiệm vụ tổ đội
js/net.js online.js loginui.js   online: kết nối WebSocket, người chơi thật + chat qua máy chủ, màn đăng nhập/chọn nhân vật
server/             máy chủ online (Node + ws): hub.js, store.js, auth.js, index.js
tests/              test đơn vị Node (không cần cài gì) + tests/e2e/smoke.js (Playwright) + tests/sim/ (mô phỏng người chơi tự động)
docs/               thiết kế, kế hoạch, ảnh chụp màn hình
```

## Kiểm thử

```bash
node tests/run.js          # test đơn vị, chỉ cần Node
node tests/e2e/smoke.js    # smoke test trình duyệt, cần Playwright + Chromium
node tests/e2e/travel-chest.js # Hồi Thành Phù, rương gửi/lấy, bảng Thông Thiên Lệnh
node tests/e2e/hud-hide.js # ẩn/hiện khung chat, tổ đội, nhiệm vụ, bản đồ nhỏ; nhớ trạng thái
node tests/sim/run.js 6 70 1   # G.Auto chơi một mình (không giao diện) đi hết hành trình (Lv99 sau ~4–5 giờ chơi): [giờ] [cấp dừng] [seed] → nhịp lên cấp, số lần chết, nhiệm vụ, trang bị, chỗ kẹt
```

## Ghi chú

- Dự án chỉ mang tính học tập/demo; bản chơi đơn không cần mạng (bản online cần tự chạy máy chủ), không có thanh toán thật (Kim Bính chỉ là số ảo).
- Mọi tên kỹ năng, vật phẩm, quái vật đều tự đặt, không dùng asset hay âm thanh có bản quyền.

- **Đánh thường có sàn sát thương**: đòn đánh thường (không kỹ năng) của người chơi vào quái tối thiểu bằng 30% sức đánh của người chơi chuẩn cùng cấp (`Balance.basicFloor`), nên đánh tay / hết nội lực / cộng điểm kém vẫn hạ quái cùng cấp trong ~12 s (Lv88), không còn ~3 phút/con; dùng kỹ năng vẫn nhanh gấp 2–3 lần.
- **Tự Động Hành Trình chỉ vào đúng môn phái đã chọn lúc tạo nhân vật** (bỏ ô chọn phái khác); bảng Trợ Thủ không bị dựng lại khi đang mở hộp chọn/đang nhập số (sự kiện nền như nhặt đồ, đổi ví không làm đóng hộp chọn).

## Hiệu ứng trạng thái (`js/status.js`, `js/data/skillfx.js`)
- **10 hiệu ứng** dùng chung cho người chơi, quái và boss: 💫 choáng, ❄️ đóng băng (đứng yên + chịu thêm 15% sát thương), 🐌 làm chậm (đi chậm và đánh chậm), ⛓️ trói chân (không đi được nhưng vẫn đánh), 🤐 câm lặng (người chơi không dùng được kỹ năng; boss không dùng được chiêu đặc biệt), ☠️ trúng độc, 🔥 thiêu đốt, 🩸 chảy máu (cộng dồn tối đa 3 lần), 💔 phá giáp (chịu thêm sát thương), ⬇️ suy nhược (đánh yếu đi). Thêm **đẩy lùi / kéo** mục tiêu, **giải trừ hiệu ứng xấu**, **phản sát thương** và **né tránh** (chiêu cường hóa).
- **Kỹ năng môn phái**: Côn Lôn đóng băng + làm chậm, Minh Giáo thiêu đốt, Hoa Sơn chảy máu + phá giáp, Đường Môn trói chân + chảy máu, Cái Bang đẩy lùi + làm chậm, Thiếu Lâm phá giáp + đẩy lùi + phản chấn, Võ Đang làm chậm + kéo + né, Nga Mi suy nhược + trói chân + giải trừ, Ngũ Độc suy nhược + làm chậm + câm lặng, Cổ Mộ câm lặng + chảy máu + giải trừ. Tooltip kỹ năng liệt kê hiệu ứng.
- **Quái gây hiệu ứng lên người chơi theo hệ** (xác suất mỗi đòn trúng): Kim → chảy máu, Mộc → độc, Thủy → làm chậm, Hỏa → thiêu đốt, Thổ → choáng. Chỉ số **Giảm choáng** trên trang bị rút ngắn choáng/đóng băng/chậm/trói; sau khi hết choáng được miễn choáng 3 giây (không bị khóa cứng). Độc/đốt/chảy máu không giết người chơi (chừa lại 1 máu). Chết thì xóa mọi hiệu ứng.
- **Boss**: chiêu đập đất mỗi 6 giây kèm hiệu ứng theo hệ (Mộc còn câm lặng), gọi 2 tay sai ở 70% và 35% máu, hệ Thủy/Mộc tự hồi 10% máu một lần dưới 50%, cuồng nộ dưới 30% máu (đánh mạnh +25%, đi nhanh +20%). Boss kháng khống chế (choáng/băng/trói còn 40% thời gian); Câm Lặng chặn mọi chiêu đặc biệt.
- **Phi thân bị khóa** khi choáng / đóng băng / trói chân. **Online**: hiệu ứng của mình đi kèm gói vị trí (mặt nạ bit, `s`), máy chủ chuyển cho người ở gần (trường thứ 5 của gói `snap`), nên người chơi khác thấy biểu tượng hiệu ứng trên đầu bạn; giá trị rác bị bỏ về 0.
