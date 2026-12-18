# Hướng dẫn làm việc với map — Game 2D isometric

## Repository chính duy nhất — quy định bắt buộc (18/12/2026)

- [trungtiktok1111/Game-2D-isometric](https://github.com/trungtiktok1111/Game-2D-isometric), nhánh `main`, là nguồn chính cho toàn bộ dự án. Mọi thay đổi liên quan đến game, bản đồ, đồ họa, tài nguyên, manifest, quy chuẩn, GDD, tool, code client/server và test/bằng chứng phải được đưa đầy đủ vào repository này. Không giữ bản hoàn chỉnh chỉ ở chat, skill, ZIP, workspace hoặc repository khác.
- Mọi cập nhật skill phát sinh từ dự án phải được phản ánh đầy đủ vào quy chuẩn game và lưu delta/hồ sơ liên quan tại [docs/assets/skill-sync/README.md](docs/assets/skill-sync/README.md). Ưu tiên chuẩn hiện hành của dự án; skill là công cụ hỗ trợ.
- Làm việc từ bản mới nhất; không ghi đè thay đổi khác; kiểm thử trước khi tích hợp main, thực hiện và xác minh commit/file trên main. Không tự nhận đã hoàn thành nếu code/tài nguyên/test chỉ có ở nơi khác, hoặc runtime chưa kiểm. Báo rõ commit, hạng mục thiếu/chưa test và ngoại lệ hợp lý (quyền phân phối, bí mật, giới hạn tệp), không đưa bí mật lên GitHub.

## Tiêu chuẩn dựng map

Trước khi thiết kế, sinh tài nguyên, sửa bố cục hoặc logic của bất kỳ map chơi nào, đọc `docs/isometric-map-production-standard.md`, `docs/isometric-camera-standard.md` và **`docs/assets/isometric-asset-collision-standard-v2.md` (ASSET-COLLISION-V2)**.

- Hai ảnh gameplay do chủ game cung cấp là chuẩn cảm giác góc nhìn khi chơi; ảnh toàn cảnh là tham chiếu quy hoạch. Tài liệu quy chuẩn ghi rõ cách sử dụng hai nhóm ảnh.
- Dùng mặt bằng lưới có tọa độ làm nguồn dựng cảnh; thiết kế địa hình, đường, cổng, cầu, phân khu và footprint trước khi đặt công trình/trang trí. Không dùng tranh panorama làm nền map chơi.
- Giữ phép chiếu runtime 64×32 (2:1) làm chuẩn hiện tại; 30° là quy ước minh họa cho họa sĩ, không phải pitch của camera 3D. Chỉ thay phép chiếu sau khi kiểm cảnh mẫu và cập nhật đồng bộ.
- Sau khi chốt mặt bằng, kiểm kê asset theo khí hậu, địa hình và kiến trúc của map. Thiếu tài nguyên thì tạo đủ bộ nền, chuyển tiếp, công trình, tường/cổng, cây/đá và các mảnh cần thiết theo đúng bối cảnh trước khi nghiệm thu; không lấy asset của vùng khác chắp vào, không coi placeholder là art cuối. Chỉ tái sử dụng vật thể trung tính khi thực sự phù hợp và đồng bộ. Xem mục 5 của quy chuẩn.
- Cây/bụi/đá/hoa cỏ/đạo cụ trong gói tài nguyên hay vẽ trên **tấm đế đất vuông kiểu sa bàn**: luôn bỏ đế trước khi đưa vào game, không cần chủ game nhắc. Mọi ảnh mới (tag t, f, p) phải xét và ghi vào `tools/plinths.json`: có đế → nhóm `strip` kèm toạ độ L/R/A, `tools/pack_town_art.py` tự gọi `tools/plinth.py` xoá đế; có đế chưa đo → `slab` (cấm đặt vào map); không đế → `none`. Test `tests/town-art.test.js` chặn ảnh chưa xét. Xem mục 5 của quy chuẩn.
- Mỗi map có bố cục riêng, kết nối đúng Sơn Hà Xã Tắc, cổng hai đầu hợp lệ và dữ liệu client/server nhất quán. Giữ ID map cũ hoặc có chuyển dữ liệu tương thích.
- Kiểm bằng nhân vật trong game: đi bộ/ngựa, click-to-move, va chạm chân, che khuất, đường qua cầu/cổng, spawn và đường về. Không báo hoàn thành khi mới có concept, topology hoặc test logic.

- Áp dụng ASSET-COLLISION-V2 cho mọi tài nguyên mới/sửa: khung hình học trước ảnh, master 3×, manifest đo thật, vùng chặn theo chân/tầng/shape, transform và trạng thái đồng bộ, không tự đục vùng chặn (kể cả để đến NPC/cổng/spawn), kiểm đoạn di chuyển và các cổng QA. Dữ liệu đã duyệt ưu tiên hơn suy từ alpha; không đổi phép chiếu hoặc phá dữ liệu cũ khi chưa kiểm hồi quy. Tài liệu V2 quy định mục tiêu nâng cấp, không tự coi code/runtime đã đạt chuẩn; ghi rõ triển khai, test và nghiệm thu thực tế theo commit.

Quy chuẩn đã được chủ game duyệt ngày 13/12/2026; áp dụng cho công việc tiếp theo cho đến khi chủ game thay đổi yêu cầu.

## ASSET-GEOMETRY-V3 — quy chuẩn hình học bắt buộc (18/12/2026)

- Trước khi tạo, sửa hoặc sàng lọc tài nguyên world, đọc [ASSET-GEOMETRY-V3](docs/assets/isometric-geometry-standard-v3.md) và V2. Chốt khung mặt bằng, X/Y/Z, các đỉnh, hướng mặt trước, pivot, chiều cao, điểm lắp trước khi vẽ; dùng guide đo thực khi tạo art. Mép kết cấu ngang theo hai trục hình thoi, cạnh đứng theo Z, socket đúng tọa độ lưới/vi lưới. Không ép biên tự nhiên/mái dốc/vòm vào cạnh đất.
- Đổi hướng bằng variant đúng hướng thế giới, không quay/kéo méo PNG hoặc đổi camera để khớp ảnh. Chỉ cho hướng/transform đã duyệt, đồng bộ image/geometry/collider/occlusion/state. Giữ quy tắc không auto-join; cửa phía khuất giữ vị trí thật, không vẽ cửa giả.
- Mỗi asset đăng ký mới phải có geometryProof V3 và 15 GEO (kèm ART/COL/NAV/Z/MAP/PERF V2) với số đo, guide, screenshot và QA. Chạy `python3 tools/validate_isometric_geometry.py <manifest.json> --tile 64 32`; helper chỉ kiểm metadata đã đo, không phải chứng nhận art/gameplay. Mục chưa đo NOT_CHECKED; không approve theo cảm tính hoặc prompt. Sàng lọc kho theo ID A/B/C/D/NOT_CHECKED và map đang dùng; không xóa tài nguyên đang được tham chiếu, thay/migrate có kiểm hồi quy. Không tự triển khai hàng loạt, đổi map hay phiên bản code chỉ vì thêm tiêu chuẩn.

## ASSET-SIZE-V4 — kích thước tài nguyên và độ nét (18/12/2026)

- Đọc [ASSET-SIZE-V4](docs/assets/isometric-size-standard-v4.md) cùng V2/V3 trước khi tạo/sửa tài nguyên world: kích thước hình học/hiển thị mục tiêu 2× so với baseline cũ đã đo, ngoại trừ cỏ nền giữ 1×; native master >=3× đích mới (thường >=6× kích thước render cũ). Không upscale giả, không thay lưới/camera/zoom, không nhân hệ số hai lần. Đo và test SIZ-01…05, dùng migration từng asset/map, không tự scale toàn map.

## ASSET-RELEASE-V4 — cổng kiểm game và phát hành bắt buộc (18/12/2026)

- Trước khi đưa ảnh mới vào kho, áp dụng [ASSET-RELEASE-V4](docs/assets/asset-release-standard-v4.md) cùng V2/V3/V4. Kiểm mọi ảnh và variant/state bằng chính renderer của game, ở 1×/3×, vùng chặn sát chân và vùng xuyên, đi bộ/ngựa, che khuất, ráp nối và map thật. Thiếu bằng chứng hoặc mỹ thuật chưa được chủ game nghiệm thu thì giữ DRAFT/HOLD/REJECTED; không đưa vào catalog. Khi đạt đầy đủ, đồng bộ art/metadata/collider/occlusion vào GitHub main và kho game, kiểm lại kho và đặt thử trên web chính thức. Chỉ báo RELEASED khi xác minh đủ. Không đè/xóa ID cũ chưa migrate.
