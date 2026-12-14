# Bộ mảnh kiến trúc isometric

13 họ bối cảnh, mỗi họ gồm 16 PNG nền trong suốt tách riêng; 208 mảnh ảnh nguồn.
Mỗi họ được đóng thành một ZIP để tải lên GitHub theo lô. Giải nén ZIP sẽ có
16 tệp PNG độc lập và `manifest.json` của họ đó. `manifest.json` cấp trên ghi
SHA-256 và kích thước từng ZIP để kiểm tính toàn vẹn.
Đây là **các mảnh công trình**, không phải 208 tòa nhà hoàn chỉnh hoặc 208 bản đồ.
Không đổi tên, thay màu hoặc dùng mảnh của họ khác để lấp chỗ thiếu của một bối cảnh.

Mỗi thư mục có `manifest.json` với danh sách tệp và kích thước ảnh nguồn. Quy ước vai trò:

| Hàng | Thứ tự trái sang phải |
| --- | --- |
| 1 | `wall_nw`, `wall_ne`, `wall_outer_corner`, `wall_inner_corner` |
| 2 | `window_nw`, `window_ne`, `door_nw`, `door_ne` |
| 3 | `roof_nw`, `roof_ne`, `roof_outer_corner`, `roof_endcap` |
| 4 | `stairs`, `foundation_corner`, `arcade_or_deck`, `support` |

Ảnh được dựng theo cùng cách nhìn hình thoi 2:1 và tách từ atlas bằng
`tools/export-building-kit.js`. Hình nét lớn hơn ô hiển thị 64 × 32 px trong game;
không tự động kéo mọi mảnh về 64 × 32. Tên `nw`/`ne` mô tả hai hướng mặt nhìn
trên ảnh; khi đặt thực tế cần xác nhận phép đổi tọa độ của engine.

**Trạng thái tích hợp:** Các ảnh chưa đặt vào bản đồ đang chạy. `anchor`,
`footprintTiles`, `collision` và `occlusion` để `null` có chủ ý; phải đo và kiểm
trên cảnh trước khi cấu hình. Cần kiểm độ khít tại đường ghép tường–góc–mái,
độ trong của mép trên nền tối/sáng, thứ tự che khuất và vùng va chạm. Không
được coi nhãn kiểm tra xuất ảnh là chứng nhận đã thử trong game.
