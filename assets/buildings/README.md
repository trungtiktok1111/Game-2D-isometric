# Công trình vẽ nguồn — Sơn Hà Xã Tắc

Hai PNG trong thư mục này là **tài nguyên ảnh nguồn độ phân giải cao**, không phải ảnh nền map. Chúng được vẽ riêng cho Nga My và Hoa Sơn, không sao chép hình công trình đang có tại `assets/town/`. Camera kiểm tra là lưới 64 × 32 với hai trục (32,16) và (−32,16); bản xem thử đặt cạnh nhân vật cao 65 px.

`manifest.json` ghi rõ những phép kiểm đã đạt và những bước **chưa thực hiện trong runtime**. Hiện game chưa tham chiếu hai mã này, nên thêm ảnh vào nhánh chính không tự thay công trình cũ hoặc đổi gameplay. Trước khi dùng trong map, phải chốt footprint/anchor, tile tương tác trước cửa, va chạm và che khuất mái theo `docs/isometric-map-production-standard.md`.

Phác thảo Đường Môn và Minh Giáo có sân cùng nhiều dãy nhà gộp một ảnh; chúng không nằm trong thư mục này vì không thể làm một sprite nhà chơi được. Mẫu Nga My nhìn chính diện cũng bị loại vì sai góc chiếu.
