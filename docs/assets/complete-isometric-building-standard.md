# Khuôn chuẩn duy nhất: nhà hoàn chỉnh trong thế giới isometric

Áp dụng cho **mọi nhà và công trình đặt trên bản đồ**, từ thôn đến đế đô, tông
môn và bãi quái. Thay đổi kiểu mái, vật liệu, trang trí theo địa danh; **không
thay đổi camera, phép chiếu, tỷ lệ hoặc cách xuất tệp**.

## 1. Camera cố định theo game

- Camera **trực giao**, không có điểm tụ; azimuth 45°, nhìn xuống 30° so với
  mặt phẳng ngang theo `docs/isometric-camera-standard.md`.
- Ô mặt đất hiển thị 64 × 32 px. Một bước theo hai trục mặt đất trên ảnh là
  `(+32,+16)` và `(-32,+16)` px tại tỷ lệ game 1×. Cạnh đất song song hai trục
  chéo này từ trước ra sau khi công trình theo hai trục lưới; mép dốc/vòm và chi tiết xiên có hình học riêng, không buộc theo cạnh đất.
- Nhà phải đọc được **mái và hai mặt tường kề nhau**. Không dựng mặt tiền nhìn
  thẳng, phối cảnh có điểm tụ, camera cao bất thường hoặc nhà đối xứng trực
  diện với bậc thềm nằm ngang màn hình.
- Mọi đường cấu trúc tương đương trên cùng mặt phẳng phải song song. Hai chiều
  của chân nhà cùng tỷ lệ bước ô; vách đứng vẫn thẳng đứng trên ảnh.

## 2. Một ảnh = một công trình nguyên vẹn

- Mỗi PNG chứa **một nhà hoàn chỉnh theo một hướng**: mái, hai mặt tường đọc được, cửa đi nếu mặt cửa nhìn thấy, chân nhà và chi tiết nghề nghiệp cần thiết. Không đóng nhiều nhà vào một ảnh,
  không dùng bảng 2×2 hoặc mảnh mái/tường để tính là một nhà hoàn chỉnh.
- Cửa đi phải thấy được ở biến thể mà camera nhìn thấy mặt cửa, có khoảng trống phía trước để nhân vật tới cửa; bậc đi xuống phải theo trục đất và nối đường. Tại hướng quay lưng, cửa có thể bị khuất đúng vật lý; giữ vị trí, chức năng và kiểm lối tới cửa theo geometry, không vẽ thêm cửa giả.
- Lò rèn, tiệm tạp hóa, quầy thuốc là **ba công trình riêng biệt**, có dấu hiệu
  công năng riêng nhưng cùng vật liệu của địa phương. Nhà hội/sân sự kiện cũng
  là công trình riêng. Không đem vật liệu sa mạc sang thôn ven sông, v.v.
- Đáy tòa nhà là một footprint hình bình hành theo lưới. Đạo cụ gắn theo nhà
  nằm trong footprint hoặc được khai báo vùng chặn riêng; không vẽ nền phong
  cảnh, cây hay đường gắn chết vào sprite nhà.

## 3. Tệp xuất và dữ liệu đi kèm

- Xuất **một PNG RGBA nền trong suốt cho mỗi hướng của mỗi nhà**, đủ nguyên hình và không
  có viền màu/halo. Nguồn tối thiểu 3× kích thước hiển thị của chính nhà; giữ
  bản nguồn, không kéo toàn nhà về kích thước một ô 64 × 32.
- Tên gợi ý: `assets/buildings/complete/<dia_danh>/<cong_nang>.png`.
- Mỗi nhà có một JSON cùng tên: `id`, `location`, `role`, `projection`,
  `sourcePixels`, `displayScale`, `footprintTiles`, `anchorPx`, `doorTile`,
  `collisionPolygon`, `occlusionLayers`, `reviewStatus`. Các trường chưa đo
  bằng cảnh thật phải là `null`, không được bịa số. JSON chưa hoàn chỉnh có
  `reviewStatus: "source-art-only"`; không tự đưa vào map đang chạy.
