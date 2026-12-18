# Quy chuẩn tài nguyên 2.5D isometric và va chạm — V2

**Phiên bản:** ASSET-COLLISION-V2 (18/12/2026). **Phạm vi:** Sơn Hà Xã Tắc, mọi map chơi và tài nguyên thế giới mới/sửa đổi. Đây là tiêu chuẩn sản xuất và hợp đồng tích hợp mục tiêu, **không phải thông báo runtime đã triển khai V2**. Đọc cùng [chuẩn camera](../isometric-camera-standard.md), [quy chuẩn dựng map](../isometric-map-production-standard.md) và [chuẩn nhà nguyên vẹn](complete-isometric-building-standard.md). Khi có khác biệt về dữ liệu hình học/va chạm, V2 là chuẩn mục tiêu; giữ tương thích tài nguyên cũ trong quá trình nâng cấp.

**Cập nhật triển khai:** xem [báo cáo runtime đợt 1 và phạm vi kiểm thử](collision-v2-runtime-implementation.md). Các đoạn “Hiện trạng cần xử lý” bên dưới là ghi nhận điểm xuất phát của V2; đối chiếu với báo cáo triển khai để biết mục nào đã được thay thế.

**Bổ sung bắt buộc:** [ASSET-GEOMETRY-V3](isometric-geometry-standard-v3.md) khóa guide hình học, ba trục, đỉnh/mép, yaw, điểm lắp và dữ liệu đo thực; 15 cổng GEO bổ sung cho V2 (không thay thế ART/COL/NAV/Z/MAP/PERF). Mẫu manifest V2 có geometryProof V3 chưa đo. Không tự gắn PASS cho tài nguyên cũ hoặc đổi runtime chỉ vì thêm chuẩn.

## 1. Một hệ hình học và camera (ART-01)

- Game hiện chạy sprite 2D; không coi 30° là pitch thực của camera 3D. Phép chiếu trực giao kiểu isometric 2:1: ô runtime ở 1× là 64×32 px; hai vectơ nền (+32,+16), (-32,+16); góc cạnh với phương ngang ≈26,565°. Quy ước dựng hình tương đương: azimuth 45°, elevation 30°. Không đổi camera hoặc kích thước lưới runtime chỉ để sửa ảnh.
- Khung thiết kế mỹ thuật 128×64 px (2× lưới hiển thị) là chuẩn tham chiếu, không phải một hệ tọa độ runtime thứ hai. Nếu dùng bậc/phiến đá dày có kích thước tham chiếu 128×64 mặt trên + 14 px chiều sâu, phải đo kích thước thực tế khi xuất sang runtime. Đừng dùng số pixel tham chiếu để định kích thước vật trong game.
- Trước khi vẽ, khóa khung chân trên lưới, bốn đỉnh cho khối hình hộp hoặc biên đa giác thích hợp, điểm neo, chiều cao, hướng, các mặt nhìn thấy, mốc cửa/bậc/đường. Mặt đất và cạnh kiến trúc theo hai trục; vách đứng thẳng; mặt trên và hai mặt bên nhìn thấy nếu là khối đặc. Tile phẳng chỉ có mặt trên. Không vẽ chính diện, nhìn gần thẳng từ trên, phối cảnh điểm tụ, hoặc xoay nghiêng cả tấm sprite để giả hướng khác.
- Duyệt khu mẫu liên tục ở camera game với nhân vật, vài tile nền, tường, nhà, cổng, cây, cầu, đèn/đạo cụ; kiểm cùng độ sâu, hướng sáng, tỷ lệ, mốc chân và lối đi. Giữ bộ ảnh mẫu đã được chủ game duyệt, ghi ID/phiên bản trong manifest; ảnh AI nháp không phải chuẩn. Tạo biến thể theo khí hậu, công năng, kiến trúc của map, không ghép bừa tài nguyên khác vùng. Với NPC/ngựa/quái/nhân vật, cùng phép chiếu, 8 hướng E, SE, S, SW, W, NW, N, NE theo mã game; khóa pivot chân/điểm đỡ, tỷ lệ, khung hình và nhận diện giữa các frame.

## 2. Mỹ thuật, độ nét, xuất tệp (ART-02)

