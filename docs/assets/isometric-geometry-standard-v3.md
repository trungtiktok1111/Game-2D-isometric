# ASSET-GEOMETRY-V3 — hình học, hướng, mép và nghiệm thu tài nguyên 2.5D isometric

Bản bổ sung bắt buộc cho ASSET-COLLISION-V2, không thay thế V2, không đổi runtime, không phải chứng nhận các asset hiện có. Dùng chuẩn dự án làm nguồn duy nhất; ví dụ Sơn Hà Xã Tắc chỉ áp dụng cho Game-2D-isometric. Với dự án khác, lấy thông số camera/lưới đã duyệt của dự án; nếu không phải phép chiếu 2:1 thì dùng bộ kiểm hình học tương ứng, không tự ép về 2:1.

## 1. Hệ trục và đơn vị

- Khóa projection trực giao 2:1, camera cố định; không có điểm tụ, biến dạng phối cảnh, thay góc giữa ảnh. X+ hướng xuống phải, Y+ xuống trái, Z+ thẳng lên trên màn hình; trục đất ±26,565° so với ngang. Quy ước dựng hình 45° azimuth / 30° elevation, không nhầm góc cạnh với cao độ camera.
- Với W×H là ô runtime ở 1×, W/H=2: tương đối điểm neo: sx=(x-y)W/2, sy=(x+y)H/2-zPx. x,y tính theo ô mặt đất; zPx là độ nâng theo pixel tại 1×. Nếu chiều cao lưu theo world unit, khai báo hệ số đổi sang zPx của dự án; không cộng đơn vị không tương thích. Tọa độ tuyệt đối còn cộng offset gốc ô/camera/viewport; Sơn Hà Xã Tắc có +H/2 ở Y của tâm ô, không được cộng lại vào hình học local.
- Riêng Sơn Hà Xã Tắc: W=64, H=32; vec X=(32,16), Y=(-32,16), Z=(0,-1 px); tham chiếu mỹ thuật 128×64, master tối thiểu 3× kích thước hiển thị mục tiêu 1× (nếu đích là ô 64×32 thì master >=192×96; nếu thiết kế master theo 128×64 thì 384×192). Không đổi zoom runtime đã khóa. Không mặc định 128×64 là lưới runtime. Actor hiện tại khoảng 65 px cao: đối chiếu trực tiếp ở camera gameplay, không nhập chiều cao tham chiếu 192 px sang runtime.

## 2. Dựng mặt bằng và khung trước ảnh (P0)

