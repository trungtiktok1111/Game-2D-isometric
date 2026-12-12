# An Hòa Thôn — tiến độ bản đồ

**Kết luận duyệt góc:** ảnh toàn cảnh cũ là tranh ý tưởng nhìn gần từ trên xuống; **không đạt góc gameplay isometric**. Mặt bằng và runtime dưới đây chỉ là bản nháp cấu trúc, không phải cảnh đồ họa đã duyệt. Xem `an-hoa-thon-projection-audit.md`; hình so sánh có thể tạo cục bộ bằng công cụ đi kèm khi có ảnh gốc.

## Mặt bằng và runtime

- Nguồn tọa độ: `an-hoa-thon-layout.json`, 240×240 ô; trạng thái `topology_draft_visual_rejected`.
- Cảnh game được biên dịch bằng `tools/build_an_hoa_runtime.py` vào `js/data/an-hoa.js` cho cả client và server.
- Vùng an toàn 96×96, ba cầu, 17 điểm bãi quái (68 cụm sinh quái nhỏ), đường cổng tây → sân đình → cầu giữa → bãi lau.
- Mặt nước và chân nhà chặn đi; cầu mở lối qua sông. Đường đi dùng A* của game.
- Tài nguyên môi trường đang hiển thị bằng sprite cũ trong `assets/town`. Chúng chưa được nghiệm thu mỹ thuật; ảnh toàn cảnh cũ cũng không thể cắt thành sprite/tile để thay thế.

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

1. Dựng lại mặt bằng hình thoi ở camera game; giữ ý tưởng thôn bên sông, đường qua ba cầu và các bãi quái, nhưng kiểm lại từng vị trí và bề rộng lối đi sau khi chiếu lên màn hình.
2. Chốt một đoạn mẫu cổng → sân đình → cầu giữa → bãi lau; dựng nền/đường trước, sau đó đặt chân nhà, cổng, cầu, trúc theo cùng hai trục chéo. Chốt sprite đình với bốn góc chân khớp khung 12×5 ô.
3. Tách mặt đất, vật chặn, thân công trình và lớp mái/đỉnh cây che khuất; đo alpha, pivot, footprint, va chạm và tỉ lệ nhân vật. Chụp kiểm gameplay thực tế trước khi mở rộng toàn bản đồ.
