# Đồng bộ skill và quy chuẩn dự án

Repository chính duy nhất cho Sơn Hà Xã Tắc: [trungtiktok1111/Game-2D-isometric](https://github.com/trungtiktok1111/Game-2D-isometric), nhánh chính `main`. Áp dụng theo yêu cầu chủ game ngày 18/12/2026.

## ASSET-COLLISION-V2 — hồ sơ đồng bộ

- [Bộ quy chuẩn chủ đạo V2 trong dự án](../isometric-asset-collision-standard-v2.md).
- [Mẫu manifest V2](../isometric-asset-manifest-v2.template.json).
- [Isometric Game Asset Artist — toàn bộ thay đổi V2](v2/isometric-game-asset-artist.patch): hướng dẫn skill, mỹ thuật, pipeline, manifest/template và geometry-collision-v2. Bản cập nhật skill đã xác minh lưu thành công.
- [HTML5 Game Studio — toàn bộ thay đổi V2](v2/html5-game-studio.patch): hướng dẫn skill, sản xuất/hoạt ảnh, di chuyển và hợp đồng tích hợp. Bản cập nhật skill đã xác minh lưu thành công.

Các patch lưu toàn bộ delta của hai skill tương ứng, đường dẫn tương đối theo gốc mỗi skill; phục vụ truy vết/khôi phục thay đổi, **không chạy trực tiếp vào cây mã nguồn game**. Tài liệu dự án và manifest đã duyệt là nguồn áp dụng cho game; patch là hồ sơ lịch sử, không tự thay đổi yêu cầu dự án. Không sao chép toàn bộ framework generic hoặc dữ liệu không liên quan vào game.

## Quy chế cập nhật tiếp theo

1. Mọi thay đổi thuộc dự án (thiết kế/GDD, quy chuẩn, dữ liệu/map, hình ảnh và asset nguồn cần thiết, manifest, công cụ, runtime client/server, kiểm thử, ghi chú kỹ thuật và bằng chứng có thể lưu an toàn) phải vào repository chính. Không để bản cuối chỉ ở chat, ZIP, môi trường tạm, repository khác hoặc skill.
2. Khi sửa skill vì yêu cầu của dự án, cập nhật ngay quy chuẩn/manifest liên quan trong repository chính và lưu phần thay đổi skill liên quan (delta hoặc tài liệu tương đương), có mã phiên bản để đối chiếu. Skill có thể vẫn được cài/lưu tại nơi quản lý skill riêng, nhưng game không phụ thuộc việc đọc phiên chat trước đó để biết tiêu chuẩn.
3. Trước sửa đọc AGENTS.md và tài liệu hiện hành trong main; giữ dữ liệu đã có, ghi các thay đổi tương thích và lý do. Triển khai thay đổi kỹ thuật an toàn theo nhánh hoặc commit, kiểm hồi quy/preview trước tích hợp main; xác minh file thực tế trên main. Không gọi hoàn thành nếu mới tạo branch/PR hoặc chưa đưa bản cuối vào main. Không ghi đè bản làm việc song song hoặc force-push.
4. Ghi commit, đường dẫn, hạng mục đã triển khai và tình trạng test, kể cả phần chưa chạy/đang chờ duyệt. Không đăng mật khẩu, token, dữ liệu riêng, hoặc tài nguyên không có quyền phân phối; nếu ảnh lớn cần dùng giải pháp lưu nguồn được repo hỗ trợ, giữ metadata/đường dẫn/hash, báo rõ và không coi ảnh thiếu là đã đưa lên.
5. Cập nhật chuẩn không đồng nghĩa với cập nhật thuật toán. Tính đến bản ghi này, V2 đã được đồng bộ về tài liệu và skill; runtime va chạm V2 đã triển khai đợt 1 theo [báo cáo](../collision-v2-runtime-implementation.md), chưa nghiệm thu toàn bộ asset, không đổi build game chỉ vì lưu hồ sơ.

## ASSET-GEOMETRY-V3 — mở rộng bắt buộc

- [Quy chuẩn V3](../isometric-geometry-standard-v3.md), [mẫu manifest V2 bổ sung geometryProof/GEO](../isometric-asset-manifest-v2.template.json), [mẫu kiểm định kho](../isometric-inventory-audit-v3.template.csv).
- [Toàn bộ delta Isometric Game Asset Artist](v3/isometric-game-asset-artist.patch) và [toàn bộ delta HTML5 Game Studio](v3/html5-game-studio.patch) (đường dẫn tương đối gốc từng skill).
- [Công cụ kiểm metadata](../../../tools/validate_isometric_geometry.py): 17/17 tình huống tự kiểm tổng hợp PASS; dữ liệu mẫu chưa đo phải FAIL. Chạy `python3 tools/validate_isometric_geometry.py --self-test`. Không phải bằng chứng duyệt hình 407 mục hay gameplay. Các skill được cập nhật riêng theo quy trình lưu và kiểm tra lại; bản chuẩn, manifest và công cụ trong repository là nguồn chính cho game. Không có thay đổi runtime/map/asset trong bản cập nhật chuẩn này.

## ASSET-SIZE-V4 — yêu cầu mới về tỷ lệ và độ nét

- [Quy chuẩn kích thước world 2×/cỏ nền 1×, native master 3× đích mới](../isometric-size-standard-v4.md).
- Delta skill: [Isometric Game Asset Artist](v4/isometric-game-asset-artist.patch), [HTML5 Game Studio](v4/html5-game-studio.patch).
- [Đợt tường thành](../wall-family-v3/README.md): đề xuất khung 2×, 2 master nháp còn lỗi endpoint, không tích hợp vào runtime. Tài liệu và skill không tự làm thay đổi 407 tài nguyên.