1. Chốt vai trò, chiều dài/rộng theo ô, cao độ và chiều cao, điểm neo local (0,0), hướng mặt trước, mặt đất/đế thật, vị trí cửa, bậc, cột, lối vào, socket. Mặt bằng khối hộp có đỉnh A,B,C,D có thứ tự quanh chu vi; lưu toàn bộ kể cả đỉnh sau bị che, biên lõm/hỗn hợp nếu có. Không bắt vật tròn/hữu cơ vào hộp. Footprint đặt khác collider, mặt đỡ, vùng ảnh, vùng tương tác và mái/tán che.
2. Với nền, gạch, tường, nhà, cầu, đồ nội thất trực giao: cạnh cấu trúc NẰM NGANG trong không gian và theo trục lưới phải song song đúng X/Y, hai cặp cạnh đối song song và đúng chiều dài chiếu; cạnh đứng theo Z. Cạnh bằng một ô ở W=64,H=32 dịch ngang 32 và dọc 16 px. Lưới thiết kế 128×64 có 64 và 32 px. Không chuyển hướng bằng kéo méo ảnh, không dùng các đường nhìn đẹp nhưng không khớp hai trục.
3. Module lắp ghép: điểm nối, bốn đỉnh chân/cạnh lắp đúng tọa độ lưới hoặc vi lưới được duyệt (ví dụ full tile hoặc 1/4 ô runtime), không chỉ song song. Vật tự nhiên/vật độc lập có thể đặt ở tọa độ local hợp lệ ngoài đường lưới; không ép tất cả mép của đá, tán, mái cong, vòm, đường uốn, mái dốc vào ±26,565°. Đo những cạnh tham chiếu thực sự nằm ngang (móng, gờ xây, chân cột, xà, nóc ngang, mép bậc, cạnh thành cầu); mái dốc/cạnh xiên có hình học 3D riêng cùng phép chiếu, không lấy chúng làm cạnh đất. Tài nguyên đặt chéo có chủ đích khai báo riêng; không giả đúng lưới.
4. Khối đặc lộ đủ mặt trên và hai mặt bên nếu hình học cho thấy; không buộc mặt phẳng đất/nước có chiều dày, không buộc cây thành hình hộp, không bắt ảnh UI/portrait/icon phải theo góc world. Mặt sau được occlude đúng chứ không bịa mặt nhìn thấy. Tạo guide khung/đường trục có tọa độ và silhouette trước; khi dùng ImageGen cung cấp guide cùng reference mỹ thuật đã duyệt; yêu cầu giữ đường kết cấu, mặt trước, các mốc. Không dùng prompt đơn thuần để chứng minh góc chính xác. Không bake lưới, điểm neo, vi ô, chữ hoặc bóng rộng vào ảnh export. Lưu guide riêng để đối chiếu.
5. Sau sinh ảnh: đo lại trên ảnh/preview thật (không lấy số đã chiếu lý thuyết làm số đo ảnh); quy về render 1× và cùng neo. Nếu mép lệch, sửa/vẽ lại theo guide, không chỉ nắn overlay hoặc đổi camera. Kiểm bản master và export, crop/padding không làm trôi pivot. Bản art cuối phải tự đứng đúng trên lưới, không cần thao tác bù góc theo từng instance.

## 3. Hướng và phép xoay (P0)

- Quy ước hình học đề xuất cho world axes X+/Y+: yaw 0° mặt trước X+ (xuống phải/SE trên màn hình), 90° Y+ (xuống trái/SW), 180° X− (lên trái/NW), 270° Y− (lên phải/NE). Nếu dự án đã có mã facing khác, ghi bảng ánh xạ rõ ràng, giữ ID và không đổi logic actor hiện có. 0° của một ảnh chưa đo KHÔNG chứng minh trùng trục.
- Xoay clockwise trên mặt đất, không trên ảnh: (x',y')=(x cosθ−y sinθ,x sinθ+y cosθ); 90°: (-y,x), 180°: (-x,-y), 270°: (y,-x); z giữ nguyên. Chiếu lại theo mục 1. Xoay quanh pivot duyệt; đổi chiều dài/rộng footprint và vị trí cửa/các socket phù hợp. Mặt trước phải được định nghĩa bằng một vector/local normal chứ không bằng tên ảnh.
- Công trình/đạo cụ định hướng: 4 hướng 0/90/180/270 nếu cần; chỉ cho chọn hướng có variant đã duyệt. Một module đối xứng 180° có thể dùng 2 variant, vật tròn đối xứng có thể 1; phải kiểm silhouette, mặt thấy, hướng sáng, chức năng, họa tiết, chữ/biểu tượng và collider. Lật ảnh ngang chỉ khi hình thực sự tương đương và ánh sáng/chi tiết/anchor/footprint/door/sockets hợp lệ; 180° không phải lật ảnh. Không dùng xoay ảnh screen-plane 45°/90° để đổi hướng vật đứng. Giữ cạnh Z đứng ở mọi variant. Mặt phẳng decal có thể biến đổi mặt đất bằng projection transform đúng, không xoay screen-plane tùy ý nếu làm lệch lưới.
- Hướng chéo 45° trên mặt đất không phải góc 45° màn hình: chỉ cho phép với asset được thiết kế để đặt chéo, có guide, collider, review riêng; không coi là module ráp theo X/Y. Actor và mount dùng 8 hướng thực theo thứ tự/mapping dự án (Sơn Hà Xã Tắc: E,SE,S,SW,W,NW,N,NE theo code), cùng tỷ lệ và pivot chân/điểm đỡ, frame nhất quán, vũ khí/layer đúng bên. Không tái dùng 4 hướng nhà cho actor. Cửa ở mặt sau có thể khuất hoàn toàn: giữ tọa độ/chức năng cửa thật; chỉ yêu cầu thấy cửa khi mặt cửa nằm phía nhìn thấy của camera, không tự thêm cửa giả trên mặt trước. Kiểm lối tới cửa bằng geometry/runtime cả khi cửa khuất. Ghi mapping rõ trong manifest; không quay toàn sprite nhân vật.
- Editor: snap module vào lattice, hiển thị lựa chọn hướng hợp lệ; thao tác đổi hướng, flip, scale đồng đều, move, copy, undo, load cập nhật sprite/geometry/layer/interaction/occlusion/state đồng bộ từ canonical source, không biến đổi tích lũy; không mở tài nguyên sai hướng bằng màn overlay riêng. Không tự nối tường, người thiết kế chọn kết nối. Giữ compatibility và migration khi đổi asset; không đổi dữ liệu map cũ chỉ để báo chuẩn.

