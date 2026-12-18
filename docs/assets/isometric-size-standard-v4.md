# ASSET-SIZE-V4 — kích thước world 2×, master tối thiểu 3× (18/12/2026)

Quy định bổ sung V2/V3 riêng cho Sơn Hà Xã Tắc theo yêu cầu chủ game. Không thay phép chiếu, không thay zoom camera và không phải xác nhận đã chuyển đổi 407 tài nguyên.

## 1. Hai tỷ lệ tách biệt

- **Kích thước world:** lấy kích thước gốc 1× của từng asset cũ đã xác minh (chiều dài/rộng footprint theo ô, chiều cao z, kích thước render 1×). Tài nguyên thay thế có kích thước vật lý 2× theo cả ba trục; tài nguyên **cỏ nền** giữ 1×. Cây, bụi cỏ trang trí dạng vật thể, nhà, tường, cổng, đá, hoa, cầu, đồ đạc và các tài nguyên world khác không được mặc nhiên miễn. Mặt nước, gạch/nền không phải cỏ: thiết kế module/pattern 2× tương thích lưới, không tăng kích thước một ô logic. UI/portrait/icon không nằm trong phạm vi kích thước world này. Sprite actor/NPC/quái/mount thuộc world: giữ tỷ lệ đồng bộ các hướng/khung, trang bị, điểm chân và điểm cưỡi.
- **Độ phân giải:** native master (vùng hình ảnh hữu ích, không tính padding trong suốt) >= 3× kích thước hiển thị mới ở zoom 1×. Với asset không phải cỏ, tương đương >= 6× kích thước hiển thị gốc nếu tỷ lệ chiếu không đổi. Không phóng ảnh nhỏ bằng nội suy rồi báo đạt. Ở 3× zoom, chi tiết phải thực sự đọc được, không vỡ, không mờ do nén/atlas. Cỏ giữ kích thước world nhưng vẫn phải có master >=3×, kiểm liền mép. Nếu công cụ vẽ không đủ độ phân giải, sản xuất theo các phần/lớp có source native đủ lớn, ráp chính xác; không upsample mạo nhận master.
- Ví dụ: khối đúng hình học cũ 128×238 px ở 1× → mới 256×476 px, master hữu ích >=768×1428 px. Cỏ 64×32 px → vẫn 64×32 px, master >=192×96. Đây là ví dụ đo hình học, không lấy khung PNG cũ sai góc làm kích thước bắt buộc.
- Không đổi lưới runtime 64×32, projection 2:1, góc ±26,565°, camera/zoom. Giữ ảnh sắc nét ở kích thước world 2× **và** zoom 3×, không tính 3× là thêm 3 lần kích thước world.

## 2. Đăng ký và di chuyển dữ liệu

Ghi từng asset/variant: legacy ID, baseline commit, kích thước nguồn, kích thước render gốc tại 1×, footprint và độ cao đã đo/nguồn đo, tỷ lệ mục tiêu, kích thước đích, native source hữu ích và SHA, crop/anchor, collision, socket, mask, tầng, animation; trạng thái bằng chứng SIZ. Nếu baseline cũ sai hình học hoặc thiếu số đo, ghi normalized reference và lý do; không báo 2× chính xác của raster lỗi. Chỉ chốt baseline sau đối chiếu gameplay thực.
 
Nhân 2 local world geometry, điểm neo tương đối, vùng chân/vùng đi, độ cao và sockets nhất quán; không nhân x/y toạ độ đặt trong map hoặc tự nhân hệ số s tiếp vào asset đã được đổi 2×. Một instance cũ có s khác 1 phải có kế hoạch migration rõ, đo kích thước world thực mục tiêu và tránh double-apply. Kích thước lớn khiến diện tích chân có thể gấp 4; kiểm lại đường, khoảng trống, cổng, lớp, spawn, điểm tương tác và vị trí công trình. Không đổi collider đơn thuần bằng kích thước toàn canvas. Không chỉnh cỏ/đường đi theo mẹo scale toàn map. Không ghi đè asset đang dùng khi chưa kiểm duyệt và kiểm hồi quy.

## 3. SIZ QA bổ sung

- SIZ-01: baseline đo thật (hoặc normalized reference có giải thích), kích thước/footprint/z mục tiêu đúng hệ số 2 hoặc 1 nếu cỏ nền.
- SIZ-02: pixel hữu ích nguồn native >=3× đích 1× trên hai chiều, không resize nhỏ→lớn.
- SIZ-03: xem render 1× và 3× cùng lưới, kiểm chi tiết, pixel, alpha, texture, cạnh và atlas (không chỉ kích thước file).
- SIZ-04: geometry/collision/occlusion/anchor/socket và tất cả hướng/khung cùng tỷ lệ; kiểm ráp mảnh.
- SIZ-05: kiểm map thực, nhân vật/ngựa, cửa/cầu, pathfinding và saved maps sau migration. PASS cần bằng chứng tương ứng; chưa đo/chưa test NOT_CHECKED. V2/V3 vẫn bắt buộc.

## 4. Đợt đầu — tường thành

Từ bộ tường đặt theo bước 2 ô với footprint 2×2 ở thành hiện tại, đề xuất chuẩn mới 4×4, bước 4 ô; tường và merlon cùng cao độ mới. Cổng chuẩn hóa có lối trống 6 ô và hai trụ 2 ô ở khung cũ; bản 2× dự kiến 12 ô thông hành, hai trụ 4 ô. Đề xuất này chưa thay đường cổng có sẵn, cần quy hoạch lại map và kiểm collision. Các kích thước theo khung chuẩn hóa không khẳng định đúng gấp đôi bbox của ảnh cũ sai góc. [Khung V3/V4 bộ tường](wall-family-v3/wall-family-proposed-geometry.json).