- Vẽ tay kỹ thuật số chi tiết, vật liệu tự nhiên, nét biên rõ, không pixel art/3D nhựa bóng/vector sơ sài; ánh sáng và bảng màu đồng bộ, không viền đen đồng loạt, nền alpha sạch. Không vẽ nền phong cảnh, tấm đế sa bàn, hoặc bóng rộng gắn chết vào sprite. Đế vật lý thật (bệ đèn, tượng, móng nhà, bậc) giữ lại. Với tag t/f/p kiểm quy tắc plinth hiện có trước đóng gói.
- Nguồn PNG RGBA nguyên hình, giữ master; export runtime PNG/WebP có alpha, cắt padding minh bạch và lưu offset để không thay pivot. Ghi riêng kích thước canvas, visible bounds, render bounds tại 1× trong game (đã tính hệ số loại/instance được cho phép).
- Mục tiêu nguồn **ít nhất 3× kích thước hiển thị tối đa đã chốt ở mức 1×**, ví dụ ô hiển thị 64×32 cần tối thiểu 192×96 px ở nguồn nếu phóng tối đa 3×; ô chuẩn thiết kế 128×64 có thể giữ master 384×192 px. Với DPR và zoom, xác định thêm yêu cầu pixel thực, không nhân trùng hệ số. Không đổi runtime zoom hiện khóa; 3× là khả năng nguồn/QA, không tự bật zoom.
- Kiểm kích thước nguồn thực, không coi upscale/interpolation là chi tiết thật. Nếu nguồn thiếu thì ghi FAIL/chờ vẽ lại; giữ ảnh cũ chỉ qua ngoại lệ có ghi nhận. Dùng downsample alpha-safe Lanczos/bicubic, không nearest-neighbor; kiểm ở 1× và 3×, nền sáng/tối, đường ráp tile, không tạo viền sáng/tối. Runtime pack hiện có HI=2 là công việc cần nâng cấp có đo ngân sách ảnh/GPU/network, không tự đổi hàng loạt hoặc phóng nội suy.
- Ánh sáng khóa theo bộ mẫu và hệ thống game (bóng runtime xử lý riêng); không bake bóng đổ lớn trong ảnh; nếu cần, lưu ảnh bóng riêng/nhỏ tại điểm tiếp xúc và cùng hướng chiếu hiện có. Không trộn các hướng bóng từ tài liệu mỹ thuật khác nhau.
- Một ID = một tài nguyên chính, có ảnh hoàn chỉnh nguyên vẹn để duyệt; atlas/contact sheet không thay ảnh riêng. Nếu cần tương tác/che khuất, xuất thêm các lớp thực sự dùng trong game: nhà (thềm, thân, cửa, mái); cổng (trụ trái/phải, vòm, cửa); cầu (mặt, thành trước/sau, trụ); bậc (mặt bậc, thân, thành); cây lớn (thân/tán nếu cần); đèn (thân/hiệu ứng). Không bắt buộc tách phần không có chức năng riêng. Tất cả lớp dùng chung pivot, kích thước và phép chiếu hoặc offset đã đo.

## 3. Hợp đồng manifest và tọa độ (ASSET-01)

Dùng [mẫu manifest V2](isometric-asset-manifest-v2.template.json) để tạo hồ sơ mới; đây là template chưa đăng ký vào runtime, không phải dữ liệu asset hoàn chỉnh.

- Mỗi asset có ID ổn định, tên, phiên bản, vai trò, kiểu hình, pack/địa danh, nguồn/giấy phép, reference đã duyệt, file và hash; projection/orientation; ảnh master/export, canvas/visible bounds/render size, điểm neo pixel và offset cắt; footprintTiles; collisionShapes; các mặt đỡ, tầng và cao độ; occlusionLayers/depth anchor; trạng thái, chuyển trạng thái, cửa/điểm tương tác/lắp ghép; kết quả kiểm/test/build/evidence và reviewStatus.
- Vùng chân đặt (footprint), vùng cản đi (collision), diện tích ảnh, vùng tương tác và vùng che khuất là dữ liệu **riêng**. Không suy footprint từ kích thước ảnh/canvas hoặc chiều cao nhà/cây. Không dùng toàn bộ alpha sprite làm collider.
- Lưu hình học va chạm trong tọa độ mặt đất cục bộ theo **đơn vị ô runtime**, lấy pivot đặt làm gốc; x/y là hai trục lưới thế giới, không phải tọa độ pixel màn hình. Anchor hình ảnh theo pixel chính xác trên file tương ứng; khai rõ đơn vị tọa độ, phép chuyển đổi, scale, facing; hiệu chỉnh offset khi crop. Mọi lớp và variant quy về cùng mốc. Editor/runtime/server (nếu dùng map chung) và minimap đọc cùng geometry/version.
- Kiểu va chạm: none, circle, ellipse, rectangle, polygon (lồi/lõm), union (nhiều vùng rời), state-dependent. Cho phép lỗ thực bằng nhiều khối hoặc hình học có lỗ; không lấp khoảng trống. Một đối tượng có thể có nhiều shape/layer, footprint riêng và điểm đỡ/portal. Định nghĩa rõ bán kính/đỉnh trong hệ tọa độ mặt đất; chưa đo thì null, không bịa.
- Trạng thái: draft → style-approved → asset-approved → technically-verified → approved-for-runtime (khi có duyệt thiết kế và bằng chứng test trong engine). Không tự nâng trạng thái, không ghi PASS cho check chưa làm; trường bắt buộc chưa xác minh => không đăng ký tự động vào map chính. Dữ liệu cũ được chuyển dần; khóa phiên bản chuẩn và dùng adapter khi cần. Không sửa hàng loạt ID, saved map hoặc bản đồ đã duyệt.