- Neo hình đặt tại **tâm chân cửa / điểm tiếp xúc mặt đất đã chọn** và phải
  ghi tọa độ pixel thật sau khi kiểm. Va chạm chặn sát chân tường, không chặn
  toàn hình chữ nhật mái. Mái và phần tường che nhân vật cần lớp che khuất
  riêng khi tích hợp.

## 4. Cửa kiểm duyệt bắt buộc cho từng PNG

1. Chồng lưới hình thoi 64 × 32 lên **chân nhà**, kiểm hai trục ±32,+16 và
   footprint; nếu góc chỉ nhìn thẳng hoặc hai trục lệch thì loại.
2. Đặt ảnh ở tỷ lệ thực trong ảnh chụp game cạnh nhân vật khoảng 65 px, đường,
   sân và hai nhà đã duyệt; kiểm mái, cửa và tỷ lệ. Ảnh đẹp riêng lẻ chưa đủ.
3. Thử alpha trên cả nền sáng và tối; không còn nền trắng/nâu, bóng nền hình
   chữ nhật, viền đỏ/vàng hoặc vật thể bị cắt.
4. Đi thử tới cửa, vòng hai cạnh đi được; thử va chạm chân tường, che khuất mái
   và thứ tự trước/sau với nhân vật ở camera theo người chơi.
5. Đối chiếu kho GitHub theo ID, công năng, bối cảnh và ảnh trước khi tạo;
   không tạo lại ảnh đã đạt, không đổi màu tài nguyên bối cảnh khác để lấp chỗ
   thiếu. Chỉ đánh dấu `approved-for-runtime` sau khi đủ kiểm V2, GEO-01…15, bằng chứng runtime và duyệt người dùng.

Các ZIP 16 mảnh ở `assets/buildings/kit-packs/` là **nguồn mảnh kiến trúc**, không
phải nhà hoàn chỉnh và không được tính vào số nhà đạt chuẩn này. Ba bảng thử
nhà ngày 14/12/2026 có góc trực diện hoặc nền sai; **không đưa vào kho game**.


## 5. Bổ sung ASSET-COLLISION-V2 (18/12/2026)

Áp dụng [chuẩn tài nguyên và va chạm V2](isometric-asset-collision-standard-v2.md). Giữ một ảnh nhà hoàn chỉnh để duyệt; khi có mái hiên/cửa/bậc tương tác hoặc che khuất phức tạp, xuất thêm các lớp cùng pivot/offset đã đo, không thay ảnh nhà nguyên vẹn bằng ảnh ghép tùy tiện. Footprint đo theo mặt bằng; collider có thể nhiều đa giác/lõi tường, để hở cửa và hiên hợp lệ; không suy duy nhất từ alpha. Thêm manifest geometry theo tọa độ ô runtime, trạng thái cửa, bề mặt đỡ/tầng, lớp che, bằng chứng test và asset version. Không đục chân nhà để mở lối NPC; nếu bố cục không hợp lệ, cảnh báo để người thiết kế quyết định. Chỉ dùng runtime khi qua QA V2.

## 6. ASSET-GEOMETRY-V3 — khung trước tranh, 4 hướng và điểm lắp

Bắt buộc đọc [chuẩn hình học V3](isometric-geometry-standard-v3.md). Khóa mặt bằng A,B,C,D, chiều rộng/dài/cao, điểm neo và cửa theo local coords; tạo guide chiếu 64×32 trước khi vẽ. Móng, bậc, chân tường, xà ngang theo X/Y; cột theo Z; nóc nằm ngang theo trục, mái dốc có hình học riêng. Hướng đặt 0/90/180/270 theo world yaw; xuất một PNG nguyên vẹn cho mỗi hướng cần sử dụng, ghi biến thể và layer trong geometryProof; không xoay ảnh, kéo méo hoặc dùng lật thay góc mặt sau. Dùng khóa snap/socket và đo sai số ở render 1×; lưu ảnh guide, mốc quan sát, neo ẩn có bằng chứng suy từ landmark thấy được, thử 1×/3× và đi quanh nhà trước khi duyệt. Giữ collider và footprint đo theo chân thực; không khóa lối dưới mái hoặc phần thềm thiết kế đi được.
