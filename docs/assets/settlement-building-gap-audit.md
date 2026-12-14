# Kiểm kê công trình trên các map dân cư đang chạy

Đối chiếu bản đồ ở `js/data/thanh-thach.js`, `thanh-khe.js`, `thanh-van.js`,
`lam-giang.js` với ảnh `assets/town/` tại main ngày 14/12/2026. Đây là kiểm kê
**công trình hoàn chỉnh**; sạp, NPC, lò đứng riêng và ZIP mảnh không được tính.

| Map / bối cảnh | Công trình đang dùng | Công trình còn thiếu đúng công năng và khí hậu |
| --- | --- | --- |
| Thanh Thạch Thôn · đồng bằng, lũy tre, ao và ruộng | Nhà thợ gốm, xưởng dệt, khách điếm, đình, sạp chợ; thợ rèn là NPC | Lò rèn, tiệm tạp hóa, quầy thuốc nguyên nhà. Ba ảnh nguồn tại `assets/buildings/complete/thanh_thach_thon/`, chưa ghép map; thêm cổng làng đúng góc khi chốt vị trí khe lũy. |
| Thanh Khê Trấn · suối, chợ, đồi chè | Nhà khách, xưởng đèn/ép, lò gốm, đình, nhiều sạp; thợ rèn là NPC | Lò rèn trấn ven suối, tạp hóa, quầy thuốc nguyên nhà; nhà dân và bến chợ đồng bộ nếu ảnh hiện tại không đạt tỷ lệ lúc chạy. |
| Thanh Vân Huyện · núi lạnh, tuyết, đèo và hồ băng | Nhà dân, khách điếm, kho củi, nhà tắm khoáng và sạp dược | Lò rèn tuyết, tạp hóa vùng lạnh, hiệu thuốc vùng lạnh nguyên nhà; cổng huyện và các đoạn lũy tuyết đúng hướng tại bốn cửa. Không dùng mái vùng đồng bằng. |
| Lâm Giang Huyện · khúc sông, ba cầu, bến | Nhà dân, quán cơm, xưởng ép/đèn, lò gốm, nhiều sạp | Lò rèn ven sông, tạp hóa và hiệu thuốc nguyên nhà; kho bến và nhà thuyền gắn bờ cao, cổng đón ba tuyến cầu nếu cần theo quy hoạch. |

Các ảnh nguồn chỉ qua kiểm cơ bản về bố cục hai mặt và nền trong. Chưa đo
footprint, cửa, va chạm/che khuất hoặc thay placeholder trong map. Trước tích
hợp phải đặt vào đúng vị trí trên bản đồ 300×300, kiểm 64×32 và camera theo
nhân vật; nếu góc ảnh hoặc kích thước lệch, vẽ lại chứ không ép xoay/kéo ảnh.
