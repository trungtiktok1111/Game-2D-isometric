# Kiểm kê công trình trên các map dân cư đang chạy

Đối chiếu bản đồ ở `js/data/thanh-thach.js`, `thanh-khe.js`, `thanh-van.js`,
`lam-giang.js`, `lac-nhat.js` với ảnh `assets/town/` trên main ngày 14/12/2026. Đây là kiểm kê
**công trình hoàn chỉnh**; sạp, NPC, lò đứng riêng và ZIP mảnh không được tính.

| Map / bối cảnh | Công trình đang dùng | Ảnh mới và phần cần làm tiếp |
| --- | --- | --- |
| Thanh Thạch Thôn · đồng bằng, lũy tre, ao và ruộng | Nhà thợ gốm, xưởng dệt, khách điếm, đình, sạp chợ; thợ rèn là NPC | Ảnh nguồn lò rèn, tạp hóa, quầy thuốc, nhà dân và kho lúa. Còn bố trí trên map, biến thể nhà dân và cổng làng khi chốt khe lũy. |
| Thanh Khê Trấn · suối, chợ, đồi chè | Nhà khách, xưởng đèn/ép, lò gốm, đình, nhiều sạp; thợ rèn là NPC | Ảnh nguồn ba dịch vụ, nhà dân và trà quán. Còn bến chợ, biến thể nhà ven suối và kiểm tỷ lệ trong game. |
| Thanh Vân Huyện · núi lạnh, tuyết, đèo và hồ băng | Nhà dân, khách điếm, kho củi, nhà tắm khoáng và sạp dược | Ảnh nguồn ba dịch vụ, nhà dân phủ tuyết và kho vật tư. Còn cổng huyện, lũy tuyết đúng hướng bốn cửa và tích hợp vào map. |
| Lâm Giang Huyện · khúc sông, ba cầu, bến | Nhà dân, quán cơm, xưởng ép/đèn, lò gốm, nhiều sạp | Ảnh nguồn ba dịch vụ, nhà dân chân đá cao và kho bến. Còn nhà thuyền và kiểm ba đường vào từ cầu. |
| Lạc Nhật Thôn · ốc đảo sa mạc, hồ giữa làng, đường vòng và chợ đoàn buôn phía đông | Chòi mái lá, kho đất sỏi, nhà thợ gốm, sạp chợ; thợ rèn là NPC và lò gốm dùng tạm | Ảnh nguồn nhà dân, lò rèn, tạp hóa, quầy thuốc, nhà hội và cổng ốc đảo trong `assets/buildings/complete/lac_nhat_thon/`. Còn xác định vị trí cổng tại hai trục thoát, footprint và thay các công trình dùng tạm trong map. |

Các ảnh nguồn nằm trong `assets/buildings/complete/<map>/`. Chúng qua kiểm
cơ bản về bố cục hai mặt và nền trong; **chưa đo footprint, cửa, va chạm,
che khuất hoặc thay placeholder trong map**. Trước tích hợp phải đặt vào đúng
vị trí trên bản đồ 300×300, kiểm ô 64×32 và camera theo nhân vật. Nếu góc ảnh
hoặc kích thước lệch, vẽ lại thay vì ép xoay/kéo ảnh.

**Đính chính:** Lạc Nhật Thôn đã có map chạy `lang_oc_dao` và được nạp từ
`js/data/lac-nhat.js` trong `index.html`. Cửu Long Trấn chỉ có trong quy
hoạch Sơn Hà Xã Tắc, chưa có map chạy. Không gán nhà của năm map trên cho
Cửu Long khi chưa chốt địa hình và kiến trúc riêng.
