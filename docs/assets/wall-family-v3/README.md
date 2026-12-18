# Đợt vẽ lại tường thành — V3 + V4, 18/12/2026

Trạng thái: **DRAFT, chưa đưa game**. Yêu cầu 2× kích thước world so với kích thước gốc, 3× native master so với kích thước mới, ngoại trừ cỏ nền, được ghi trong [ASSET-SIZE-V4](../isometric-size-standard-v4.md).

- 6 khung dựng độc lập đúng X/Y/Z theo lưới 64×32: tường thẳng X/Y, góc, tháp, cổng X/Y. Khung tham chiếu chuẩn hóa từ footprint/bước đặt thành cũ 2×2; 2× mới 4×4, không phải phép nhân bbox ảnh cũ sai góc. Cổng đề xuất tăng lối trống 6→12 ô; cần thiết kế lại đường và trụ trong map, không tự thay layout cũ.
- 2 ảnh master ImageGen độc lập, tạo từ guide đúng hướng, dùng chất liệu cổng phong cách mỹ thuật dự án làm tham chiếu. 4 ID còn lại mới có guide. Corner chỉ có một góc canonical; chưa có các biến thể quay khác. 
- 24/24 kiểm tra geometry lý thuyết PASS (native target, footprint, kích thước, lối qua, các socket thẳng và cổng). Không đại diện 24 test runtime.
- Hai ảnh có native alpha bbox 869×1607 và 874×1615, cao hơn mức tối thiểu 768×1428. Hai mép chân nhìn thấy đo được trong ngưỡng góc ±1°, nhưng đầu mút còn lệch tối đa 1,80 và 1,93 px ở 1×, vượt ngưỡng 1 px. Chiều cao quan sát khi fit theo chiều rộng thấp hơn mục tiêu 2,59 và 2,96 px. **Không đạt chuẩn hình học đầy đủ**; cần vẽ lại/hiệu chỉnh trên khung, đo lại, không tự chỉnh collider để bù. Các ảnh preview JPEG chỉ để kiểm, file master PNG giữ nguyên không resize.
- Tháp và cổng cần nguồn hữu ích >=768×1860 và >=2304×2352; nếu không thể sinh ở kích thước đó, dùng các lớp/mảnh nghệ thuật độc lập đủ native, ghép tại socket chính xác. Không upscale để vượt kiểm.
- Chưa kiểm toàn bộ landmark, các mép ráp thực, điều hướng, chi tiết 3× trong game, collision, occlusion, hiệu năng hoặc migration. Không xóa dữ liệu cũ, không tháo quarantines. Các quy tắc V2/V3 vẫn bắt buộc.

## Tái tạo bằng chứng

```bash
python3 tools/build-wall-family-guides-v3.py
python3 tools/check-wall-family-v4.py
```

Thông số từng module: `wall-family-proposed-geometry.json`. Kết quả có số đo ảnh, hash, phạm vi kiểm: `evidence/size-and-edge-results.json`. Ảnh 1×/3× và đồ thị mép chân ở thư mục evidence. Đây là bước vẽ thử, không phải bản thay thế production.