## 4. Bộ lắp ghép và độ chuẩn của mép

- Một họ module ghi chuẩn family: chiều dày/cao độ/chất liệu, kích thước đơn vị, snap step, góc và hướng, điểm đầu/cuối, socket type/normal/height/layer, điều kiện đặt. Socket tương thích cùng vị trí world, cao độ và lớp; normal đối diện, cùng loại, không hở/khe, chồng art không chủ đích hoặc mặt bên trùng lặp. Ghép thử hai hướng, góc trong/ngoài, đoạn đầu/cuối, biến thể dài, ngã rẽ/mép/chuyển tiếp; giữ mảnh liên quan thay vì auto nối.
- Cổng phải khớp tường và đường, mở lối giữa trụ; bậc/dốc đầu dưới và đầu trên đúng cao độ, đủ mặt đỡ; cầu có mặt và thành hai bên đúng tầng/trụ/đường hai đầu; bề rộng đường/tile liền mạch, không hở alpha, không đổi tỉ lệ texture giữa mảnh.
- Duyệt nhiều instance xếp hàng, ráp góc, và quay bốn hướng tại 1×/3×; mọi điểm cơ khí nối khít trước rasterization. Vùng chặn đo trong world local, không lấy bóng/mái/tán, không đục lỗ cho actor. Bóng riêng/che khuất theo camera/layer. Không báo PASS chỉ nhờ một mẫu nhìn được.

## 5. Đo sai số và bằng chứng (P0)

