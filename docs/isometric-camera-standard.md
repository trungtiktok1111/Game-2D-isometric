# Chuẩn camera đồ họa thế giới 2D isometric

## Phép chiếu đang chạy

- `js/core.js`: `TILE_W = 64`, `TILE_H = 32`.
- `js/map.js`: `x = (tx - ty) × 32`, `y = (tx + ty + 1) × 16` trước khi trừ vị trí camera và cộng nửa viewport.
- Mỗi ô đất là hình thoi **64 × 32 px**, tỷ lệ **2:1**. Hai trục trên màn hình là `(+32, +16)` và `(-32, +16)`.

Game chỉ vẽ sprite 2D, không có camera 3D để đọc pitch thật. Khi cần dựng mẫu 3D hoặc hướng dẫn họa sĩ, chốt quy ước **camera trực giao**, xoay **45° theo phương ngang** so với hai trục ô đất và nâng **30° trên mặt phẳng đất** (tức nhìn xuống 30° so với phương ngang, hoặc lệch 60° so với phương thẳng đứng). Vì `sin(30°) = 32/64 = 0,5`, mặt đất đúng tỷ lệ 2:1. Cạnh hình thoi trên màn hình nghiêng `arctan(16/32) ≈ 26,565°` so với phương ngang; **26,565° là độ nghiêng cạnh ảnh, không phải độ cao camera**.

## Tài nguyên trong thế giới

Nhân vật, NPC, ngựa/người cưỡi, quái, nhà, cây, rương và vật thể đặt trên bản đồ phải giữ **cùng một góc camera**. Vẽ rõ mặt trên vừa đủ (đỉnh tóc, vai, mặt trên vật thể) nhưng mặt nhân vật nhìn về phía camera vẫn đọc được. Không dùng góc ngang tầm mắt hoặc gần nhìn thẳng từ trên xuống. Không có điểm tụ phối cảnh.

Tám hướng theo thứ tự mã game: **E, SE, S, SW, W, NW, N, NE**. Camera đứng yên; chỉ nhân vật quay. Mọi khung cùng chiều cao hiển thị, cùng điểm neo **giữa bàn chân tại tọa độ đất**. NPC hiện tại hiển thị khoảng 65 px cao; kiểm trực tiếp cạnh sprite người chơi để thống nhất tỷ lệ.

## Ảnh trong giao diện

Ảnh chân dung và hình vật phẩm ở túi đồ, công pháp, cửa hàng, trang bị được phép nhìn chính diện hoặc góc giới thiệu sản phẩm. Quy tắc này **không áp dụng** cho hình vật thể đặt vào thế giới game.

## Chốt chất lượng trước khi dùng

1. Đặt mẫu NPC cạnh nhân vật đang chơi trên ô 64 × 32; so đỉnh đầu, tỷ lệ thân và chân.
2. Kiểm đủ tám hướng thực sự khác nhau, đặc biệt E/W và NE/NW; không nhân bản góc hoặc lật bừa chi tiết bất đối xứng.
3. Kiểm chuyển động và mốc chân qua các khung. Nền ngoài nhân vật phải alpha trong suốt, không viền đỏ/vàng hay hào quang.
4. Chỉ tích hợp sprite khi góc vẽ khớp ảnh chụp trong game. Prompt ghi 30° chưa phải bằng chứng góc ảnh đúng.

Các atlas trong `assets/npcs/` hiện được đánh dấu **cần vẽ lại và duyệt góc nhìn**. Mẫu thử nhìn từ trên quá cao ngày 10/12/2026 không được tích hợp.


## Bổ sung ASSET-COLLISION-V2 (18/12/2026)

Đọc [chuẩn tài nguyên và va chạm V2](assets/isometric-asset-collision-standard-v2.md): ô 128×64 là lưới tham chiếu thiết kế, không thay thế ô runtime 64×32; khóa khung hình học chân trước khi vẽ, đo anchor và các mặt, giữ master đủ 3× kích thước hiển thị mục tiêu; chuyển hướng bằng variant đúng mặt/hình học, không xoay cả ảnh để giả phép chiếu. Camera runtime giữ nguyên, chỉ điều chỉnh khi có duyệt cảnh mẫu và kiểm lại toàn hệ thống.

## Bổ sung ASSET-GEOMETRY-V3 — trục, hướng, đỉnh mép và phép xoay

Đọc [ASSET-GEOMETRY-V3](assets/isometric-geometry-standard-v3.md) trước khi vẽ hoặc kiểm asset. Tọa độ local relative pivot: sx=32(x-y), sy=16(x+y)-zPx1x; offset +16 của tâm ô thuộc phép chiếu world hiện hành, không cộng vào local. Ghi đỉnh mặt bằng và mốc kết cấu, sai số đầu mút và góc ở render 1×, đối chiếu guide và socket thực, giữ projection. Quy ước world yaw V3 0° X+ (SE), 90° Y+ (SW), 180° X− (NW), 270° Y− (NE); ánh xạ mã hướng native nếu có. Chọn variant đã duyệt, không xoay toàn PNG trên màn hình. Tám hướng actor giữ thứ tự game hiện tại; không thay runtime vì quy ước hình học. Không ép mái dốc/tán/vòm/đá tự nhiên vào các trục kết cấu ngang. Áp dụng GEO-01…15 cùng V2, không chuyển ảnh nhìn gần đúng thành approved-for-runtime chỉ vì overlay khớp.
