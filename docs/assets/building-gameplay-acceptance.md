# Cổng kiểm tài nguyên nhà cửa isometric trong game

Áp dụng trước khi đưa **mỗi** sprite vào `assets/town/` hoặc gán vào `js/data/props.js`. Chuẩn camera nền: ô 64 × 32 px, trục ảnh (+32,+16) và (−32,+16), camera cố định; nhân vật tham chiếu cao khoảng 65 px.

## 1. Góc và hình học

- Hai trục chân công trình sau chiếu phải theo hai đường chéo của ô 2:1: độ dốc trên màn hình gần +0,5 và −0,5; cạnh cùng phương song song, không có điểm tụ.
- Thấy mặt mái từ trên và **hai mặt nhà**; căn nhà nhìn chính diện đối xứng dù có mái là **không đạt**. Kiểm bằng dấu mốc chân tường, không đo mép mái cong để suy ra trục.
- Kích thước địa hình, bậc, cửa và công trình phải phù hợp ô 64 × 32, nhân vật 65 px ở **tỷ lệ hiển thị**, không suy từ kích thước PNG nguồn. Lưu `displaySize`, `footprintTiles` và `anchor` trong metadata riêng cho từng món.

## 2. Công năng trong map đang chơi

- Một nhà kín, không vào bên trong: một sprite `solid` được phép, nhưng phải có vùng chặn theo chân tường, lối cửa/điểm tương tác nằm trên đường đi và có chỗ cho người đứng trước cửa.
- Công trình có sân nội bộ, cổng, nhiều dãy nhà: phải **tách** nền sân, thân/tường/cổng, mái che và vùng va chạm; nhân vật đi trong sân, qua cổng, hoặc bị mái che phải hoạt động đúng. Không gộp cả quần thể thành một ảnh duy nhất.
- Tông môn, chợ, lò rèn, tiệm thuốc: có khoảng trống đứng và luồng người đến NPC. Đặt thử cạnh nhân vật, đường đi và nhiều người chơi trước khi gán vào map.

## 3. Tệp và chống trùng

- Nguồn có alpha ngoài silhouette thực, không hào quang hay viền màu. Tài nguyên nguồn >= 3× kích thước hiển thị; các lớp cùng canvas và cùng điểm neo.
- Đối chiếu danh mục trong `building-dedup-inventory-v1.md`, ảnh trên `main` và PR đang mở. Giữ ảnh đã có, không đổi tên/ghi đè để che trường hợp giống ảnh.
- Kiểm bằng ảnh chụp màn chơi: kích thước người/cửa, mái che, đường đi, va chạm sát chân. Chỉ chuyển trạng thái `draft` -> `usable` khi đã qua cả ảnh riêng lẫn bố trí trong game.

## Kết quả rà soát các bản phác mới

| Phác thảo | Nhận xét | Trạng thái |
| --- | --- | --- |
| Chính am Nga My nhìn thẳng | Mặt tiền đối xứng, không lộ hai trục tường đúng camera | **Loại; không đưa GitHub** |
| Chính am Nga My vẽ lại góc chéo | Có hai mặt tường, trục gần 2:1; còn thiếu thông số footprint, điểm neo và ảnh đặt cạnh người | **Phác thảo; chưa tích hợp** |
| Ám Khí Bảo Đường Môn | Có góc chéo và nhận diện, nhưng sân/cổng/xưởng gộp một ảnh; chưa có lớp và vùng đi trong sân | **Phác thảo; phải tách module** |
| Quang Minh Hỏa Đỉnh Minh Giáo | Góc chéo tương đối đúng; sân, cổng, tường, điện gộp một ảnh, viền đỏ ở các mép | **Loại khỏi tài nguyên sử dụng; không đưa GitHub** |
| Kiếm Các Hoa Sơn | Góc chéo và nhận diện; chưa kiểm tỷ lệ với nhân vật, mái che và khả năng tiếp cận cửa | **Phác thảo; chưa tích hợp** |

Những ảnh này không được tính vào số công trình game hoàn tất. Bản phối cảnh chỉ giúp chốt ý tưởng. Bước sản xuất là dựng công trình thành tài nguyên có footprint và lớp chức năng, rồi kiểm trong một scene của game ở camera thực tế.