## 4. Vùng chặn theo công năng (COL-01)

| Nhóm | Vùng chặn và lớp đi |
|---|---|
| Cây, trúc, đá | Hình tròn/elip hoặc đa giác sát thân/rễ/đá chạm đất; nhiều gốc rời theo hình thật. Tán, bóng không chặn; cỏ và hoa thấp thường không chặn. |
| Đèn, cột, tượng, bồn | Theo đế thật, không chặn hết chiều rộng ảnh. |
| Tủ, kệ, bàn/quầy | Chữ nhật/đa giác bám chân; không tự chặn phần nhô lên nếu phía dưới đi được theo luật. |
| Nhà, tường | Chân tường/khối xây thực, đoạn dài hẹp, cong/lõm đúng theo mặt bằng; không tự nối tường, không lấy vuông n×n thay mọi hình; bậc/hiên đi được nếu thiết kế cho phép. |
| Cổng/cửa | Chặn riêng trụ, giữa thông; cửa đóng chặn đúng ngưỡng, mở giải phóng; vòm/mái che đúng lớp. |
| Cầu, cầu thang, đường dốc | Mặt đỡ đi được đúng cao độ và nối hai đầu, thành/lan can/vách chặn sát biên; đầu dưới/đầu trên đúng tầng. |
| Núi, nước | Chặn vách và nước đối với người đi bộ; đường mòn, bậc, bến và mặt cầu mở hợp lệ theo mặt đỡ; phương tiện tương thích nước có lớp đi riêng. |

Đo đường đáy alpha bằng PropFeet vẫn dùng để gợi ý hoặc tương thích tài nguyên cũ, **không phải chân thật đã được xác minh**. Ưu tiên shape đã đo và duyệt hơn suy đoán từ ảnh. Với tài nguyên không rõ hậu cảnh (ví dụ nhiều chân cổng, hõm, hốc), dùng mặt bằng kiến trúc/lưới và xác minh thủ công.

## 5. Tuyệt đối không tự đục vùng chặn (COL-02, P0)

- Mọi vùng chặn hợp lệ giữ nguyên khi tìm đường. NPC/cổng/spawn/bãi quái phải nằm tại vị trí hợp lệ hoặc có điểm tiếp cận hợp lệ gần đó; không xóa collider vì mục tiêu đang kẹt. Không xóa chặn địa hình khi xóa/move prop chồng lên nó. Vùng chặn của các vật chồng nhau phải hợp đúng (reference counts hoặc tái tính), xóa một vật không mở phần của vật khác.
- Hiện trạng cần xử lý: js/mapedit.js có openWays() mở lại ô chân để đến mục tiêu; keep bỏ qua ô NPC/cổng/spawn. Thay bằng báo lỗi kết nối/cảnh báo vùng đè; đề xuất di chuyển vật cản hoặc điều chỉnh bố cục, không tự áp thay đổi thiết kế. Không coi nút đích bị vây kín là lý do xuyên tường. Hiển thị ID đối tượng, vị trí/tầng, lý do; chủ game quyết định chỉnh bố cục.
- Collision overlay luôn vẽ dữ liệu thực runtime (không vẽ đè hình minh họa sai). Luật đặt, đường đi, kiểm thực thi và overlay phải dùng cùng dữ liệu; tuyệt đối không chỉ sửa màu đỏ.

