# Quy chuẩn dựng map chơi 2.5D isometric — Sơn Hà Xã Tắc

**Trạng thái:** chủ game đã duyệt nguyên tắc ngày 13/12/2026. Áp dụng khi thiết kế, vẽ tài nguyên, dựng lại hoặc chỉnh sửa bất kỳ map chơi nào. Đọc cùng [chuẩn camera](isometric-camera-standard.md) và **[quy chuẩn tài nguyên và va chạm V2](assets/isometric-asset-collision-standard-v2.md)** (bổ sung ngày 18/12/2026; hợp đồng tích hợp mục tiêu, QA, thứ tự nâng cấp). Đây là yêu cầu sản xuất, không phải tuyên bố rằng các map hiện tại đã đạt chuẩn.

## 1. Hai loại tham chiếu, một cảnh chơi

- Bảy ảnh toàn cảnh tham khảo cho **địa lý, mạng đường, mật độ, phân khu và bản sắc từng nơi**: đô thành/cung điện, Thanh Đô giữa rừng núi, Tuyền Châu ven biển, Dương Châu, Tương Dương giữa núi, Đại Lý phủ mở giữa đồng cỏ và Phượng Tường vùng khô hạn. Các tên trong ảnh là tham chiếu bố cục, không đổi tên map Sơn Hà Xã Tắc sang tên game tham khảo.
- Hai ảnh gameplay người dùng cung cấp (ảnh chụp sân lát đá đông nhân vật và cảnh đường đất cạnh nhà) là **chuẩn cảm giác góc nhìn khi chơi**: camera theo nhân vật, thấy một phần map ở tỷ lệ gameplay; thấy mái và hai mặt của công trình, đọc rõ dáng nhân vật, đường, cửa và chiều cao vật thể. Nhãn NPC/địa điểm là lớp giao diện, không phải đồ họa mặt đất.
- Ảnh toàn cảnh dùng để duyệt bố cục, không cắt thành một ảnh nền lớn để cho nhân vật đi trên đó. Cảnh chạy được phải ghép từ tile nền, mảnh chuyển tiếp và sprite/vật thể có tọa độ, chân chạm đất, va chạm và che khuất.
- Ảnh chụp của game tham khảo không chứng minh cấu trúc dữ liệu hay góc camera vật lý của game đó. Chỉ dùng những đặc điểm quan sát được làm mục tiêu thị giác; không sao chép nguyên asset.

## 2. Chuẩn kỹ thuật hiện hành và bước chốt thị giác

- Runtime hiện tại: `TILE_W = 64`, `TILE_H = 32` trong `js/core.js`; `js/map.js` chiếu tọa độ đất thành `X = (tx - ty) × 32`, `Y = (tx + ty + 1) × 16` trước khi dịch camera. Hai trục màn hình là `(32,16)` và `(-32,16)`. Mặt đất hiển thị tỷ lệ **2:1**. Thiết kế bản mẫu trên đúng lưới này.
- Game vẽ sprite 2D; không có camera 3D đặt pitch thực. Quy ước 45° phương ngang/30° so với mặt phẳng đất trong tài liệu camera chỉ là **hướng dẫn dựng hình tương đương**, không phải một góc vật lý đã được đo từ ảnh tham khảo hay thông số phải giữ bằng mọi giá. Góc nghiêng cạnh hình thoi ≈26,565° cũng không phải pitch.
- Phải ráp **một khu mẫu trong game** với nhân vật, đường, nhà, cây, cổng và vùng che rồi so trực quan với hai ảnh gameplay. Nếu 2:1 tạo cảm giác nhìn quá cao/thấp, đánh giá nền và sprite; mọi thay đổi phép chiếu cần chốt đồng bộ trước khi sản xuất hàng loạt map/tài nguyên. Không suy từ tranh toàn cảnh rằng góc gameplay đã đúng.
- Kích thước 64×32 là ô **hiển thị**, không phải trần phân giải ảnh nguồn. Ảnh nguồn phải đủ nét ở mức hiển thị/zoom cần dùng, alpha sạch, nhất quán kích thước, hướng sáng, vật liệu và điểm neo chân. Nhân vật, NPC, ngựa, quái, nhà, cây, cầu, tường và đạo cụ trong thế giới phải cùng một góc nhìn. Ảnh UI không chịu ràng buộc này.

## 3. Thiết kế thế giới trước từng map

