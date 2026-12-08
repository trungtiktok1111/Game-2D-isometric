# Thiết kế: Demo game 2D isometric kiếm hiệp (lấy cảm hứng Võ Lâm Truyền Kỳ 2.0)

## Mục đích & Lý do
Người dùng muốn xem một bản demo chơi được, tái hiện đầy đủ nhất có thể
**bố cục giao diện và các hệ thống gameplay** của một MMORPG kiếm hiệp
isometric kiểu Võ Lâm Truyền Kỳ 2.0 (đã phân tích từ ảnh chụp màn hình),
chạy single-player (giả lập đông người bằng bot), và lưu trên một GitHub
repo mới (`trungtiktok1111/Game-2D-isometric`) để họ có thể xem/mở rộng
sau. Mục tiêu không phải sao chép art/bản quyền của game gốc, mà là
dựng lại **cấu trúc UI + logic** của từng hệ thống bằng đồ họa placeholder
tự vẽ.

## Goals (phải có trong bản demo)
Rút ra từ 18 ảnh chụp màn hình đã phân tích, gồm 12 hệ thống/khung hiển thị:

1. Bản đồ isometric (tile-based) + camera theo nhân vật + minimap
2. HUD: thanh HP/MP/Thể lực/EXP, icon buff, % kinh nghiệm
3. Khung chat nhiều tab (Tổng Hợp/Mật/Tên/Bang hội/Khác) với tin nhắn giả lập
4. Skill bar có cooldown + bảng skill tree dạng lưới (theo vũ khí × theo cấp), điểm kỹ năng còn lại
5. Auto-combat: auto chọn mục tiêu, auto đánh, auto nhặt đồ, **auto-farm theo tọa độ/tuyến đường** (waypoint)
6. Quái vật có AI đơn giản: lang thang, aggro, tấn công, chết, rớt đồ, hồi sinh
7. Trang bị dạng paper-doll + tooltip chi tiết nhiều dòng stat (sát thương min/max, độ chính xác, độ bền, yêu cầu cấp/sức mạnh/nội lực, thời gian choáng) + **hệ ngũ hành** (Kim/Mộc/Thủy/Hỏa/Thổ) ảnh hưởng sát thương
8. Bảng chỉ dẫn lộ trình lên cấp ("Bản đồ đề xuất") theo mốc 10 cấp
9. Hộp thoại NPC dạng branching + hệ thống thưởng mốc cấp độ (Lv60/80/89...)
10. Boss thế giới: thanh máu lớn riêng kèm tên/cấp/HP tuyệt đối
11. Chợ/giao dịch giữa người chơi (rao bán, đánh giá) + cửa hàng NPC + **đa tiền tệ** (Ngân lượng/Xu/Kim Bính)
12. Bang hội: tên + chức danh (Chủ Bang/Phó Bang...) hiển thị trên đầu nhân vật, bot cùng bang đi lại quanh bản đồ
13. Sự kiện PvP/công thành quy mô lớn: banner phe phái, NPC "Sứ Giả Chiến Trường", bot phe đối địch
14. Cưỡi ngựa: ô trang bị riêng, trạng thái hiển thị khi cưỡi

(13 mục trên gộp từ 12 hệ thống đã liệt kê trong hội thoại, tách chi tiết hơn.)

Ngoài ra:
- Lưu tiến trình bằng `localStorage` (không có server) để không mất khi tải lại trang.
- Giả lập "đông người": một nhóm bot (NPC tự hành) đi lại, chat, chiến đấu quanh bản đồ để tạo cảm giác như ảnh gốc.

## Non-goals (không làm)
- Không có mạng/multiplayer thật, không có server, không có tài khoản đăng nhập thật.
- Không xử lý thanh toán thật (Kim Bính chỉ là số ảo trong localStorage).
- Không sao chép asset đồ họa/âm thanh có bản quyền của game gốc — dùng hình khối/SVG/canvas vẽ tay làm placeholder.
- Không làm anti-cheat, không tối ưu cho mobile, không có âm thanh thoại/nhạc nền phức tạp (có thể thêm SFX đơn giản nếu rảnh, không bắt buộc).
- Không dùng framework nặng (React/Vue...) — giữ Vanilla JS để dễ đọc, dễ mở rộng trên GitHub.

