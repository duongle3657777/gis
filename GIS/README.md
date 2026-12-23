# Bản đồ điểm ngập và tuyến đường cần tránh

> Bài tập lớn môn Hệ thống thông tin không gian (GIS)  
> Phạm vi sử dụng: toàn quốc Việt Nam  
> Khu vực mặc định khi mở bản đồ: Hoàng Quốc Việt, Nghĩa Đô, Hà Nội

Ứng dụng web giúp người dùng tìm địa danh/địa chỉ tại Việt Nam, đặt điểm đi, điểm đến và các điểm ngập giả định trên bản đồ; sau đó tìm tuyến đường theo mạng giao thông OpenStreetMap, cảnh báo tuyến đi qua vùng ngập và đề xuất các tuyến thay thế. Có thể di chuyển bản đồ đến các tỉnh thành trên cả nước; Nghĩa Đô chỉ là vị trí mở đầu và ví dụ minh họa.

## Demo giao diện

![Giao diện ứng dụng GIS](docs/images/giao-dien-hien-tai.png)

*Giao diện cho phép đặt A, B, điểm ngập, điều chỉnh bán kính và xem kết quả tuyến trên bản đồ.*

## Tính năng chính

- Đặt điểm xuất phát **A** và điểm đến **B** trực tiếp trên bản đồ.
- Tìm địa chỉ, đường, phường/xã, quận/huyện hoặc tỉnh/thành phố tại Việt Nam; chọn kết quả để phóng tới khu vực.
- Thêm nhiều điểm ngập giả định **N1, N2, ...**.
- Điều chỉnh bán kính ảnh hưởng từ 10 đến 1000 m.
- Tự cộng vùng đệm an toàn 25 m để giảm sai số vị trí.
- Tìm tuyến gốc bằng OSRM.
- Tìm tối đa 3 tuyến tránh bằng Valhalla khi tuyến gốc gặp vùng ngập.
- Kiểm tra lại hình học tuyến trước khi hiển thị.
- Bật/tắt từng tuyến để tránh chồng lấp.
- Hiển thị trạng thái điểm đã đặt và hướng dẫn từng bước.
- Bố cục phù hợp với máy tính và điện thoại.
- Bảng thiết lập cuộn độc lập, bản đồ không di chuyển theo.

> **Tìm địa điểm:** nhập từ khóa rồi nhấn **Tìm**. Chọn kết quả để định vị bản đồ, sau đó nhấp vị trí chính xác để đặt A, B hoặc điểm ngập. Tìm kiếm chỉ di chuyển/định vị bản đồ, không tự đặt điểm hành trình.

## Minh họa kết quả

### Tuyến tránh vùng ngập

![Tuyến tránh vùng ngập](docs/images/tuyen-tranh-ngap.png)

Tuyến xanh lá đi quanh các vùng ngập giả định; tuyến đỏ nét đứt là tuyến gốc đi qua vùng ảnh hưởng và không được khuyến nghị.

### So sánh nhiều phương án

![So sánh các tuyến](docs/images/so-sanh-tuyen.png)

Ứng dụng có thể hiển thị nhiều tuyến khác nhau để người dùng so sánh hướng đi, quãng đường và mức độ tránh vùng ngập.

## Công nghệ sử dụng

| Thành phần | Công nghệ | Mục đích |
|---|---|---|
| Giao diện | HTML5, CSS3 | Cấu trúc và bố cục trang |
| Xử lý logic | JavaScript ES6+ | Sự kiện, tính toán và điều phối định tuyến |
| Bản đồ | Leaflet 1.9.4 | Marker, circle, polyline, zoom và pan |
| Dữ liệu nền | OpenStreetMap | Bản đồ đường phố và dữ liệu đường |
| Tuyến gốc | OSRM | Tìm đường theo mạng đường thực tế |
| Tuyến tránh | Valhalla | Loại vùng ngập khỏi mạng đường |
| Tìm địa điểm | Nominatim (OpenStreetMap) | Tìm địa chỉ/địa danh trong Việt Nam |
| Máy chủ cục bộ | Python `http.server` | Phục vụ các tệp của ứng dụng |

Ứng dụng không cần Google Maps API key, tài khoản Google Cloud hoặc billing.

## Cấu trúc dự án

```text
GIS/
├── index.html
├── styles.css
├── app.js
├── server.py
├── README.md
└── docs/
    └── images/
        ├── giao-dien-hien-tai.png
        ├── tuyen-tranh-ngap.png
        └── so-sanh-tuyen.png
```

| Tệp | Vai trò |
|---|---|
| `index.html` | Khung HTML, các nút điều khiển, panel kết quả và vùng bản đồ |
| `styles.css` | Màu sắc, bố cục desktop/mobile và thanh cuộn riêng |
| `app.js` | Đặt điểm, gọi API, kiểm tra vùng ngập, chọn tuyến và vẽ kết quả |
| `server.py` | Máy chủ cục bộ phục vụ HTML, CSS và JavaScript |
| `README.md` | Hướng dẫn sử dụng và mô tả kỹ thuật |