1. Dùng **một** địa đồ Sơn Hà Xã Tắc để chốt toàn bộ nút và tuyến: thôn, trấn, huyện, thành, đế đô, mười tông môn và các vùng quái. Mỗi lối ra map phải có nút đích hợp lý trong địa lý chung.
2. Mỗi tuyến phải có cặp `map nguồn / ô ra / map đích / ô đến`, đường tiếp cận ở hai đầu và chiều quay lại. Lối một chiều hoặc cần mở khóa phải là luật được ghi rõ. Không đặt cổng trên nước, vách hay ô chặn; không để đường cụt ở biên như thể còn map phía sau.
3. Tuyến chỉ được báo đã mở khi hai map và hai đầu cổng chạy được. D03 Cửu Long Trấn và D09 Thanh Long Thành từng là quy hoạch; trước khi báo hoàn thành toàn thế giới phải dựng map/cổng thật và kiểm lại trạng thái các tuyến hiện có. Không biến một bản vẽ mạng đường thành lời khẳng định game đã có đủ map.
4. Tên hiển thị dùng tên Sơn Hà Xã Tắc. Giữ ID map hiện có để bảo toàn vị trí lưu, nhiệm vụ, cổng và logic client/server; nếu buộc đổi ID phải có di chuyển dữ liệu. Mọi map do cả client và server dùng phải đồng bộ mặt bằng, vùng chặn, spawn và portal.
5. Mỗi địa điểm có hồ sơ địa hình, khí hậu, chức năng, điểm nhấn và bố cục riêng. Không sao một mặt bằng vuông, đổi màu hoặc đổi tên để tạo mọi thôn, thành, sơn môn. Thành có thể có tường/cung; thôn có thể mở; cảng cần bến và bờ; sơn môn có núi, sân và lối tiếp cận phù hợp.

## 4. Vẽ quy hoạch trước; mặt bằng và cảnh chạy phải khớp hình đã duyệt

Cho **từng map**, tạo:

1. **Hình quy hoạch toàn cảnh isometric trước khi dựng map**: vẽ rõ khu sinh hoạt, tỷ lệ sân/quảng trường so với nhà và nhân vật, mạng đường, nước, cầu, cổng, ranh an toàn, các bãi quái bao quanh. Hình phải cho thấy map phục vụ nhiều người chơi cùng lúc; không dùng một tranh phong cảnh đẹp nhưng thiếu chỗ đứng, chỗ đi và chỗ đánh. Chủ game duyệt bố cục này trước khi đặt hàng loạt tile/sprite hoặc thay runtime. Đây là concept quy hoạch, chưa phải mặt bằng chính xác hay ảnh nền game.
2. **Mặt bằng có lưới và tọa độ từ hình đã duyệt**: kích thước/rìa map; địa hình và cao độ; khu an toàn, khu quái; cổng/spawn; mạng đường và bề rộng từng đoạn; cầu/bậc/dốc; nền sân; footprint nhà/tường/cây; cửa và ô đứng tương tác; NPC; vùng đi được, vùng chặn và điểm sinh quái. Ghi diện tích thực đi được sau khi trừ vật chặn, sức chứa dự kiến theo từng khu, đường thoát và các điểm nghẽn. Đây là nguồn để dựng và kiểm, không chỉ là tranh mỹ thuật.
3. **Bản xem toàn cảnh isometric sinh từ mặt bằng** để đối chiếu với hình quy hoạch đã duyệt về hình dáng, tỷ lệ, mật độ, phân khu và đường đi. Nếu hai bản khác nhau, sửa mặt bằng hoặc trình lại thay đổi để duyệt; không tự coi bản xem dữ liệu là concept được duyệt. Không dùng ảnh concept để thay thế dữ liệu tile/va chạm hoặc làm một ảnh nền lớn.
4. Danh sách **tuyến và vùng kiểm thử**: từ mọi cổng đến sân, NPC, cửa hiệu, bãi quái, cầu, các lối ra và chiều quay về; thêm tuyến cho người đi bộ, người cưỡi ngựa và dòng người đông. Khi sửa bố cục, cập nhật cả hình quy hoạch, mặt bằng và bản xem.

Thiết kế theo thứ tự: **mục tiêu sức chứa và hoạt động → hình quy hoạch toàn cảnh để duyệt → mặt bằng lưới → kiểm kê/tạo đủ tài nguyên đúng bối cảnh → dựng khu mẫu → dựng cảnh → trang trí**. Trong hình và mặt bằng, chốt địa hình rồi đường/cổng/cầu, phân khu, footprint và cửa trước đồ nhỏ. Đường quyết định chỗ đặt nhà; nhà và đồ trang trí không được tự cắt đường. Bề rộng đường chốt bằng số ô và thử với kích thước nhân vật, ngựa, tổ đội và đám đông; không gán một bề rộng cố định cho mọi loại đường trước khi thử gameplay.

