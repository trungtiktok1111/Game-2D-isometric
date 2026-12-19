# Thanh Long – mục kiểm duyệt trong game (2026-12-19)

Nút **Tài nguyên mới: Thanh Long (kiểm duyệt)** nằm ngay đầu Kho tài nguyên của MapEdit. Nó mở `thanh-long-asset-review.html` trong tab khác để không mất hoặc sửa thao tác người dùng trên map đang chơi.

- Tải 19 ảnh nguồn (16 sprite và 3 nhóm vật liệu) từ manifest trên main; 165 mảnh nền trong 8 atlas. Hai ảnh tường bị loại không được nạp.
- Preview dùng cùng `Game.Map`, `MapEdit`, `Render`, `Entities.Player` và pathfinding của game, lớp nền 64×32 dùng atlas 3× ghép điểm ảnh. Các hình trong sandbox mang tiền tố `qa_thanh_long_`, đăng ký chỉ tại trang kiểm duyệt, không đăng ký khi vào `index.html`. Kích thước/neo và collider đề xuất từ manifest. Độ sâu là ước tính từ footprint để kiểm, không phải nghiệm thu.
- Có xem riêng, đặt thử, di chuyển, hoàn tác, zoom 100/200/300%, ô lưới, ô chặn, mẫu cảnh 49 vị trí; không có ghi localStorage hoặc map chính (reset storage:null).
- Kho chính vẫn giữ 252 vật và chính sách quarantine cũ; không thay dữ liệu map, không chuyển trạng thái HOLD/REJECTED. Bộ tường hiện có không sửa. Điện Tiếp Dẫn thiếu độ phân giải chiều cao đích; các lỗi hình học/collider/occlusion còn phải nghiệm thu theo ASSET-RELEASE-V4.
- Kiểm thử: `node tests/thanh-long-review-smoke.js` (cần @napi-rs/canvas). 19/19 nguồn, 16/16 sprite nạp PNG, 165 vùng atlas trong giới hạn ảnh, render qua ba mức zoom, đặt thử/hoàn tác và di chuyển. Cảnh mẫu render 49 vật; xem `thanh-long-review-smoke.json` và `thanh-long-review-canvas.jpg`. Native canvas + test DOM shim, không phải trình duyệt live. Tài nguyên nhân vật có thể dùng fallback nếu môi trường test thiếu ảnh nhân vật.
- Mã trực tiếp của game thay đổi: một nút mở trang mới trong mapedit-ui.js, hỗ trợ đường dẫn ảnh tùy chọn trong environment.js (tất cả loại cũ vẫn dùng đường dẫn cũ), index.html cập nhật cache key; QA page và test tách riêng.