## 6. Biến đổi và trạng thái (COL-03, P0)

- Move/scale/flip/đổi hướng/xóa/undo/redo/load phải chuyển sprite, điểm neo, footprint, shape, occlusion và điểm tương tác đồng thời bằng ánh xạ toán học chung; giữ nguyên dữ liệu nguồn local. Không xoay ảnh 2D tùy ý để thay hướng kiến trúc; đổi hướng dùng ảnh variant hợp lệ có shape tương ứng. Xoay hợp lệ trên mặt đất thực hiện trong hệ trục ô rồi chiếu sang màn hình, không quay ảnh theo screen-plane rồi giữ collider cũ.
- Hiện trạng: mapedit.js lưu rot nhưng map.js tạo base shape/cache dựa trên kind/s/flip/fp; environment.js xoay ảnh quanh chân. Cần đồng bộ hoặc giới hạn thao tác đến khi có variant đúng; cache phải bao gồm hình học/version, transform, state/layer; invalidation đúng lúc.
- Trạng thái cửa/cầu mở–đóng cập nhật hình, collider, nav cache, overlay, đường đang đi và tầng đồng bộ theo một giao dịch; không cho tác nhân kẹt trong vùng vừa đóng, xử lý theo luật (chờ trống hoặc di chuyển ra chỗ hợp lệ). Không cho hành vi khinh công vượt tường/nước tùy tiện: ngoại lệ phải được thiết kế theo loại chướng ngại, độ cao, điểm đáp và kiểm riêng.

## 7. Tìm đường và chống xuyên thực tế (NAV-01, P1)

- Giữ A* 8 hướng và lưới 4×4 vi ô (16×8 px chiếu ở 1×) làm chỉ mục/cost và broad-phase nhanh; không tăng mật độ toàn bản đồ vô điều kiện. Kết hợp geometry liên tục chính xác trong narrow-phase theo vùng chân/độ rộng thân. Raster hóa bảo thủ theo intersection/clearance và kiểm đoạn, không chỉ lấy tâm vi ô rồi mặc định an toàn. Điều chỉnh dung sai theo cảnh thật, tránh vừa xuyên vừa dựng tường vô hình. Kiểm hiệu năng trên map lớn.
- Tính lối và clearance theo actor (đi bộ, cưỡi ngựa, quái nhỏ/lớn, boss); bán kính/shape là dữ liệu đã đo/duyệt, không tùy tiện bịa; kiểm được cả hướng và kích thước nếu ảnh hưởng. Người đi bộ có thể đi ngõ hẹp, ngựa/boss không nhất thiết đi được. Không khóa toàn bề rộng đường trống.
- Kiểm toàn bộ đoạn dịch chuyển trước khi thực thi, kể cả bước nhanh, dt lớn, đi chéo, lệnh click/keyboard/AI, làm mượt lộ trình và điểm dừng/đáp. Không chỉ kiểm đích, không cắt góc chặn. Đường cũ mất hiệu lực thì dừng an toàn/replan; phục hồi kẹt đến điểm phù hợp, không teleport xuyên chướng ngại. Nếu refinePath thất bại thì không trả đường thô chưa xác nhận; trả lỗi hoặc đường đã kiểm an toàn. Đích bị chặn: tìm điểm hợp lệ gần nhất có thể tới, không tạo khe xuyên. Khinh công/teleport có luật riêng và test riêng.
- Hiện trạng: js/entities.js Entity.step() nội suy theo path; js/map.js refinePath có nhánh trả path thô. Kiểm actual movement và các failure case trước khi tuyên bố đã sửa. Đồng bộ server nếu multiplayer có kiểm vị trí; log lỗi/tốc độ/frame-time.

## 8. Tầng và che khuất (Z-01, P1)

- Mỗi surface có layerId, độ cao/biến thiên, biên đi được, blocker theo tầng, kết nối lên/xuống riêng. Cùng (x,y) có thể tồn tại nước, đất, cầu, mái; actor di chuyển trên surface hiện hành, không dùng y-sort làm luật mặt đỡ; chỉ chuyển tầng qua điểm nối hợp lệ. Bởi vậy đi thuyền dưới cầu, đi người trên cầu nếu đủ khoảng hở, đi dưới mái, lên xuống bậc và đường đồi không xuyên vách.
- Thứ tự vẽ: nền/mặt nước; bóng theo mặt đỡ; vật thấp; actor và thân vật theo chân + tầng; mái/tán/vòm/lan can trước theo vùng che. Che khuất theo mặt đỡ và vị trí, mái mờ/cắt có điều kiện nếu thiết kế yêu cầu. Không lộ chân nhân vật dưới bậc/cầu; không biến tán cây/mái thành chướng ngại mặt đất. Giữ asset full sprite để duyệt; dùng các sublayers ở runtime đúng mốc.
- Minimap/camera/selection dùng đúng layer, footprint; dữ liệu shared client/server nếu có. Không báo đã có đa tầng chỉ từ độ cao hiển thị cầu hoặc ảnh concept.