## 5. Kiểm kê và sản xuất đủ bộ tài nguyên cho đúng bối cảnh

- Sau khi chốt mặt bằng và trước khi ráp cảnh, lập **danh mục tài nguyên của chính map đó**: mã/loại, vị trí hoặc phân khu dùng, kích thước hiển thị, footprint, điểm neo chân, hướng nhìn, lớp vẽ, va chạm, trạng thái sẵn có/thiếu/chờ duyệt. Gắn danh mục với dữ liệu map để asset nào được đặt cũng có nguồn và vai trò rõ ràng.
- Kiểm kê đủ các nhóm mà mặt bằng cần: **nền và chuyển tiếp** (đất, đường, mép đường, góc, nước/băng/tuyết/cát/đá và bờ tương ứng); **địa hình nhiều cao độ** (vách, dốc, bậc, cầu, đầu cầu); **công trình** (thân, mái, cửa, hai hướng tường, góc, cổng, biến thể); **cảnh quan/đạo cụ** (cây, bụi, đá, hàng hóa, đèn, dấu địa phương); **NPC/quái tương ứng** nếu chúng xuất hiện trong vùng. Không coi một sprite đơn lẻ là đủ khi còn thiếu mảnh nối, góc, cửa, biến thể hoặc lớp che cần để ráp cảnh liên tục.
- **Thiếu asset phù hợp thì tạo mới đầy đủ phần còn thiếu cho map trước khi coi khu vực đó là hoàn thiện.** Ví dụ vùng băng giá cần mặt đất tuyết/băng, đường và mép phủ tuyết, bờ/vách, cây và đá chịu lạnh, cầu, mái/tường/cổng có xử lý tuyết, cùng các mảnh chuyển tiếp sang vùng bên cạnh. Không lấy cây xương rồng, mái đất, tường cát hoặc công trình sa mạc chỉ vì kho có sẵn; đổi màu một sprite sa mạc cũng không tự biến cấu trúc của nó thành tài nguyên băng giá.
- Tài nguyên dùng chung chỉ được tái sử dụng khi **thực sự hợp địa lý, khí hậu, kiến trúc và chức năng** ở cả hai map, và vẫn khớp bộ đồ họa của vùng nhận. Cùng một map phải thống nhất chất liệu, độ chi tiết, đường nét, bảng màu, ánh sáng, tỷ lệ, góc 2:1, hai mặt nhìn thấy, footprint và pivot. Không chắp vá nhiều bộ khác phong cách để lấp chỗ trống; không dùng placeholder làm bản nghiệm thu mỹ thuật.
- Có thể dựng khu mẫu bằng asset tạm để kiểm mặt bằng và va chạm, nhưng phải ghi rõ là **bản nháp kỹ thuật**. Trước khi duyệt cảnh cuối, thay toàn bộ asset tạm, kiểm từng mảnh chuyển tiếp/cạnh/góc trong map, xem cạnh nhân vật ở camera gameplay và kiểm ở mức zoom thực tế: nét, alpha, bóng, lớp che, tỷ lệ và chân chạm đất.
- **Không đưa tấm đế sa bàn vào cảnh.** Nhiều cây, bụi, đá trong gói được vẽ trên một tấm đế đất vuông có cạnh dày; đặt xuống nền game trông như mảnh đất ghép nổi cao. Mọi ảnh cảnh quan/đạo cụ mới phải được xét đế và ghi vào `tools/plinths.json` trước khi dùng: `strip` (đo đỉnh trái L, đỉnh phải R, mũi trước A của mặt đế theo tỉ lệ ảnh; công cụ đóng gói tự cắt hai mặt cạnh và làm mép mặt đế tan dần vào nền, giữ nguyên thân/tán), `slab` (có đế nhưng chưa xử lý: không được đặt vào map), `none` (không có đế ghép; chân đá/rễ tự nhiên, bệ/sàn là kết cấu thật của đồ dựng). Kiểm lại bằng ảnh chụp trong game: gốc cây phải chạm thẳng mặt nền.
- Khi thiếu một họ tài nguyên, sản xuất theo **bộ có thể ráp được** và cập nhật manifest: bản gốc độ phân giải đủ cao, biến thể hợp lý, mảnh theo hai hướng/góc, PNG/WebP nền trong cho vật thể, quy tắc anchor/footprint/collision/layer và ví dụ đặt thử trong cảnh. Không tích hợp hàng loạt khi mẫu asset chưa được duyệt trực quan.