## Yêu cầu hệ thống

- Python 3.
- Trình duyệt hiện đại: Chrome, Edge hoặc Firefox.
- Kết nối Internet để tải Leaflet, bản đồ OpenStreetMap và kết quả định tuyến.
- Dịch vụ Nominatim dùng để tìm địa điểm; tìm kiếm chỉ chạy khi gửi biểu mẫu, không gọi tự động theo từng ký tự.
- Không cần cài thư viện Python bổ sung.

## Cách chạy

1. Mở PowerShell tại thư mục dự án.
2. Chạy:

   ```powershell
   python .\server.py
   ```

3. Mở trình duyệt:

   ```text
   http://127.0.0.1:8000
   ```

4. Dừng máy chủ bằng `Ctrl+C` trong cửa sổ Terminal.

## Hướng dẫn sử dụng

### 1. Tìm khu vực

Nhập địa chỉ hoặc địa danh tại Việt Nam, ví dụ **Hoàng Quốc Việt, Hà Nội**, **Phường Bến Nghé, TP. Hồ Chí Minh** hoặc tên tỉnh/thành phố. Nhấn **Tìm**, sau đó chọn kết quả phù hợp. Bản đồ sẽ phóng tới khu vực và đánh dấu vị trí tìm được. Có thể di chuyển/zoom thêm để chọn chính xác đường hoặc ngõ.

### 2. Đặt điểm xuất phát

Chọn **Điểm xuất phát**, sau đó nhấp vị trí A trên bản đồ. Marker A xuất hiện và hệ thống chuyển sang bước chọn điểm đến.

### 3. Đặt điểm đến

Chọn **Điểm đến**, sau đó nhấp vị trí B trên bản đồ.

### 4. Thêm điểm ngập

Chọn **Điểm ngập giả định** và nhấp một hoặc nhiều vị trí. Mỗi điểm được đánh dấu N1, N2, ...

### 5. Chọn bán kính

Nhập bán kính ảnh hưởng của mỗi điểm ngập. Giá trị mặc định là 100 m. Hệ thống cộng thêm vùng đệm 25 m khi kiểm tra tuyến.

### 6. Tìm tuyến

Nhấn **Tìm tuyến an toàn**. Ứng dụng sẽ:

1. Kiểm tra dữ liệu đầu vào.
2. Gọi OSRM để lấy tuyến gốc.
3. Xác định tuyến gốc có cắt vùng ngập hay không.
4. Gọi Valhalla để tìm tuyến thay thế nếu cần.
5. Kiểm tra lại khoảng cách tới mọi vùng ngập.
6. Loại tuyến trùng hoặc quá giống nhau.
7. Vẽ tối đa 3 tuyến và hiển thị khoảng cách, thời gian.

### 7. Xem từng tuyến

- Dùng checkbox để bật/tắt từng tuyến.
- Nhấn **Hiện tất cả tuyến** để so sánh.
- Nhấn **Chỉ tuyến gốc + tốt nhất** để giảm chồng lấp.
- Nhấn **Xóa điểm ngập** để xóa các điểm ngập nhưng giữ A và B.

## Ý nghĩa màu sắc

| Ký hiệu | Ý nghĩa |
|---|---|
| A | Điểm xuất phát |
| B | Điểm đến |
| N1, N2, ... | Điểm ngập giả định |
| Đỏ nét đứt | Tuyến gốc đi qua vùng ngập; không khuyến nghị |
| Xanh lá | Tuyến tránh thứ nhất |
| Tím | Tuyến tránh thứ hai |
| Cam | Tuyến tránh thứ ba |
| Vùng đỏ trong suốt | Phạm vi ảnh hưởng của điểm ngập |

## Kiến trúc hoạt động

```text
Người dùng
   │
   ▼
index.html
   │
   ├── styles.css ──> bố cục và giao diện
   └── app.js
        │
        ├── Nominatim ─────────> tìm địa danh/địa chỉ tại Việt Nam
        ├── Leaflet ───────────> bản đồ, marker, circle, polyline
        ├── OSRM ──────────────> tuyến gốc
        ├── Valhalla ──────────> tuyến tránh vùng ngập
        └── Kiểm tra hình học ─> loại tuyến cắt vùng ngập
```

## Luồng xử lý trong `app.js`

1. `searchPlaces()` gửi từ khóa tới Nominatim giới hạn trong Việt Nam.
2. `selectSearchResult()` phóng bản đồ tới kết quả, không tự đặt A/B.
3. `setMode()` chọn chế độ đặt A, B hoặc điểm ngập.
4. `handleMapClick()` nhận tọa độ người dùng nhấp.
5. `addFloodPoint()` lưu điểm ngập và vẽ vùng ảnh hưởng.
6. `findRoutes()` kiểm tra dữ liệu và gọi OSRM.
7. `routeFloodIntersections()` tính khoảng cách từ tuyến đến từng điểm ngập.
8. `buildFloodExclusionRings()` chuyển vùng tròn thành polygon 32 cạnh.
9. `requestValhallaRoutes()` gửi polygon cấm đến Valhalla.
10. `isSafeFloodAvoidingRoute()` kiểm tra tuyến kết quả lần cuối.
11. `selectDiverseRoutes()` loại tuyến trùng và ưu tiên các hướng khác nhau.
12. `drawRoute()` và `routeSummary()` vẽ tuyến và tạo kết quả.

