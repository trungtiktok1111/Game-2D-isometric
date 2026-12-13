# Quy chuẩn dựng map chơi 2.5D isometric — Sơn Hà Xã Tắc

**Trạng thái:** chủ game đã duyệt nguyên tắc ngày 13/12/2026. Áp dụng khi thiết kế, vẽ tài nguyên, dựng lại hoặc chỉnh sửa bất kỳ map chơi nào. Đọc cùng [chuẩn camera](isometric-camera-standard.md). Đây là yêu cầu sản xuất, không phải tuyên bố rằng các map hiện tại đã đạt chuẩn.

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

## 4. Hai bản thiết kế phải khớp trước khi thay runtime

Cho **từng map**, tạo:

1. **Mặt bằng có lưới và tọa độ**: kích thước/rìa map; địa hình và cao độ; khu an toàn, khu quái; cổng/spawn; mạng đường và bề rộng từng đoạn; cầu/bậc/dốc; nền sân; footprint nhà/tường/cây; cửa và ô đứng tương tác; NPC; vùng đi được, vùng chặn và điểm sinh quái. Đây là nguồn để dựng và kiểm, không chỉ là tranh mỹ thuật.
2. **Bản xem toàn cảnh isometric** dựng từ cùng mặt bằng để người dùng duyệt hình dáng, tỷ lệ, mật độ, phối cảnh và bản sắc. Không dùng ảnh concept để thay thế dữ liệu tile/va chạm, cũng không đưa ảnh concept sai góc vào runtime.
3. Danh sách **tuyến và vùng kiểm thử**: từ mọi cổng đến sân, NPC, cửa hiệu, bãi quái, cầu, các lối ra và chiều quay về. Khi sửa bố cục, cập nhật cả mặt bằng lẫn bản xem, tránh cảnh chơi khác bản vẽ đã duyệt.

Thiết kế theo thứ tự: **địa hình → trục đường/cổng/cầu → phân khu → footprint và cửa → kiểm kê/tạo đủ tài nguyên đúng bối cảnh → dựng cảnh → trang trí**. Đường quyết định chỗ đặt nhà; nhà và đồ trang trí không được tự cắt đường. Bề rộng đường chốt bằng số ô và thử với kích thước nhân vật, ngựa, tổ đội; không gán một bề rộng cố định cho mọi loại đường trước khi thử gameplay.

## 5. Kiểm kê và sản xuất đủ bộ tài nguyên cho đúng bối cảnh

- Sau khi chốt mặt bằng và trước khi ráp cảnh, lập **danh mục tài nguyên của chính map đó**: mã/loại, vị trí hoặc phân khu dùng, kích thước hiển thị, footprint, điểm neo chân, hướng nhìn, lớp vẽ, va chạm, trạng thái sẵn có/thiếu/chờ duyệt. Gắn danh mục với dữ liệu map để asset nào được đặt cũng có nguồn và vai trò rõ ràng.
- Kiểm kê đủ các nhóm mà mặt bằng cần: **nền và chuyển tiếp** (đất, đường, mép đường, góc, nước/băng/tuyết/cát/đá và bờ tương ứng); **địa hình nhiều cao độ** (vách, dốc, bậc, cầu, đầu cầu); **công trình** (thân, mái, cửa, hai hướng tường, góc, cổng, biến thể); **cảnh quan/đạo cụ** (cây, bụi, đá, hàng hóa, đèn, dấu địa phương); **NPC/quái tương ứng** nếu chúng xuất hiện trong vùng. Không coi một sprite đơn lẻ là đủ khi còn thiếu mảnh nối, góc, cửa, biến thể hoặc lớp che cần để ráp cảnh liên tục.
- **Thiếu asset phù hợp thì tạo mới đầy đủ phần còn thiếu cho map trước khi coi khu vực đó là hoàn thiện.** Ví dụ vùng băng giá cần mặt đất tuyết/băng, đường và mép phủ tuyết, bờ/vách, cây và đá chịu lạnh, cầu, mái/tường/cổng có xử lý tuyết, cùng các mảnh chuyển tiếp sang vùng bên cạnh. Không lấy cây xương rồng, mái đất, tường cát hoặc công trình sa mạc chỉ vì kho có sẵn; đổi màu một sprite sa mạc cũng không tự biến cấu trúc của nó thành tài nguyên băng giá.
- Tài nguyên dùng chung chỉ được tái sử dụng khi **thực sự hợp địa lý, khí hậu, kiến trúc và chức năng** ở cả hai map, và vẫn khớp bộ đồ họa của vùng nhận. Cùng một map phải thống nhất chất liệu, độ chi tiết, đường nét, bảng màu, ánh sáng, tỷ lệ, góc 2:1, hai mặt nhìn thấy, footprint và pivot. Không chắp vá nhiều bộ khác phong cách để lấp chỗ trống; không dùng placeholder làm bản nghiệm thu mỹ thuật.
- Có thể dựng khu mẫu bằng asset tạm để kiểm mặt bằng và va chạm, nhưng phải ghi rõ là **bản nháp kỹ thuật**. Trước khi duyệt cảnh cuối, thay toàn bộ asset tạm, kiểm từng mảnh chuyển tiếp/cạnh/góc trong map, xem cạnh nhân vật ở camera gameplay và kiểm ở mức zoom thực tế: nét, alpha, bóng, lớp che, tỷ lệ và chân chạm đất.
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