## 6. Dựng nền, địa hình và cao độ

- Ghép tile/mảnh địa hình trên lưới: đất, cỏ, cát, đá, sân lát, nước, nền cầu; có mảnh chuyển tiếp, mép đường, bờ nước và góc nối. Giữ nền liền mạch, nét khi zoom, tránh ô lặp thành bàn cờ và biên chặn răng cưa.
- Đường chính nối cổng với sân và nơi thiết yếu; đường phụ nối khu ở, cửa hiệu và bãi quái; đường vòng giúp đi tiếp mà không phải quay vào một ngõ cụt. Đường rừng/sa mạc mềm theo địa hình nhưng vẫn có hành lang đi được liên tục.
- Nước, vách, núi, tường phải chặn thực. Chỉ ô cầu/bến/bậc được thiết kế mới mở lối qua chướng ngại; hai đầu cầu ăn khớp cả đường, mặt cầu và độ cao. Với tầng cao/chồng tầng, lưu cao độ và kết nối lên/xuống trong logic, tránh chỉ vẽ hình cao hơn nhưng nhân vật vẫn đi ở mặt đất.
- Chừa khoảng rộng ở cổng và spawn để người chơi tới nơi không bị kẹt. Map lớn có thể dựng/chia vùng để tối ưu, nhưng ranh nội bộ không được lộ như một đường cắt cảnh.

## 7. Công trình, lớp vẽ và che khuất

- Đặt **footprint trước sprite**. Chân nhà/tường/cột/gốc cây chặn đúng diện tích tiếp xúc mặt đất; mái và tán có thể vượt footprint nhưng không chặn toàn ảnh chữ nhật. Cửa mở ra ô đi được, NPC/quầy có ô đứng tương tác.
- Công trình isometric có mái/mặt trên và hai mặt nhìn thấy theo cùng phép chiếu. Tường theo hai trục cần mảnh hướng riêng, góc trong/ngoài, cổng và điểm kết thúc; chân tường bám lưới và liền với góc/cổng. Không tùy tiện lật một mảnh bất đối xứng để giả hướng khác.
- Dữ liệu/lớp hiển thị tách: (1) nền, nước, đường; (2) vùng chặn/cao độ; (3) vật thấp; (4) thân nhà, nhân vật, NPC, quái sắp theo chân và cao độ; (5) mái/tán/vòm ở lớp che. Khi nhân vật đi sau vật thì bị che đúng; khi đi trước thì hiện trước. Mái che nhân vật quá mức phải có giải pháp trong game như cắt/mờ có điều kiện.
- Bố trí công trình thành cụm có chức năng và lối nhìn thông thoáng: sân tụ họp không bị cột/quầy chắn giữa; nhà bám mép đường, mặt tiền và cửa hướng đúng; khoảng ngõ, thềm, sân và bờ nước được thiết kế trước đồ nhỏ. Trang trí có chủ đích theo vùng, không rải ngẫu nhiên toàn map hoặc chèn lên hành lang di chuyển.

## 8. Sinh vật, NPC và tương tác

**Quy tắc 1 — khu sinh hoạt cho map đông người.** Thôn/trấn/huyện là nơi nhiều người chơi cùng xuất hiện, gặp nhau và hoạt động, không phải một cụm nhà để ngắm. Thiết kế sân hoặc quảng trường trung tâm **rộng và thật sự đi/đứng được** sau khi trừ công trình, tán cây, đạo cụ và hàng quán. Chừa vùng thông thoáng cho giao dịch, tập trung tổ đội, nhận/trả nhiệm vụ và sự kiện theo mùa; vị trí sân khấu, trang trí lễ hội và NPC sự kiện phải có chỗ dự phòng để bật/tắt mà không chặn giao thông thường ngày. Đặt NPC nhiệm vụ, dược phẩm, vật tư, rèn đúc, mua bán và sứ giả tông môn theo các mép hoặc cụm chức năng quanh sân, có chỗ đứng tương tác, hàng chờ và nhiều đường tiếp cận; không nhồi NPC/quầy vào giữa sân hoặc ngay điểm xuất hiện. Cổng, cầu, đường vào/ra và khu dịch vụ phải có đường thay thế hoặc đủ bề rộng để dòng người, ngựa và tổ đội không nghẽn. Ghi mục tiêu số người đồng thời của **toàn map và từng vùng tụ tập**, diện tích đi được và các điểm nghẽn; thử bằng mật độ người thực tế trước khi chốt, không lấy kích thước sân theo cảm giác từ tranh.

