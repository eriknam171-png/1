# iPhone Camera App

Web app chụp ảnh trên trình duyệt, đóng dấu thời gian/GPS trên ảnh và lưu/chia sẻ.

## Chạy trên GitHub Pages

1. Tạo repository GitHub tên `iphone-camera-app`.
2. Tải toàn bộ nội dung thư mục này lên thư mục gốc của repository.
3. Vào **Settings → Pages**.
4. Trong **Build and deployment**, chọn **Deploy from a branch**.
5. Chọn branch `main`, folder `/ (root)`, nhấn **Save**.
6. Chờ GitHub Pages xuất bản và mở URL HTTPS được GitHub cung cấp.

## Sử dụng trên iPhone

- Mở URL HTTPS bằng Safari.
- Cho phép quyền Camera.
- Cho phép Location nếu muốn đóng dấu tọa độ GPS.
- Nhấn nút chụp: ứng dụng tự mở bảng chia sẻ iOS để anh chọn “Lưu hình ảnh”. Khi đóng bảng chia sẻ, camera tự mở lại để chụp tấm tiếp theo. Nếu trình duyệt không hỗ trợ chia sẻ file, ứng dụng tự tải ảnh xuống.
- Có thể chọn **Add to Home Screen** trong menu chia sẻ Safari để tạo biểu tượng ngoài màn hình chính.

## Giới hạn trình duyệt

- Trình duyệt iOS quyết định camera vật lý nào được cấp cho trang. Ứng dụng yêu cầu camera sau và độ phân giải cao, nhưng không thể bảo đảm chọn chính xác cảm biến Wide 1x trên mọi phiên bản iOS.
- Flash/torch chỉ hoạt động nếu Safari công bố khả năng hỗ trợ cho camera đang dùng.
- Lưu vào Photos phụ thuộc bảng chia sẻ/tải xuống của iOS.
- GPS được giữ dưới dạng tọa độ; ứng dụng không gọi dịch vụ bên ngoài để đổi tọa độ thành tên địa chỉ.
- Camera cần HTTPS và người dùng phải cấp quyền. Không có ảnh nào được tải lên máy chủ.