## 9. Cổng nhập kho và QA (QA-01)

Từng tài nguyên có checklist PASS/FAIL/NOT_CHECKED/N/A (N/A phải có lý do), file gốc, vị trí test, build/commit, ảnh chụp overlay và ảnh gameplay thực. Không thay test bằng mô tả prompt. Kiểm các ID sau; bổ sung case theo asset:

| ID | Kiểm chứng bắt buộc |
|---|---|
| ART-01 | 2:1, trục, hình học chân, tỷ lệ cạnh nhân vật, đủ mặt thấy, hướng đúng, 8 hướng/frame pivot nếu áp dụng. |
| ART-02 | Ánh sáng và vật liệu theo mẫu, alpha, plinth/bóng, visible/canvas bounds, source >=3× mục tiêu, 1×/3×, ghép tile/cạnh/góc. |
| ASSET-01 | Manifest đúng ID, version, file/hash, đơn vị, pivot/offset, footprint/shape/layer/state, không có trường bắt buộc null; nhập/xuất giữ chính xác. |
| COL-01 | Cây/cột/đèn, đá lõm, thân nhà, tường hẹp, cổng 2 trụ; kiểm quanh biên từ 8 hướng; tán/mái không chặn sai. |
| COL-02 | NPC/cổng/spawn bít kín phải cảnh báo chứ không đục chặn; overlap/xóa prop không xóa nền/nước/tường khác; overlay khớp runtime. |
| COL-03 | Move/scale/flip/variant/xóa/undo/redo/save/reload đồng bộ; trạng thái đóng/mở cập nhật; cache không cũ. |
| NAV-01 | Click/keyboard/AI, mỗi loại actor, cắt góc, tốc độ cao/dt dài, refinePath fail, cửa đóng giữa đường, thoát kẹt, khinh công nếu dùng. |
| Z-01 | Cầu/nước/lan can/hai đầu, bậc thềm/đồi/đường mòn, dưới mái/tán, che khuất trước/sau/đúng tầng, không lộ chân. |
| MAP-01 | Spawn/portal/NPC liên thông hai chiều không xuyên cản; map cũ và edit, minimap, hồi quy client/server và save. |
| PERF-01 | Map nhiều tài nguyên và tác nhân: đo frame-time, tải ảnh, cache và đường đi; không giảm chất lượng tùy tiện hoặc báo đạt khi chưa có tải thử. |

## 10. Triển khai và đồng bộ

1. **P0:** xây data contract + adapter tài nguyên cũ, explicit shape/transform/state, collider overlay khớp runtime; ngừng auto-carve, báo các điểm kẹt để chủ game chỉnh. Viết regression test trước sửa code.
2. **P1:** liên tục kiểm dịch chuyển và clearance nhóm actor, safe replan/thoát kẹt; phân tầng surface, nối cao độ và che khuất. Test editor/runtime/client-server, giữ A* và vi ô nếu vẫn đạt.
3. **P2:** nâng pipeline xuất master 3×, kiểm ngân sách và quy trình art, khóa khu mẫu, công cụ nhập/QA. Tiến hành theo nhóm asset; không tái xuất hàng loạt asset đã duyệt nếu không cần.
4. Phân biệt rõ **tiêu chuẩn đã ghi**, **runtime đã triển khai**, **asset đã đo**, **test tự động đã chạy** và **đã duyệt bằng mắt trong game**. Ghi kết quả theo commit, không đánh dấu V2 hoàn thành cho runtime khi chỉ cập nhật tài liệu.

Hai skill sản xuất đồ họa và tích hợp game phải sử dụng cùng hợp đồng này khi làm Sơn Hà Xã Tắc. Với dự án khác, lấy chuẩn riêng của dự án đó; không ép cứng lưới hoặc tỷ lệ Sơn Hà Xã Tắc vào game khác.
