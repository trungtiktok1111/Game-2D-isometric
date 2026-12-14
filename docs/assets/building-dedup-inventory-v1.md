# Kiểm kê công trình Sơn Hà Xã Tắc — bản đối chiếu trước khi vẽ

Phạm vi: 62 địa danh (6 đô/thành, 6 khu tân thủ, 10 tông môn, 40 bản đồ quái). Đối chiếu với **`origin/main` tại `bb9486e`**, ảnh thật trong `assets/town/` và `assets/environment/`, cùng các mã công trình được gán tại `js/data/world.js`. Tên xuất hiện trong địa đồ **không** có nghĩa nơi ấy đã có sprite công trình. Bản này chỉ kiểm kê, không đánh dấu công trình là đủ chất lượng hoặc đã tích hợp game.

## Quy tắc chống tạo trùng

1. Tra ảnh có sẵn bằng **mã tệp, hình dáng, công năng, chất liệu và khí hậu**, không chỉ bằng tên địa danh. Giữ nguyên tệp và mã của ảnh dùng được; cùng một sprite có thể được nhiều map dùng lại nếu thật sự phù hợp.
2. Không tạo thêm sprite chỉ vì một địa danh có tên riêng. Bản đồ quái hoang dã có thể không cần nhà; chỉ đặt công trình khi nhiệm vụ, lore hoặc sơ đồ map cần đến.
3. Công trình đang dùng lại nhưng **khác hẳn bản sắc** (chính điện môn phái hoặc đình làng ở sa mạc) được ghi là thiếu **mẫu riêng**, không được ghi nhầm là thiếu ảnh gốc. Không xóa hoặc vẽ đè ảnh gốc.
4. Trước khi sinh ảnh mới, kiểm `git ls-tree origin/main` **và** nhánh/PR tài nguyên đang mở, tra mã tương tự và so hình. Mã mới phải là một công năng hoặc biến thể thật sự mới; đối chiếu hash/pHash trước commit.
5. Từng ảnh sản xuất phải kiểm nền alpha, chân neo, footprint 2:1, hướng sáng, tỷ lệ nhân vật, vết che khuất; bản nguồn đủ lớn để zoom 3×. Ảnh phong cảnh hoặc ảnh giả phối cảnh không thay thế sprite trong game.

## Đô thành

| Địa danh | Tệp có thể dùng lại trên `main` | Kết luận |
| --- | --- | --- |
| Sơn Hà Đế Đô | `ht_dien_chau`, `ht_cua_cung`, `ht_hanh_lang`, `ht_phu_de`, nhóm thành quách `ht_*` | Có bộ cung điện lớn, **không vẽ lại**; cần kiểm quy hoạch kinh đô và công năng còn thiếu trước khi đặt mẫu mới. Bản đồ `duongchau` hiện chưa gán đủ các sprite này. |
| Chu Tước thành | `m23_nha_nghi`, `m23_tong_da`, `m21_khach_diem`, `m21_nha_dan`, `m23_kho_chung`, `pc_01`, `pc_02` | Có nhà ở và dịch vụ dùng trong map `lam_an`; không vẽ lại. |
| Bạch Hổ thành | `m19_khach_diem`, `m19_nha_dan`, `m19_nha_tam_khoang`, `m19_quan_mi`, `m19_chuong_thu`, `m19_kho_cui` | Có nhà vùng tuyết dùng trong `phuong_tuong`; không vẽ lại. |
| Huyền Vũ thành | `ht_dien_chau`, `ht_phu_de`, `ht_nha_pho`, `pc_01`, `pc_02`, `pc_05` | Có công trình đô thị dùng trong `bien_kinh`; chỉ hai mã **quầy** `kt1_sap_rau`, `kt1_sap_gom` được map nhắc tới mà thiếu tệp. |
| Phượng Hoàng thành | `m20_nha_phoi_gom`, `m20_nha_tho_gom`, `m20_quan_com`, `m20_tra_quan`, `m21_khach_diem`, `m21_nha_dan`, `m21_xuong_den` | Có nhà/phố dùng trong `thanh_do`; không vẽ lại. |
| Thanh Long thành | Chỉ có các nhóm nhà ven sông `m23_*`, cửa hàng `rt_cua_hang` cho mục đích **tham chiếu**, chưa có map và bộ kiến trúc riêng | Thiếu ít nhất công trình nhận diện và bộ nhà phố ven cảng; chỉ vẽ các mẫu không trùng nhà ven sông hiện hữu sau khi chốt công năng map. |

