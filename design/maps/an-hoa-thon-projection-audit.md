# Kiểm lại góc nhìn bản đồ An Hòa Thôn

## Kết luận

Ảnh toàn cảnh An Hòa Thôn đã vẽ là bản tham khảo **ý tưởng địa lý và mật độ cảnh**, không phải bản vẽ gameplay 2.5D isometric. Đường chợ kéo gần ngang màn hình, các đường dọc gần thẳng đứng, phần lớn dãy nhà có mặt tiền nằm ngang. Điều này khác với hai trục chéo cùng một camera trong ảnh game tham khảo. Có thể tạo hình so sánh cục bộ bằng công cụ ở cuối tài liệu khi có ảnh gốc.

Trong mã game hiện tại, tile đất 64×32 chiếu các bước tọa độ `(x+1,y)` thành `(32,16)` pixel và `(x,y+1)` thành `(-32,16)` pixel. Chân một công trình 12×5 ô phải nằm trên hình bình hành theo hai trục đó; cửa, bậc thềm và phía trước nhà phải tiếp giáp ô đường thực sự đi được. Không thể kéo giãn, nghiêng hoặc cắt tranh toàn cảnh cũ thành bộ tile/sprite để đạt hình học này.

## Điều học được từ ảnh game tham khảo

| Yếu tố | Cách dựng trong cảnh game cần theo |
| --- | --- |
| Đường và sân | Nền ghép trên lưới; các mép đường bám hai trục chiếu của camera, đủ bề rộng cho nhân vật và ngựa. |
| Nhà, đình, cổng | Đặt *footprint* trước, mặt tiền/cửa quay về đường; một bộ tài nguyên cùng camera, kích thước và hướng sáng. |
| Tường, mái, cây | Chân chặn ở mặt đất, phần trên vẽ ở lớp che; sắp thứ tự theo tọa độ chân để nhân vật đi sau vật thì bị che. |
| Cầu, sông, bờ | Bờ nước chặn đường; chỉ các ô cầu nối được hai bờ; vị trí cầu, đầu đường và chân cầu phải ăn khớp. |
| Rìa bản đồ | Đường ra vào nối các khu vực; ngoài thôn có cảnh quan, nhiều bãi quái và đường đến từng bãi. |

## Phạm vi giữ lại và phải làm lại

- Giữ **ý tưởng**: thôn ở bên trái sông, đồng ruộng phía nam, bãi lau/đầm phía đông, rừng và bãi quái phía ngoài; ba điểm qua sông, những địa điểm quan trọng và mục tiêu thông đường.
- File `an-hoa-thon-layout.json` 240×240 và `js/data/an-hoa.js` hiện là **nháp topology có thể chạy**. Các phép kiểm đường đi đã thông qua không chứng minh hình vẽ khớp camera, bố cục đẹp hay trải nghiệm trong game đã đạt.
- Dựng lại vị trí và hướng đường/nhà theo mặt phẳng isometric; xét lại dấu chân, khoảng cách, cầu, cổng, lối tiếp cận và các bãi quái. Chốt một khu vực mẫu trong game trước khi làm tiếp toàn cảnh.
- Danh mục tài nguyên suy ra từ tranh cũ chỉ là tên loại vật thể dự kiến. Từng biến thể vẽ theo góc cũ và số lượng tài nguyên cũ chưa được duyệt sản xuất.
- Giữ PR ở trạng thái bản nháp; không coi cảnh hiện tại hay ảnh panorama là đồ họa hoàn thiện.

Chạy lại hình kiểm với ảnh khái niệm cục bộ: `python tools/an_hoa_projection_audit.py /path/to/concept.webp`. Hình bên phải chỉ hiển thị phép chiếu lưới hiện tại để tìm lỗi góc; nó không phải ảnh mỹ thuật mới.