## Thuật toán kiểm tra vùng ngập

Mỗi đoạn tuyến được xem là một đoạn thẳng. Ứng dụng tính khoảng cách ngắn nhất từ điểm ngập đến đoạn thẳng đó bằng phép chiếu vuông góc:

```text
t = ((P - A) · (B - A)) / |B - A|²
t = clamp(t, 0, 1)
Q = A + t × (B - A)
khoảng_cách = |P - Q|
```

- Nếu khoảng cách nhỏ hơn hoặc bằng bán kính an toàn, tuyến cắt vùng ngập.
- Tuyến chỉ được hiển thị là an toàn khi không cắt bất kỳ vùng nào.
- Nếu A hoặc B nằm trong vùng ngập, ứng dụng cho phép rời khỏi A hoặc đi vào B nhưng vẫn tránh các vùng ngập còn lại.

## Kiểm thử

Các trường hợp đã kiểm tra:

- Đặt A, B và điểm ngập hợp lệ.
- Không đặt đủ A hoặc B.
- Không có điểm ngập.
- Bán kính ngoài phạm vi cho phép.
- Tuyến gốc không cắt vùng ngập.
- Tuyến gốc cắt vùng ngập.
- A nằm trong vùng ngập.
- A và B cùng nằm trong vùng ngập.
- Tìm kiếm địa danh tại Hà Nội và Thành phố Hồ Chí Minh.
- Tính tuyến OSRM tại Thành phố Hồ Chí Minh, Đà Nẵng và Cần Thơ.
- Tính tuyến Valhalla tại Thành phố Hồ Chí Minh và Đà Nẵng, gồm yêu cầu loại trừ polygon ở Đà Nẵng.
- Hiện/ẩn từng tuyến.
- Cuộn panel thiết lập trên desktop và điện thoại.
- Tải `index.html`, `styles.css` và `app.js` qua máy chủ cục bộ.

## Xử lý lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| Không mở được trang | Kiểm tra `python .\server.py` đang chạy và truy cập đúng cổng 8000 |
| Không tải được bản đồ | Kiểm tra kết nối Internet |
| Không tìm được tuyến | Đặt A/B gần đường giao thông hoặc thử lại khi dịch vụ công khai hoạt động |
| Tuyến gốc đi qua ngập | Đây là cảnh báo; dùng tuyến xanh lá hoặc tuyến thay thế được đề xuất |
| Không tìm được tuyến an toàn | Điều chỉnh điểm hoặc bán kính ngập giả định |
| Trang không cập nhật | Nhấn `Ctrl+F5` để tải lại CSS và JavaScript |

## Giới hạn

- Điểm ngập là dữ liệu giả định, không phải cảnh báo thời gian thực.
- Không tích hợp dữ liệu mưa, mực nước hoặc cảm biến ngập.
- Tìm kiếm giới hạn trong Việt Nam; kết quả địa chỉ phụ thuộc dữ liệu OpenStreetMap.
- OSRM, Valhalla và Nominatim là dịch vụ công khai, có giới hạn sử dụng, có thể tạm thời lỗi hoặc thiếu dữ liệu. Khả năng tìm tuyến thực tế phụ thuộc độ bao phủ của từng dịch vụ.
- Nominatim chỉ được gọi khi gửi biểu mẫu; ứng dụng giới hạn tần suất khoảng một yêu cầu mỗi 1,1 giây theo chính sách dịch vụ.
- Dữ liệu nền phụ thuộc OpenStreetMap.
- Dữ liệu A, B và điểm ngập chưa được lưu sau khi tải lại trang.
- Tuyến chỉ mô phỏng khả năng đi ô tô theo cấu hình định tuyến.

## Hướng phát triển

- Lưu dữ liệu bằng LocalStorage hoặc cơ sở dữ liệu.
- Nhập dữ liệu ngập từ CSV/GeoJSON.
- Kết nối dữ liệu mưa và mực nước thời gian thực.
- Thêm bản đồ nhiệt và mức độ nghiêm trọng.
- Thêm hướng dẫn từng bước theo tên đường.
- Tích hợp đăng nhập và lưu lịch sử tìm tuyến.
- Triển khai máy chủ riêng để tăng độ ổn định.

## Ghi công và tài liệu tham khảo

- [OpenStreetMap Copyright](https://www.openstreetmap.org/copyright)
- [OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)
- [OSRM API](https://project-osrm.org/docs/v5.24.0/api/)
- [Valhalla Route API](https://valhalla.github.io/valhalla/api/route/api-reference/)
- [Nominatim Search API](https://nominatim.org/release-docs/latest/api/Search/)
- [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/)
- [Leaflet Documentation](https://leafletjs.com/reference.html)