- Giữ hình học/toạ độ socket/footprint lý thuyết **chính xác** (dung sai số máy nhỏ, không cho phép snap lệch cả vi ô); sai số raster chỉ dùng để nghiệm thu art, không nới collider hay snap. Mức QA khởi điểm đề xuất cho dự án 2:1: sai lệch Euclid từng landmark <=1 pixel tại render 1×; đoạn kết cấu có chiều dài chiếu >=32 px sai góc <=1°, đồng thời đạt sai số đầu mút. Với cạnh ngắn dùng đầu mút và đối chiếu trực quan; không đo từng pixel stroke/anti-alias, đo đường kết cấu nhất quán. Không suy một cạnh đúng ra cả asset đúng. Mức này là ngưỡng mặc định mới, không phải thống kê asset cũ; nếu cần nới do nét vẽ, yêu cầu ngoại lệ người dùng duyệt và ghi lý do/evidence, không tự hạ tiêu chuẩn. Kiểm seams/khung ở 1× và phóng 3×, không coi zoom 3× là sai số gấp ba cho world geometry.
- Ghi ảnh guide/crop/ảnh overlay đo chân, móng, cạnh, đỉnh, cửa, socket, render 1× và độ lệch lớn nhất; ghi nguồn native và hash, ảnh variant/offset/size từng hướng, điểm chân và screenshot đặt cạnh tài nguyên chuẩn/actor. Dùng landmark đo độc lập trên art; không copy tọa độ dự kiến sang observed. Đỉnh khuất dùng mô hình/mặt bằng đã duyệt, ghi rõ không phải bằng chứng đo trực tiếp. Neo nằm trong thân nhà (không nhìn thấy) phải được đăng ký từ ít nhất hai landmark nhìn thấy độc lập và guide; ghi anchorMode=inferred và anchorEvidence giải thích cách xác định. Không làm giả pixel quan sát tại neo ẩn; chỉ ghi landmark anchor quan sát với anchorMode=visible. Không suy bằng screenshot đã biến tỉ lệ nếu chưa biết zoom.
- Dùng bộ kiểm `validate_isometric_geometry.py` nếu repo/skill có (xem --help; với manifest nhiều asset có thể chọn --asset-id). Nó kiểm geometryProof, phép chiếu, yaw, landmark/edge đo, snap, sự có mặt của variant; KHÔNG tự nhận dạng ảnh, sinh vùng chặn, xác minh nguồn ảnh, duyệt art hoặc chứng nhận runtime. Thiếu ảnh/mốc/variant/manifest thì NOT_CHECKED hoặc FAIL, không PASS. Kiểm thực tế bao gồm collision, đi bộ/ngựa 8 hướng, cửa, mái/tán, cao độ, tile seams, hiệu năng như V2.

## 6. Manifest bổ sung

Giữ schema asset/collision V2 và các ID/dữ liệu đã có. Thêm geometryProof (version ASSET-GEOMETRY-V3), shapeClass, placementMode, orientationPolicy, allowedYawDegrees, canonicalFacing, snapStepCells, snapOriginLocal, footprintVerticesLocal (các đỉnh theo thứ tự), tolerances, variants và evidence; mỗi variant có yawDeg, file, anchorPx1x (sau crop), anchorMode và anchorEvidence, landmarks với localCanonical [x,y,zPx1x], observedPx1x [u,v], role, edges giữa landmark (axis X/Y/Z hoặc Other có giải thích), evidence đo. Dùng đúng tên trường trong template geometryProof; xem biến thể mẫu variantRecordTemplate, không điền mẫu rỗng thành biến thể thật. Với variant dùng chung ảnh, ghi rõ điều kiện/sự đối xứng trong manifest; không chỉ nhân bản file. Có thể lưu mặt bằng khuất/sockets/collider trong geometry V2; đảm bảo dùng cùng pivot, unit và transform. Đo tọa độ ảnh thực, không dùng dữ liệu lý thuyết giả làm đo; trường không áp dụng có lý do, chưa đo null, không tự gán verified. Tách evidence 1×/3× render, game play, art/hình học, và xét duyệt. Không đăng ký tự động asset draft.

## 7. 15 cổng kiểm GEO (bổ sung, không thay ART/COL/NAV/Z/MAP/PERF V2)