**Quy tắc 2 — bãi quái rộng bao quanh vùng an toàn.** Bố trí khu sinh hoạt an toàn ở giữa hoặc ở lõi có các lối ra phù hợp địa hình; nhiều khu săn **phân bố xung quanh bên ngoài**, chia thành các phân khu đủ rộng cho nhiều người và tổ đội đánh cùng lúc. Mỗi phân khu có nhiều cụm quái và khoảng trống để di chuyển, né đòn, hồi sinh; khoảng cách sinh quái, mật độ và sức chứa được kiểm theo số người đồng thời dự kiến. Có nhiều lối nối từ lõi và đường vòng giữa các bãi, tránh một cổng/cầu duy nhất gây tắc; mép nước, núi và rừng vẫn chặn đúng, chỉ mở lối ở vị trí được thiết kế. Quái không sinh trong vùng an toàn, sân, nhà, cổng, nước, điểm dịch chuyển hoặc sát NPC buôn bán. Kiểm đường từ sân đến từng phân khu, đường trở về và tình huống nhiều nhóm cùng đánh; không coi một vành đất ngẫu nhiên rải vài đám quái là bãi săn hoàn thành.

**Tối thiểu cho mỗi thôn.** Mỗi thôn bắt buộc có **một lò rèn, một tiệm tạp hóa và một quầy thuốc** trong khu an toàn, có công trình/quầy và NPC hoặc điểm tương tác riêng, cửa tiếp cận được từ đường hoặc sân, khoảng đứng và hàng chờ không lấn sân chính. Chỉ thêm dịch vụ khác khi có thiết kế tiếp theo được duyệt. Quy hoạch phần đất bên ngoài thôn **rộng và liên tục hơn lõi nhà ở**, chia thành nhiều bãi quái bao quanh vùng an toàn; các bãi có diện tích đi và đánh thực sau khi trừ vật cản, nhiều lối ra/vòng kết nối, không dồn người vào một cửa hẹp. Hình quy hoạch phải thể hiện ba dịch vụ và diện tích bãi quái rõ ràng trước khi dựng mặt bằng; ảnh minh họa chỉ là bước duyệt, sức chứa thực phải đo trên map chạy được.

- NPC đặt ở vị trí hợp lý, tiếp cận được từ đường hoặc sân; không đứng trong vật chặn. Các dịch vụ và sứ giả cần có vị trí hiển thị rõ trên bản đồ/minimap nhưng vẫn giữ sân trống.
- Nhãn NPC, icon, chấm bản đồ và tên khu là UI gắn với dữ liệu vị trí; không coi sự hiện diện của nhãn trên ảnh toàn cảnh là bằng chứng rằng cảnh chơi đã có NPC/lối đi hợp lệ.

## 9. Điều khiển, liên thông và kiểm thử

- Click-to-move phải đến ô được nhấn hoặc ô đi được gần nhất khi đích bị chặn; đi tám hướng không xuyên góc tường/cây. Nhân vật, ngựa và bot không xuyên chân nhà, cửa đóng, cây, mép nước hoặc vùng cao không có lối lên.
- Vật cản động/cửa đóng cần cập nhật đường đi và tìm lại lộ trình; có cách thoát kẹt. Kiểm điểm đến, điểm đứng gần NPC, qua cầu, bậc, cổng và đường về. Camera theo nhân vật; minimap phản ánh đúng nền, chướng ngại, lối đi và cổng.
- Kiểm tự động: mọi portal tham chiếu map có thật, cặp hai chiều theo luật, spawn đi được, NPC/bãi quái/cổng có đường từ điểm vào; không đường xuyên nước ngoài cầu, không footprint đè đường. Kiểm cả dữ liệu client/server và bản lưu cũ.
- Kiểm **trong game bằng mắt** ở camera gameplay: tỷ lệ nhân vật với nhà/cây/đường; góc nhìn so hai ảnh tham khảo; lớp che; độ nét ở zoom thực; cảm giác đông người/ngựa và hiệu năng. Bài kiểm A* đạt hoặc tranh toàn cảnh đẹp không thay cho bước này.
- Kiểm tải theo **mục tiêu người đồng thời đã ghi cho từng map/khu**: mô phỏng dòng người tại spawn, sân, NPC, cổng/cầu, khi mở sự kiện và nhiều tổ đội săn ở các phân khu ngoài rìa. Đo khả năng tiếp cận dịch vụ, lối đi/đường thoát, mật độ quái, số người bị dồn tại điểm nghẽn, FPS và tải đồng bộ máy chủ; điều chỉnh diện tích, đường và số cụm quái nếu chưa đạt. Không tuyên bố chịu được hàng nghìn người từ ảnh toàn cảnh hoặc kiểm thử một nhân vật.