- NPC đặt ở vị trí hợp lý, tiếp cận được từ đường hoặc sân; không đứng trong vật chặn. Các điểm trao đổi, nhiệm vụ, dược, vật tư, rèn, sứ giả và chỗ ngựa phải tìm thấy được mà vẫn giữ sân sinh hoạt trống.
- Bãi săn nằm ngoài vùng an toàn, có không gian giao chiến và nhiều cụm sinh phân tán cho nhiều tổ đội. Quái không sinh trong nhà, trên cổng, nước hoặc khu buôn bán. Đường từ sân/khu dân cư đến mỗi bãi, đường vòng giữa bãi và đường trở về đều thông.
- Nhãn NPC, icon, chấm bản đồ và tên khu là UI gắn với dữ liệu vị trí; không coi sự hiện diện của nhãn trên ảnh toàn cảnh là bằng chứng rằng cảnh chơi đã có NPC/lối đi hợp lệ.

## 9. Điều khiển, liên thông và kiểm thử

- Click-to-move phải đến ô được nhấn hoặc ô đi được gần nhất khi đích bị chặn; đi tám hướng không xuyên góc tường/cây. Nhân vật, ngựa và bot không xuyên chân nhà, cửa đóng, cây, mép nước hoặc vùng cao không có lối lên.
- Vật cản động/cửa đóng cần cập nhật đường đi và tìm lại lộ trình; có cách thoát kẹt. Kiểm điểm đến, điểm đứng gần NPC, qua cầu, bậc, cổng và đường về. Camera theo nhân vật; minimap phản ánh đúng nền, chướng ngại, lối đi và cổng.
- Kiểm tự động: mọi portal tham chiếu map có thật, cặp hai chiều theo luật, spawn đi được, NPC/bãi quái/cổng có đường từ điểm vào; không đường xuyên nước ngoài cầu, không footprint đè đường. Kiểm cả dữ liệu client/server và bản lưu cũ.
- Kiểm **trong game bằng mắt** ở camera gameplay: tỷ lệ nhân vật với nhà/cây/đường; góc nhìn so hai ảnh tham khảo; lớp che; độ nét ở zoom thực; cảm giác đông người/ngựa và hiệu năng. Bài kiểm A* đạt hoặc tranh toàn cảnh đẹp không thay cho bước này.

## 10. Cổng nghiệm thu và thứ tự triển khai

1. Duyệt mạng địa lý và hai bản thiết kế của **một map mẫu**.
2. Dựng **một khu mẫu** có cổng → đường → sân → nhà/NPC → cầu hoặc lối ra bãi; đưa nhân vật vào và so ảnh gameplay. Chốt phép chiếu cảm nhận, tỷ lệ, art, va chạm và che khuất tại đây.
3. Chỉ khi khu mẫu đạt mới hoàn thành map đó; sau đó áp **cùng quy trình và chuẩn hình học** cho các map khác, với bố cục riêng của từng nơi.
4. Mỗi map đạt bốn cổng: **mặt bằng được duyệt; bộ tài nguyên đúng bối cảnh đủ và đồng bộ; cảnh đang chơi được duyệt; tuyến liên vùng được kiểm**. Toàn thế giới chỉ hoàn thành khi mọi nút/tuyến dự kiến có thể đi và quay về đúng luật.

**Định nghĩa hoàn thành:** bản vẽ khớp cảnh chạy; góc gameplay giống mục tiêu người dùng duyệt; map có địa hình/bản sắc riêng và bộ tài nguyên đúng bối cảnh, đủ mọi mảnh cần dùng; nền và sprite rõ nét; mọi nơi cần đến đều đi được; va chạm, che khuất, camera, minimap và cổng hai chiều hoạt động đúng. Không mô tả một bản nháp topology, hình concept hoặc map chỉ mới có tên trên địa đồ là map hoàn thiện.
