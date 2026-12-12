# An Hòa Thôn — sân sinh hoạt và vành đai bãi quái

Trạng thái: **bản yêu cầu bố cục để duyệt**, chưa phải bố trí tile/va chạm đã được xác nhận trong game. Tranh mới là tham khảo tạo hình; dữ liệu `an-hoa-thon-layout.json` và runtime hiện tại chưa được sửa theo bản yêu cầu này.

## Lõi an toàn trong thôn

- Sân thôn là một mặt sân đi được liên tục, phần giữa để trống cho người chơi tụ họp, trao đổi, đi ngựa và gặp NPC. Không đặt nhà, quầy, cột, cây hoặc hàng rào vào vùng tụ tập chính.
- Đình và NPC nhận/trả nhiệm vụ ở mép phía sau sân. Hàng bán vật tư, hiệu dược và lò rèn có mặt tiền quay ra sân, chia thành các cụm riêng để người chơi dễ tìm. Sứ giả các môn phái có dãy vị trí riêng; chỗ chờ ngựa ở ngoài mép sân.
- Các lối từ cổng, khu dân cư, ruộng và cầu giữa đều dẫn vào sân, đủ chỗ để người chơi đi ngang nhóm đang giao dịch. Mỗi cửa hiệu phải có ô tiếp cận từ đường, không bị người bán hoặc đồ trang trí chặn.

## Vành đai săn quái ngoài thôn

- Thôn chiếm lõi giữa bản đồ; ngoài ranh an toàn là **các bãi săn rộng bao quanh cả bốn phía**, gồm rừng trúc tây bắc, rừng bắc, bờ đá đông bắc, bãi lau đông, bờ sông đông nam, đồng cỏ nam, rừng tây nam và bãi cỏ tây. Đây là tám phân khu đề xuất, có thể chia thêm theo cấp quái.
- Mỗi phân khu có khoảng trống chiến đấu lớn, nhiều điểm xuất hiện quái phân tán, đủ cho nhiều tổ đội cùng hoạt động mà không chồng lên một điểm chật. Cây, đá, lau sậy tạo rìa và cụm che, không lấp kín trung tâm bãi. Không sinh quái trong sân, nhà và khu buôn bán.
- Có đường vòng ngoài nối các phân khu; từ thôn đi ra phía tây, bắc và nam. Ba cầu nối bờ tây và bờ đông; mỗi đầu cầu nối vào đường và có vùng thoát rộng. Các nhánh không kết thúc tại một bãi cô lập.
- Khi đưa vào layout, đo thực tế bề rộng đường, diện tích liên thông của từng bãi, số vị trí sinh quái và lối ra vào bằng lưới 64×32 của game; thử va chạm, A*, mật độ người chơi và ngựa trong cảnh chạy thật. Hình minh họa tự nó không chứng minh các điều kiện đó.

## Kết nối với Sơn Hà Xã Tắc

- Bản đồ thế giới là **mạng các địa điểm và tuyến đi**; thôn, huyện, thành, sơn môn và vùng hoang dã đều là nút. Đường ra khỏi một map phải trùng một tuyến trên bản đồ thế giới, có map đích xác định và có đường đi tiếp ở map đích. Những đường mòn kết thúc ngay tại rìa tranh mà không có đích là lỗi thiết kế.
- Từng điểm chuyển vùng có cặp dữ liệu hai chiều: `map nguồn / ô ra / map đích / ô đến`, cửa hoặc lối nhận biết bằng hình, tiếp cận được bằng A*, ô đến thông thoáng và nằm trên đường phù hợp cảnh quan. Nếu chỉ cho đi một chiều hoặc cần mở khóa, ghi rõ bằng luật nhiệm vụ thay vì bỏ quên chiều về.
- Trục giao thông phải đi từ sân thôn → cổng → đường qua vành đai quái → rìa map → map kế bên. Đường vòng săn quái nhánh vào trục này nhưng không thay thế tuyến liên vùng. Bờ sông, dãy núi, vách đá và cầu giới hạn chỗ băng qua; không đặt cổng dịch chuyển lên nước hoặc vách không đi được.
- Hiện runtime An Hòa Thôn chỉ có **một** lối ra ở mép tây dẫn đến `huongthuy` (Lục Thủy Cốc), từ đó mới tới Lạc Hà Thành và các vùng tiếp theo. Đây là kết nối hiện có, **chưa phải** mạng Sơn Hà Xã Tắc đầy đủ. Các lối bắc/nam/đông trong bản vẽ hiện chỉ là đề xuất; tên đích và tọa độ hai đầu phải được duyệt trong sơ đồ thế giới trước khi tạo portal thật.
- Kiểm toàn hệ thống: mọi map có thể đến từ ít nhất một tuyến đã định, đường qua biên có cặp chuyển vùng, người chơi đến nơi không mắc trong vật cản, có lối quay về, các tuyến đến thôn/huyện/thành và vùng luyện cấp đúng theo địa lý chung.

## Việc kiểm trước khi thay runtime

1. Phóng to lại toàn cảnh theo camera 2:1 và đánh dấu ranh an toàn, sân, cổng, ba cầu, tám vùng săn cùng các tuyến vòng.
2. Kiểm các footprint nhà/quầy và các ô tiếp cận NPC; giữ khoảng trống sân, tách khu chờ ngựa khỏi dòng người.
3. Rải nhiều cụm quái trong từng vùng rộng; đo vùng đi được liên tục và kiểm tuyến đến/từ từng cụm.
4. Cho người chơi thử tập trung ở sân và nhiều tổ đội đánh quái đồng thời; sửa điểm nghẽn trước khi tạo đủ tài nguyên mỹ thuật.
5. Vẽ và duyệt đồ thị Sơn Hà Xã Tắc cho các map hiện có; chỉ sau đó gắn thêm cổng An Hòa và kiểm chuyển vùng hai chiều trên cả client/server.
