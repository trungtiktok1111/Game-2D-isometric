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

## Việc kiểm trước khi thay runtime

1. Phóng to lại toàn cảnh theo camera 2:1 và đánh dấu ranh an toàn, sân, cổng, ba cầu, tám vùng săn cùng các tuyến vòng.
2. Kiểm các footprint nhà/quầy và các ô tiếp cận NPC; giữ khoảng trống sân, tách khu chờ ngựa khỏi dòng người.
3. Rải nhiều cụm quái trong từng vùng rộng; đo vùng đi được liên tục và kiểm tuyến đến/từ từng cụm.
4. Cho người chơi thử tập trung ở sân và nhiều tổ đội đánh quái đồng thời; sửa điểm nghẽn trước khi tạo đủ tài nguyên mỹ thuật.
