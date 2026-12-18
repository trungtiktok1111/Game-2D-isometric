# Tường thành V4 — pilot 19/12/2026
Trạng thái **PILOT_NOT_APPROVED**. Đây là kiểm chứng cục bộ, không phải phát hành kho tài nguyên chính thức.

## Thay đổi
- Chín sprite độc lập: hai hướng tường thẳng, bốn góc, một tháp, hai hướng cổng. Kích thước chân chuẩn hóa 4×4 thay 2×2, cổng khoảng trống 12×4 và hai trụ 4×4. Lưới 64×32 giữ nguyên. Cỏ nền không đổi. Native raster 3× tạo trực tiếp từ geometry XYZ và vật liệu native, không kéo giãn ảnh cũ.
- Mái hai nửa đối xứng trong world; các mặt được chiếu lại, dùng vật liệu ngói vẽ mới. Đá dùng UV theo trục và z-buffer, chân liền, không tự ghép hoặc xoay PNG.
- Sân thử độc lập dùng Map.draw, Map.drawItems, Map.drawScenery, MapEdit.micro và Entity path/step. Đóng lối là thử collider, không phải đồ họa cửa đóng.

## Số đo độc lập từ alpha thật

| ID | Yaw | Pixel hữu ích native | Sai góc tối đa | Sai đỉnh chân tối đa (px ở 1×) | Subcheck |
|---|---:|---:|---:|---:|---|
| ht_tuong_u | 0° | 768×1428 | 0.0000° | 0.167 | PASS |
| ht_tuong_v | 90° | 768×1428 | 0.0000° | 0.167 | PASS |
| ht_tuong_goc | 0° | 768×1428 | 0.0000° | 0.167 | PASS |
| ht_thap_tuong | 0° | 768×1860 | 0.0000° | 0.167 | PASS |
| ht_cong_thanh_u | 0° | 2304×2352 | 0.0000° | 0.167 | PASS |
| ht_cong_thanh_v | 90° | 2304×2352 | 0.0000° | 0.167 | PASS |
| ht_tuong_goc_90 | 90° | 768×1428 | 0.0000° | 0.167 | PASS |
| ht_tuong_goc_180 | 180° | 768×1428 | 0.0000° | 0.167 | PASS |
| ht_tuong_goc_270 | 270° | 768×1428 | 0.0000° | 0.167 | PASS |

## Kết quả
- Local test trên module map gốc của main: 3.242 assertions, gồm 2.816 mẫu chân vi ô, đi bộ và cưỡi ngựa, chặn trụ, cổng mở/đóng và bảo vệ người đang đứng dưới cổng, kiểm ráp 2 hướng và 4 góc; toàn bộ pass.
- 36 ảnh kiểm bằng canvas renderer game: 9 sprite riêng + 3 cảnh ráp, mỗi cảnh 1×/3× chân/3× mái. Bản cục bộ dùng nhân vật fallback do thiếu atlas đầy đủ. Độ nét nhìn được ở 3×; mẫu đá/ngói còn lặp, mỹ thuật cần chủ game nghiệm thu. 
- Chưa kiểm cả năm thành trên web, chưa migration map/save, chưa có art cửa đóng. Trạng thái HOLD, không đăng ký kho chính thức. 
- Bản thử và art mới được chuẩn bị ở workspace, chưa tuyên bố đã triển khai web cho đến khi xác minh link và các file thực tế trên main.

