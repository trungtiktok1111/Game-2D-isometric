# An Hòa Thôn — tiến độ bản đồ

## Mặt bằng và runtime

- Nguồn tọa độ: `an-hoa-thon-layout.json`, 240×240 ô.
- Cảnh game được biên dịch bằng `tools/build_an_hoa_runtime.py` vào `js/data/an-hoa.js` cho cả client và server.
- Vùng an toàn 96×96, ba cầu, 17 điểm bãi quái (68 cụm sinh quái nhỏ), đường cổng tây → sân đình → cầu giữa → bãi lau.
- Mặt nước và chân nhà chặn đi; cầu mở lối qua sông. Đường đi dùng A* của game.
- Tài nguyên môi trường đang hiển thị bằng sprite cũ trong `assets/town`. Chúng **không khớp** tranh toàn cảnh và chưa được nghiệm thu mỹ thuật.

## Khóa góc vẽ

- Camera của mã game: `TILE_W=64`, `TILE_H=32` (tỷ lệ mặt đất 2:1).
- Một ô theo hai trục màn hình `(32,16)` và `(-32,16)`; đình chiếm 12×5 ô.
- Khung đo cho chân đình: `an-hoa-dinh-camera-guide.png`.
- Mẫu đình tạo lần đầu có cạnh mặt tiền gần ngang; **loại bỏ, không đưa vào game**.
- Mẫu dựng lại đã nghiêng hai mặt hơn, nhưng vị trí bốn góc chân và hệ số dốc từng cạnh chưa được đo khớp chính xác với khung. Trạng thái **DRAFT**, chưa tích hợp làm sprite chính thức.

## Kiểm tra đã chạy

- Kiểm tra mặt bằng: 37 điểm đến thông đường, 17 điểm bãi quái, 0 đường xuyên sông ngoài cầu, 0 nhà đè đường.
- Bộ kiểm riêng map và bãi quái: `node tests/run.js an-hoa fields field-monsters places village` → 34/34.
- Bộ kiểm chung: 648/650; hai bài `boss` và `nav` lỗi riêng cả khi chạy độc lập. Chưa có browser chạy được trong môi trường hiện tại nên **chưa xác nhận cảnh bằng mắt trong game**.

## Việc cần tiếp

1. Chốt một sprite đình với bốn góc chân đúng khung 12×5, cùng scale với người và lưới 64×32.
2. Vẽ riêng cổng, ba cầu, hai mẫu nhà, một cụm trúc và nền/viền đường cho đoạn mẫu; đo alpha, pivot, footprint và va chạm trước khi lắp.
3. Chụp và kiểm gameplay thật ở cổng, sân đình, cầu giữa và bãi lau, sau đó mới mở rộng toàn bộ bản đồ.