## Khu dân cư tân thủ

| Địa danh | Tệp có thể dùng lại trên `main` | Kết luận |
| --- | --- | --- |
| Thanh Thạch thôn | `m21_dinh_nghi`, `dq_nha_tranh`, `dq_kho_lua`, `dq_chuong_trau`, `dq_coi_xay_lua`; quầy `m20_*` | Bộ nhà trong map `lang_hoa_binh` có đủ tệp; **không vẽ lại**. Số lượng, bố trí và ba dịch vụ cần xử lý trong thiết kế map. |
| Lạc Nhật thôn | `m17_choi_mai_la` phù hợp vùng khô; map còn dùng `dq_nha_tranh`, `dq_kho_lua`, `m21_dinh_nghi` và quầy `m23_*` | Giữ tệp sẵn có; thiếu **đình làng và nhà dịch vụ mang kiến trúc hoang mạc** nếu vẫn giữ bối cảnh khô. Không tạo bản sao các lều có sẵn. |
| Cửu Long trấn | Có `m23_*` (bến sông), `m20_*` (phố chợ) để dùng lại nếu hợp bối cảnh | Chưa có map/runtime và công trình nhận diện trấn; chỉ tạo mẫu riêng sau sơ đồ công năng, không tạo lại nhà phố cùng loại. |
| Thanh Khê trấn | `rt_mieu_rung`, `m20_nha_phoi_gom`, `m20_nha_tho_gom`, `m20_lo_gom`, `m20_xuong_det`, `rt_choi_tre` | Bộ nhà trong `lang_truc_lam` có đủ tệp; không vẽ lại. |
| Thanh Vân huyện | `m19_nha_tam_khoang`, `m19_nha_dan`, `m19_kho_cui`, `m19_chuong_thu`, `m19_quan_mi` | Bộ nhà tuyết trong `lang_tuyet_linh` có đủ tệp; không vẽ lại. |
| Lâm Giang huyện | `m23_tong_da`, `m23_nha_nghi`, `m23_nha_luoi`, `m23_nha_cuu_te`, `m23_kho_chung` | Bộ ven sông trong `lang_ngu_ben` có đủ tệp; không vẽ lại. |

## Tông môn

| Môn phái | Công trình đã có | Khoảng trống theo bản sắc |
| --- | --- | --- |
| Thiếu Lâm | `m22_chinh_dien`, `m22_tang_kinh_cac`, `m22_vo_duong`, `m22_trai_duong`, `m22_nha_khach`, `m22_nha_kho`, `m22_thap_chuong` | Giữ bộ hiện hữu. |
| Võ Đang | `vs_chinh_dien`, `vs_dinh_thien`, `vs_gac_chuong`, `vs_thap_da`, `vs_son_mon` | Giữ bộ hiện hữu. |
| Cái Bang | `m23_tong_da`, `m23_nha_nghi`, `m23_kho_chung`, `m23_nha_luoi`, `m23_nha_cuu_te` | Giữ bộ hiện hữu. |
| Nga My | Hiện dùng lại `m22_tang_kinh_cac` làm chính điện; có `rt_mieu_rung`, `rt_choi_tre` | Thiếu **chính am Tịnh Liên** riêng; không sao chép thư các Thiếu Lâm. |
| Đường Môn | Hiện dùng lại `rt_mieu_rung` làm chính điện; có nhà/kho/xưởng `m20_*`, `m22_nha_kho` | Thiếu **Ám Khí Bảo / xưởng cơ quan môn phái** riêng. |
| Minh Giáo | Hiện dùng lại `m22_vo_duong` và `m22_thap_chuong` | Thiếu **Quang Minh Hỏa Đỉnh** nhận diện riêng. |
| Ngũ Độc | `kn_dien_do`, `kn_cong_do`, `kn_te_dan` | Giữ bộ hiện hữu. |
| Hoa Sơn | Hiện dùng lại `m22_tang_kinh_cac`, `m22_vo_duong` | Thiếu **kiếm các Tử Hà** riêng. |
| Cổ Mộ | `m18_den_da`, `m18_lo_ren`, `m18_ngoai_mon_song`, `m18_noi_mon_song` | Giữ bộ hiện hữu. |
| Côn Lôn | `tl_vo_duong`, `tl_lo_ren`, `tl_gac_chuong`, `tl_cong_son_mon` | Giữ bộ hiện hữu. |