| Mã | Yêu cầu và bằng chứng |
|---|---|
| GEO-01 | Đúng projection tỷ lệ và camera; so guide với runtime. |
| GEO-02 | Đúng hai trục mặt bằng và cạnh đứng Z. |
| GEO-03 | Đo góc/độ lệch đầu mút của các cạnh kết cấu; phân biệt cạnh dốc/tự nhiên. |
| GEO-04 | Footprint/biên, đỉnh/mốc chạm đất và tầng đúng; không lấy toàn canvas. |
| GEO-05 | Kích thước X/Y/Z, chiều dày và cùng scale thật. |
| GEO-06 | Neo, crop offset và điểm đặt không trôi giữa variant/frame. |
| GEO-07 | Trực giao, song song/không hội tụ, không nắn perspective. |
| GEO-08 | Variant, hướng mặt tiền và ánh sáng; đổi hướng trong world, không xoay ảnh. |
| GEO-09 | Cửa, lối vào, bậc, cột, điểm tương tác đúng hình học và thông lối. |
| GEO-10 | Socket/snap/cạnh/góc/mép lắp, ghép đúng tọa độ/cao độ/hướng; không khe. |
| GEO-11 | So tỷ lệ với avatar/nhân vật, cửa, ngựa, công trình khác ở gameplay. |
| GEO-12 | Sprite, footprint, collision và vùng đi/che độc lập nhưng đồng bộ; chặn chân thật. |
| GEO-13 | Move/scale/flip/variant/copy/delete/undo/load, đúng cả ảnh và geometry. |
| GEO-14 | Mặt đỡ, tầng, cao độ và lớp che khuất đúng; animation/frame pivots. |
| GEO-15 | Đặt thử trên lưới 1×/3× và gameplay, lưu evidence; đối chiếu chuẩn đã duyệt. |

Kết quả mỗi cổng PASS/FAIL/NOT_CHECKED/N/A (N/A cần lý do và reviewer). PASS cần evidence; không coi qua validator là qua đủ 15 cổng. Bất kỳ sai hard gate liên quan → không approved-for-runtime. Chỉ nâng trạng thái theo V2 sau kiểm riêng và duyệt người dùng.

## 8. Sàng lọc kho hiện hành

- Kiểm toàn bộ mục kho (ảnh UI và p/vật phẩm, ground/biến thể, actor/ảnh động phân loại theo công năng; không quy mọi mục là nhà/vật thể). 407 là số nhìn thấy trong ảnh Chu Tước Thành lúc kiểm tra, không phải số hiện hành đã kiểm kê; lấy danh sách registry/runtime thật và map references, mã/nơi dùng, ảnh gốc/export/hash, native/1× size, nguồn, trạng thái. Không tuyên bố kiểm đủ nếu chưa đối chiếu từng ID và variant.
- A: giữ đưa vào quy trình duyệt (đúng art/hình học, chưa đồng nghĩa runtime-approved). B: sửa alpha/đế/độ nét/tỷ lệ/metadata/mép nhỏ có thể sửa mà không phá camera; nếu sửa góc chính đòi vẽ lại thì C. C: sai projection, góc/hướng/mép kết cấu hoặc art style nặng → cách ly khỏi tạo/đặt mới, sản xuất thay thế. D: chỉ UI/tham khảo không dùng world. Tài nguyên chưa nhìn/đo: NOT_CHECKED, không tự gắn A.
- Hồ sơ từng ID: lớp/ảnh/variant, GEO/ART/COL evidence, lỗi cụ thể/độ lệch, quyết định A/B/C/D hoặc NOT_CHECKED, map/instance đang dùng, phương án/kế hoạch thay thế, người duyệt. Không xóa hay thay asset đang dùng trực tiếp; giữ ID/saved maps và baseline, migration tương thích, thay có kiểm hồi quy và biện pháp khôi phục. Không che lỗi bằng sửa overlay, quay ảnh, scale không đều hoặc khoét collider. Kiểm sau thay thế cả hình ảnh lẫn đường đi ở tất cả map chứa ID.

## 9. Bổ sung kích thước dự án

Đọc [ASSET-SIZE-V4](isometric-size-standard-v4.md): từ 18/12/2026, Sơn Hà Xã Tắc áp dụng 2× kích thước world so với baseline cũ, trừ cỏ nền 1×; master native >=3× kích thước hiển thị mới. V4 bổ sung (không thay) GEO-01…15, ART/COL/NAV và bắt buộc ghi/kiểm SIZ-01…05. Không đổi phép chiếu/lưới/zoom; migration riêng mỗi asset/map trước runtime.