## Anti-goals (thất bại nếu...)
- Chỉ dựng được 1 bản đồ trống với nhân vật đi lại mà thiếu phần lớn 13 hệ thống trên — không đạt yêu cầu "đầy đủ nhất".
- Gộp hết logic vào 1 file HTML khổng lồ, không thể đọc/sửa tiếp được.

## Ràng buộc kỹ thuật
- Chạy hoàn toàn phía client, mở bằng trình duyệt hiện đại (Chrome/Edge/Firefox), không cần build step (không bắt buộc bundler) để người dùng mở trực tiếp `index.html` hoặc chạy qua GitHub Pages.
- Phải mượt với khoảng 20–25 bot giả lập cùng lúc trên bản đồ.
- Môi trường thực thi hiện tại **chưa có quyền tạo repo mới / push lên GitHub** (xem phần "Trạng thái GitHub" bên dưới) — phần build vẫn tiến hành, phần đẩy lên GitHub xử lý riêng khi quyền được cấp.

## Các hướng đã cân nhắc (Approaches)
- **A. Một file HTML artifact duy nhất** — xem ngay lập tức, nhưng khó bảo trì với quy mô 13 hệ thống, không khớp yêu cầu "lên GitHub".
- **B. Dự án nhiều file đẩy thẳng GitHub** — cấu trúc sạch, nhưng không xem được ngay trong chat.
- **C. Kết hợp (được chọn)** — dự án nhiều file có tổ chức, publish bản chạy được lên Claude Artifact để xem/chơi ngay, đồng thời chuẩn bị sẵn làm git repo để đẩy lên GitHub khi có quyền.

Người dùng đã chọn hướng **C**.

## Kiến trúc đã quyết định
- **Stack**: Vanilla JavaScript (ES modules) + HTML5 Canvas cho phần bản đồ/nhân vật/hiệu ứng; HTML/CSS overlay cho các panel UI (HUD, chat, inventory, skill tree, dialogue, chợ...).
- **Cấu trúc thư mục**:
  ```
  index.html
  css/ui.css
  js/main.js        — vòng lặp game, bootstrap, state toàn cục
  js/map.js         — tile map, camera, minimap
  js/entities.js    — class Player, Monster, Bot/NPC
  js/combat.js      — auto-target, auto-attack, tính sát thương (gồm ngũ hành)
  js/skills.js      — skill bar, cooldown, dữ liệu + UI skill tree
  js/inventory.js   — inventory, trang bị paper-doll, tooltip
  js/economy.js     — tiền tệ (Ngân lượng/Xu/Kim Bính), shop NPC, chợ giao dịch
  js/guild.js       — tag bang hội, chức danh, bot cùng bang
  js/pvp.js         — sự kiện công thành, banner phe, NPC sứ giả chiến trường
  js/dialogue.js    — hộp thoại NPC phân nhánh, thưởng mốc cấp độ
  js/bossfight.js   — boss thế giới + thanh máu riêng
  js/chat.js        — khung chat nhiều tab + tin nhắn giả lập
  js/hud.js         — thanh HP/MP/Thể lực/EXP, buff
  js/save.js        — lưu/đọc localStorage
  js/data/items.js, js/data/skills.js, js/data/monsters.js, js/data/maps.js — dữ liệu tĩnh
  ```
- **Đồ họa placeholder**: hình khối màu/canvas primitives + icon SVG/emoji đơn giản tự vẽ, phân biệt phe/bang bằng màu sắc — không dùng ảnh/asset từ game gốc.
- **Giả lập đông người**: pool ~20 bot với AI đơn giản (lang thang/chat/chiến đấu), một phần gắn tag "cùng bang" (hiển thị chức danh), một phần gắn phe đối địch cho cảnh công thành.

