# Phóng ảnh tài nguyên ×2 bằng AI (Real-ESRGAN x4plus, chạy CPU)

Ảnh trong `assets/town/` có độ phân giải gấp đôi cỡ vẽ trên màn hình. Những loại hay được phóng to trong trình chỉnh sửa bản đồ
(nhà, cây lớn — danh sách ở `list.txt`) đã được phóng thêm ×2 bằng AI để phóng tới 200–400% vẫn nét.
Game vẽ theo cỡ khai báo trong dữ liệu, không theo số điểm ảnh, nên thay ảnh không đổi cỡ vật trên bản đồ.

Chạy lại (không cần GPU, không tốn credit):

```bash
pip install onnx onnxruntime numpy scipy pillow
curl -LO https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-ubuntu.zip
unzip realesrgan-ncnn-vulkan-20220424-ubuntu.zip -d esr
python3 tools/upscale/ncnn2onnx.py esr/models/realesrgan-x4plus.param esr/models/realesrgan-x4plus.bin x4plus.onnx
while read k; do python3 tools/upscale/upscale.py x4plus.onnx assets/town/$k.webp out/$k.webp; done < tools/upscale/list.txt
```

`upscale.py`: lan màu vào vùng trong suốt trước khi phóng (tránh viền), mạng phóng ×4 rồi thu Lanczos về ×2, kênh trong suốt phóng Lanczos.
Mỗi ảnh chỉ phóng một lần (ảnh đã phóng thì đừng phóng lại).
