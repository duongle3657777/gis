# Bản đồ điểm ngập và tuyến tránh — Nghĩa Đô

Demo bản đồ dùng dữ liệu đường nền OpenStreetMap (OSM), OSRM cho tuyến gốc và Valhalla cho tuyến tránh vùng ngập. Không cần Google API key, tài khoản Google Cloud hay billing. Người dùng đặt điểm đi, điểm đến và điểm ngập giả định trực tiếp trên bản đồ.

## Yêu cầu

- Python 3, không cần cài thêm thư viện.
- Kết nối internet để tải thư viện Leaflet, bản đồ OSM và tuyến từ OSRM/Valhalla.

## Cấu trúc mã nguồn

- `index.html`: cấu trúc trang và các thành phần giao diện.
- `styles.css`: kiểu hiển thị, màu sắc và bố cục thích ứng.
- `app.js`: thao tác bản đồ, điểm ngập và tính toán tuyến đường.
- `server.py`: máy chủ cục bộ phục vụ trang và các tệp CSS/JavaScript.

## Chạy trên Windows PowerShell

Mở PowerShell tại thư mục dự án:

```powershell
python .\server.py
```

Mở `http://127.0.0.1:8000`.

## Cách dùng

1. Chọn **Điểm xuất phát**, rồi nhấp lên bản đồ để đặt A.
2. Chọn **Điểm đến**, rồi nhấp lên bản đồ để đặt B.
3. Chọn **Điểm ngập giả định**, rồi nhấp một hoặc nhiều vị trí. Bảng điều khiển hiển thị trạng thái các điểm đã đặt; hướng dẫn trên bản đồ đổi theo bước đang chọn.
4. Chọn bán kính ảnh hưởng (mặc định 100 m, hệ thống tự cộng vùng đệm 25 m) và bấm **Tìm tuyến an toàn**.
5. Xem tối đa 3 tuyến khác nhau; chỉ tuyến gốc và phương án ngắn nhất được bật ban đầu. Dùng checkbox từng tuyến hoặc nút **Hiện tất cả tuyến** để so sánh.
6. Dùng **Xóa điểm ngập** nếu muốn xóa các điểm ngập đã thêm; điểm A/B không bị xóa.

Bảng thiết lập cuộn độc lập với bản đồ để vị trí bản đồ luôn đứng yên khi điều chỉnh. Trên điện thoại, bản đồ nằm phía trên bảng thiết lập và vẫn giữ nguyên khi cuộn các tùy chọn. Giao diện dùng nền trắng, chữ đen; màu tuyến và vùng ngập trên bản đồ được giữ lại để phân biệt các lớp dữ liệu.

## Dữ liệu, ghi công và giới hạn

- Bản đồ nền dùng dữ liệu OpenStreetMap và hiển thị ghi công trên bản đồ: © OpenStreetMap contributors. Dữ liệu OSM có giấy phép ODbL.
- Tuyến gốc được OSRM tính theo mạng đường ô tô OpenStreetMap. Khi tuyến gốc cắt vùng ngập, Valhalla nhận các vùng tròn dưới dạng polygon cấm và tự tìm đường trên mạng đường ô tô thay vì ứng dụng tự đặt điểm vòng tránh. Các polygon được mở rộng nhẹ để bù sai số hình học; ứng dụng vẫn kiểm tra lại toàn bộ tuyến với bán kính ngập cộng vùng đệm 25 m.
- Nếu A hoặc B nằm trong vùng ngập, không thể tránh vùng đó ngay tại điểm đầu/cuối. Ứng dụng chỉ cho phép đoạn liên tục rời khỏi A hoặc đi vào B trong vùng đó, tránh các vùng ngập khác và đánh dấu tuyến nét đứt kèm cảnh báo; nếu không có đoạn đường an toàn sau khi rời vùng, ứng dụng không đề xuất tuyến.
- Ứng dụng hiển thị tối đa 3 tuyến khác nhau. Tuyến an toàn được xếp theo quãng đường ngắn nhất trong các phương án tìm được, rồi mới đến thời gian; các tuyến tiếp theo ưu tiên khác biệt hình học. Một số mức nới rộng vùng cấm được thử để gợi ý thêm đường khác, nhưng mọi tuyến hiển thị đều phải vượt qua kiểm tra vùng ngập.
- Cả OSRM và Valhalla đều dùng dữ liệu đường OpenStreetMap, không phải Google Maps và không đại diện tình trạng giao thông trực tiếp. Ngõ chỉ được dùng nếu dữ liệu có đường liên thông và cho phép ô tô đi qua theo cấu hình định tuyến.
- Checkbox ở từng kết quả bật/tắt riêng đường trên bản đồ. Ban đầu chỉ hiện tuyến gốc và phương án ngắn nhất để giảm chồng lấp; có thể bật tất cả khi cần so sánh.
- Khi tuyến gốc không bị ảnh hưởng, ứng dụng dùng các tuyến thay thế OSRM trả về và thử thêm các điểm trung gian lệch khỏi tuyến; các phương án vẫn được kiểm tra không cắt vùng ngập giả định.
- Nếu không tìm được đường đi an toàn trong dữ liệu đường hiện có, ứng dụng không coi tuyến gốc là phương án được khuyến nghị.
- Dịch vụ demo công khai OSRM/Valhalla và máy chủ tile OSM được cung cấp theo khả năng, không có cam kết hoạt động liên tục. Không dùng để gửi nhiều yêu cầu hoặc làm dịch vụ sản xuất; nếu dịch vụ bận/lỗi, đợi rồi thử lại.
- Điểm ngập do người dùng đặt là giả định. Vùng tròn và bán kính chỉ phục vụ minh họa phân tích.
- Khoảng cách từ đường tuyến đến điểm ngập được xấp xỉ cục bộ bằng hình học phẳng ở khu vực Hà Nội; tuyến cũng được kiểm tra thêm vùng đệm 25 m để bù sai số vị trí và bề rộng đường.
- Dịch vụ định tuyến công khai có thể thiếu đường hoặc tạm thời không hoạt động; không tìm thấy tuyến an toàn trong dữ liệu hiện có không đồng nghĩa chắc chắn không tồn tại tuyến khác.

Tài liệu: [OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/), [OSRM HTTP API](https://project-osrm.org/docs/v5.24.0/api/), [Valhalla Route API](https://valhalla.github.io/valhalla/api/route/api-reference/), [OpenStreetMap copyright and licence](https://www.openstreetmap.org/copyright).