## 40 bản đồ quái: chỉ thiết kế công trình có mục đích

`assets/environment/desert_ruin.webp` là **một phế tích hoang mạc đã có**. Các tệp `m17_*`, `m18_*`, `m19_*`, `rt_*`, `kn_*`, `tl_*` cũng chứa đạo cụ/công trình theo khí hậu. Danh sách dưới đây **không phải lệnh vẽ 40 căn nhà**; mỗi khu cần bản bố trí và nhiệm vụ trước khi kết luận có thiếu một công trình riêng.

| Vùng | Tám địa danh | Tài nguyên đã có thể cân nhắc / phần chưa xác định |
| --- | --- | --- |
| Tây · hoang mạc | Hoàng Thổ Pha; Huyền Sa Cốc; Lưu Sa Nhai; Xích Thạch Quan; Vô Ảnh Sa Hải; Tàn Nhật Cổ Đạo; Hắc Phong Liệt Cốc; Thiên Hoang Tuyệt Vực | `desert_ruin.webp`, `m17_choi_mai_la`, `m17_rao_day`, `m17_vach_da`; chỉ thêm ải, trạm, tàn tích nếu sơ đồ có. |
| Bắc · núi lạnh | Tùng Vân Pha; Bạch Vân Sơn; Hàn Tuyền Cốc; Sương Phong Đài; Tuyết Ẩn Sơn; Băng Hà Tuyệt Lộ; Huyền Băng Nhai; Cửu Hàn Thiên Quan | `m19_*`, `tl_*` tuyết; tránh đặt nhà ôn đới/sa mạc. |
| Đông · sông biển | Thanh Triều Châu; Bích Hải Nhai; Hải Vân Đảo; Long Triều Than; Thương Lãng Hải Vực; Vọng Hải Cổ Thành; U Hải Thâm Uyên; Vô Tận Hải Uyên | `m23_*`, `rt_cau_go_*`, `m17_thuyen_nho`; chỉ vẽ kiến trúc cảng/đảo/di tích nếu có địa điểm tương ứng. |
| Nam · rừng đầm | Nam Trúc Lâm; Tử Đằng Cốc; Mê Vụ Đầm; Cổ Mộc U Lâm; Vạn Độc Trạch; Huyết Liên Đàm; Minh Âm U Cốc; Vô Sinh Mật Lâm | `rt_mieu_rung`, `rt_choi_tre`, `kn_dien_do`, `kn_te_dan`; giữ đúng môi trường ẩm rừng/đầm. |
| Tây nam · núi/di tích | Phi Vân Pha; Lạc Anh Sơn; Cổ Kiếm Nhai; Thiên Trụ Thạch Lâm; Đoạn Hồn Quan; Tàn Bia Cổ Địa; U Minh Cổ Tự; Thiên Khuyết Cấm Địa | `m18_den_da`, `m18_bia_da`, `m22_vach_da_nui`; chỉ tạo công trình di tích/quan ải khi cần. |

## Ưu tiên ảnh mới thực sự khác biệt

1. `nga_mi_chinh_am`, `duong_mon_am_khi_bao`, `minh_giao_hoa_dinh`, `hoa_son_kiem_cac` — bốn công trình chính đang dùng lại hình của nơi khác.
2. `lac_nhat_dinh_cat` — đình làng khô hạn; sau đó kiểm ba dịch vụ thôn theo sơ đồ địa phương.
3. Cửu Long trấn, Thanh Long thành — quy hoạch những công năng chưa có, rồi mới sinh sprite riêng.
4. Hai quầy thiếu ở Huyền Vũ thành (`kt1_sap_rau`, `kt1_sap_gom`) nếu còn dùng trong map; đây là quầy, không tính như nhà.

Lưu ý: 211 ảnh trong `assets/town/` phần lớn là sprite WebP cỡ nhỏ, không thể kết luận “zoom 3× sắc nét” chỉ nhờ có tệp. Tăng kích thước riêng của tệp cũ sẽ là một công việc nâng chất lượng được quản lý riêng, không âm thầm ghi đè hoặc tính là ảnh nhà mới.
