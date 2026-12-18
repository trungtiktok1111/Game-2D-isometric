# ASSET-RELEASE-V4 — kiểm thử và phát hành tài nguyên

Quy định cho Game-2D-isometric, Sơn Hà Xã Tắc. Áp dụng cùng ASSET-COLLISION-V2, ASSET-GEOMETRY-V3 và ASSET-SIZE-V4.

## Cổng nghiệm thu bắt buộc

- Mỗi ID, hướng và trạng thái là một tài nguyên có phiên bản và hash xác định. Dùng hình học XYZ, pivot, sockets, footprint và vùng đi/chặn riêng; các mép mặt bằng theo trục lưới 64×32. Mái có sống/mép theo đúng trục thế giới, không hội tụ hay phình sai phối cảnh. Xác minh các cạnh độc lập trên ảnh thực.
- Kích thước thế giới và hiển thị 2× baseline đã đo, cỏ nền giữ nguyên; master thực >= 3× kích thước hiển thị mới, không upscale giả. 
- Nạp mọi ảnh mới vào chính renderer game. Thử ở 1× toàn thân, 3× cận chân và đỉnh/mái/tán; bật lưới/footprint; quan sát nhân vật đúng tỷ lệ. Kiểm đi xuyên chân (phải chặn), đi vòng, vùng xuyên dưới tán/hiên hợp lệ, cổng mở/đóng, trước/sau và che khuất. Ráp các mảnh thực, không tự nối. Kiểm bản sao map thật và các tuyến di chuyển bị ảnh hưởng, đi bộ/cưỡi ngựa, tương thích map/save.
- Ghi bằng chứng theo ID, variant, hash và phiên bản engine. Phân biệt kiểm renderer cục bộ, browser/playthrough và live. Không coi test metadata hay test collider là chứng nhận ảnh đẹp, không coi hình riêng là bằng chứng gameplay.
- Ảnh chưa đạt hoặc thiếu bằng chứng ở trạng thái DRAFT/HOLD/REJECTED, không vào kho đặt tài nguyên chính thức. Giữ ID/file cũ đang được map tham chiếu cho đến khi có migration đạt; không tự xóa phá map.
- Chỉ APPROVED khi đạt mọi cổng V2/V3/V4, kiểm game thực tế và có nghiệm thu mỹ thuật của chủ game. Đăng ký image, kích thước/anchor, hướng, collider, occlusion, trạng thái và luật đặt đồng bộ vào catalog. Mỗi phiên bản mới đã duyệt phải lên GitHub main và vào kho tài nguyên game cùng một lần tích hợp. Xác minh commit, asset file, registry, mở kho trên web chính thức và đặt thử asset. Chỉ báo RELEASED sau khi xác minh đủ, không chỉ lưu ảnh hay ZIP.

## Trạng thái đợt sản xuất 18/12/2026

| Nhóm | Số ảnh đã kiểm bằng renderer cục bộ | Trạng thái |
| --- | ---: | --- |
| Tường/cổng bản vẽ đầu | 6 | REJECTED — hình học chân không đạt |
| Tường/cổng nghiên cứu vật liệu | 9 | HOLD — bản thử |
| Tường/cổng cải tiến khối đá | 9 | HOLD — một số đo đạt; mỹ thuật, ghép nối và migration map chưa đủ |
| Nhà phố | 1 | REJECTED — mái, góc chân không đạt |
| Liễu | 1 | HOLD — chân rễ và che khuất chưa nghiệm thu |
| Tổng | 26 | 0 APPROVED, 0 RELEASED |

26 ảnh đã được nạp thử bằng renderer Canvas của game trong môi trường cục bộ, không phải xác nhận browser/live. Các mẫu đề xuất vùng chặn chỉ là dữ liệu kiểm thử. Không có asset mới được phát hành trong lần cập nhật quy định này; kho hiện hữu không bị thay đổi. 407 ID của kho là phạm vi kiểm kê, không phải số ảnh V4 đã sản xuất và đạt.