## Trạng thái GitHub (đã kiểm tra)
Đã thử `add_repo` cho `trungtiktok1111/Game-2D-isometric`: repo **chưa tồn tại** hoặc phiên làm việc hiện tại **chưa có quyền truy cập** GitHub của bạn (`gh auth status` báo token không hợp lệ). Để tôi đẩy code lên được, bạn cần:
1. Tạo repo trống `Game-2D-isometric` trên github.com dưới tài khoản `trungtiktok1111` (chọn public/private tùy ý), **không** tick "Initialize with README" (để tránh xung đột khi push lần đầu).
2. Kết nối/kết nối lại GitHub cho Claude tại https://claude.ai/connect-github và đảm bảo Claude GitHub App có quyền truy cập repo đó.

Việc dựng code vẫn tiến hành song song, không phụ thuộc bước này.

## Những gì để builder (tôi) tự quyết khi code
- Tên/số liệu cụ thể của skill, item, quái vật, bản đồ (sẽ đặt tên thuần Việt phong cách kiếm hiệp, không trùng tên nhân vật/chiêu thức độc quyền của game gốc).
- Kích thước tile, số lượng bản đồ, bảng màu cụ thể.
- Số lượng bot giả lập và tỷ lệ phe ta/phe địch.

## Quyết định bổ sung (sau builder-check)
Một subagent độc lập đọc bản thiết kế và nêu 5 điểm cần chốt trước khi lên kế
hoạch chi tiết. Cả 5 đều thuộc loại "builder tự quyết hợp lý", không đổi
*cái gì được làm*, nên tôi chốt luôn thay vì hỏi lại người dùng:

1. **Cấu trúc file JS**: dùng `<script>` thường (namespace qua 1 object
   `Game.xxx` mỗi file), **không** dùng `type="module"` — vì ES module
   qua `file://` (mở trực tiếp index.html bằng double-click) bị Chrome/Edge
   chặn CORS. Cách này chạy giống hệt nhau dù mở bằng double-click, qua
   GitHub Pages, hay qua Claude Artifact.
2. **Artifact và repo GitHub dùng chung 1 bộ file** — nhờ quyết định #1,
   không cần 2 phiên bản khác nhau.
3. **Thứ tự ưu tiên độ sâu giữa 13 hệ thống** (để không dàn trải mỏng đều):
   - *Tier 1 (làm sâu)*: bản đồ/camera/minimap, HUD, auto-combat + auto-farm
     theo tọa độ, AI quái vật, inventory/trang bị/ngũ hành/tooltip, skill
     bar + skill tree.
   - *Tier 2 (đầy đủ, đơn giản hơn)*: chat đa tab, bang hội (tag/chức danh
     + bot), kinh tế/shop/chợ giao dịch, dialogue + thưởng mốc cấp, boss
     thế giới.
   - *Tier 3 (có mặt, nhẹ)*: sự kiện PvP công thành, cưỡi ngựa.
4. **Phạm vi lưu localStorage**: chỉ lưu trạng thái **nhân vật người chơi**
   (cấp, chỉ số, túi đồ, trang bị, tiền tệ, điểm/cây kỹ năng, tiến độ
   nhiệm vụ mốc, vị trí) — trạng thái thế giới/bot/chợ/hồi sinh quái sẽ
   khởi tạo lại mỗi lần tải trang (giữ đơn giản, không cần đồng bộ phức tạp).
5. **Điều khiển**: click để di chuyển (tự tìm đường trên lưới tile), kỹ
   năng bấm trên skill bar hoặc phím tắt 1–9, bật/tắt "Trợ Thủ" để chuyển
   giữa chọn mục tiêu thủ công và auto-combat hoàn toàn — đúng quy ước thể
   loại đã thấy trong ảnh gốc.