## 10. Cổng nghiệm thu và thứ tự triển khai

1. Duyệt mạng địa lý, **hình quy hoạch toàn cảnh** có không gian sinh hoạt và vành bãi săn, sau đó duyệt mặt bằng lưới và bản xem sinh từ mặt bằng của **một map mẫu**.
2. Dựng **một khu mẫu** có cổng → đường → sân → nhà/NPC → cầu hoặc lối ra bãi; đưa nhân vật vào và so ảnh gameplay. Chốt phép chiếu cảm nhận, tỷ lệ, art, va chạm và che khuất tại đây.
3. Chỉ khi khu mẫu đạt mới hoàn thành map đó; sau đó áp **cùng quy trình và chuẩn hình học** cho các map khác, với bố cục riêng của từng nơi.
4. Mỗi map đạt năm cổng: **hình quy hoạch và mặt bằng được duyệt; bộ tài nguyên đúng bối cảnh đủ và đồng bộ; cảnh đang chơi được duyệt; tuyến liên vùng được kiểm; sức chứa khu sinh hoạt và bãi quái đạt mục tiêu đồng thời qua kiểm tải**. Toàn thế giới chỉ hoàn thành khi mọi nút/tuyến dự kiến có thể đi và quay về đúng luật.

**Định nghĩa hoàn thành:** bản vẽ khớp cảnh chạy; góc gameplay giống mục tiêu người dùng duyệt; map có địa hình/bản sắc riêng và bộ tài nguyên đúng bối cảnh, đủ mọi mảnh cần dùng; nền và sprite rõ nét; mọi nơi cần đến đều đi được; va chạm, che khuất, camera, minimap và cổng hai chiều hoạt động đúng. Không mô tả một bản nháp topology, hình concept hoặc map chỉ mới có tên trên địa đồ là map hoàn thiện.


## 11. Bổ sung bắt buộc ASSET-COLLISION-V2

Mọi tài nguyên mới/sửa và mọi chỉnh sửa vùng chặn phải áp dụng [quy chuẩn tài nguyên và va chạm V2](assets/isometric-asset-collision-standard-v2.md). Không tự mở chân vật thể để nối đường, kể cả khi NPC/cổng không tới được; báo lỗi bố cục và để chủ game quyết định. Explicit geometry đã duyệt, phép biến đổi, trạng thái, tầng và clearance là nguồn dữ liệu ưu tiên; giữ tương thích map cũ. Chỉ báo từng hạng mục runtime đã hoàn thành sau khi thực thi và có bằng chứng kiểm thử tương ứng.

## Bổ sung ASSET-GEOMETRY-V3 (18/12/2026) — sàng lọc và lắp ghép

Áp dụng [chuẩn hình học V3](assets/isometric-geometry-standard-v3.md) bên cạnh V2. Trước khi ráp map, kiểm registry theo ID và mọi hướng/variant; dùng bảng [kiểm định kho](assets/isometric-inventory-audit-v3.template.csv) để ghi A/B/C/D/NOT_CHECKED, ảnh/guide đo, map phụ thuộc, thay thế và kết quả GEO/ART/COL. Số 407 ở một screenshot chưa phải kiểm kê đã hoàn tất. Module nền/tường/cổng/cầu/bậc phải dùng socket cùng tọa độ, hướng normal đối diện, cao độ và lớp; kiểm cảnh nối, góc, luồng đi, không nối tự động. Footprint/snap không suy từ pixel toàn sprite và không đục chặn. Tài nguyên sai hướng/mép cách ly khỏi đặt mới, giữ map và ID cũ đến khi asset thay thế được kiểm và duyệt; tuyệt đối không xóa tài nguyên đang có tham chiếu. Không thay camera hoặc map chỉ để hợp ảnh sai; ưu tiên vẽ lại theo guide. Lấy manifest/project đang dùng, không nhập các số từ baseline skill. Không tự công nhận các map/407 mục hiện có là đã đạt V3.
