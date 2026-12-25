# LOA THÔNG BÁO CHUYỂN KHOẢN SỬ DỤNG ESP32
> **Đề tài cuối kỳ môn học:** Phát triển ứng dụng IoT  
> **Giảng viên hướng dẫn:** TS. Nguyễn Anh Tuấn  
> **Sinh viên thực hiện:** Lã Quốc Huy - 23001609 
> **Trường:** Trường Đại học Khoa học Tự nhiên, Đại học Quốc gia Hà Nội  


## Đặt vấn đề
### 1. Nhu cầu thực tế
Ngày nay, thanh toán bằng mã QR đã trở thành phương thức phổ biến tại các cửa hàng, quán ăn và các điểm bán lớn nhỏ nhờ sự tiện lợi và nhanh chóng. Tuy nhiên, việc xác nhận giao dịch vẫn gặp một số khó khăn như người bán phải thường xuyên kiểm tra điện thoại, dễ bỏ sót thông báo khi đông khách và mất thời gian đối chiếu số tiền nhận được. Việc khách hàng đưa ảnh chụp giao dịch cũng chưa đủ để xác nhận tiền đã vào tài khoản của người bán.

Những vấn đề trên đặt ra nhu cầu xây dựng một thiết bị thông báo chuyển khoản tự động với các chức năng:

- **Thông báo tiền vào bằng giọng nói**: Phát số tiền đã nhận bằng tiếng Việt khi hệ thống tiếp nhận thông tin giao dịch, giúp người bán nhận biết mà không cần liên tục kiểm tra điện thoại.

- **Hiển thị thông tin thanh toán**: Cung cấp mã QR và thông tin tài khoản trên màn hình phía trước, hiển thị giao dịch gần nhất và trạng thái thiết bị trên màn hình phía sau.

- **Theo dõi và điều khiển từ xa**: Sử dụng Node-RED Dashboard để xem lịch sử giao dịch, theo dõi trạng thái và điều chỉnh các chức năng của thiết bị từ máy tính hoặc điện thoại.

- **Thích ứng với điều kiện sử dụng**: Điều chỉnh độ sáng theo cảm biến ánh sáng, hỗ trợ các nút nhấn và sử dụng nguồn pin để thuận tiện bố trí tại quầy.

### 2. Nguồn cảm hứng cho dự án
Ý tưởng xuất phát từ nhu cầu vừa phục vụ khách hàng vừa theo dõi thanh toán của người bán. Khi cửa hàng đông khách, việc phải dừng công việc để mở điện thoại kiểm tra từng giao dịch sẽ gây bất tiện. Một thiết bị thông báo bằng giọng nói kết hợp hiển thị số tiền có thể hỗ trợ người bán tiếp nhận thông tin nhanh chóng và đối chiếu thanh toán thuận tiện hơn.

Bên cạnh đó, đề tài xuất phát từ việc giải quyết một nhu cầu thực tế vận dụng kiến thức hệ thống nhúng và IoT. Việc kết hợp ESP32, màn hình, loa và cảm biến với giao thức MQTT và Node-RED sẽ tạo cơ hội để tìm hiểu một hệ thống hoàn chỉnh, từ tiếp nhận dữ liệu qua Internet đến xử lý, hiển thị và điều khiển phần cứng. Qua đó, em hướng tới tự thiết kế và lập trình một mô hình có tính ứng dụng, phù hợp với phạm vi học phần và có khả năng mở rộng.

## Nội dung chính

### 1. Phần cứng

| Linh kiện | Số lượng | Chức năng |
| :--- | :---: | :--- |
| ESP32 DevKit V1 (ESP32-WROOM-32, 30 chân) | 1 | Xử lý trung tâm, kết nối Wi-Fi và điều khiển ngoại vi. |
| TFT ILI9341 2.4 inch (240 × 320) | 1 | Hiển thị mã QR, thông tin ngân hàng, các giao dịch gần nhất, ngày giờ, âm lượng và độ sáng. |
| MAX98357A | 1 | Nhận tín hiệu âm thanh số I²S và khuếch đại để phát qua loa. |
| Loa 4 Ω – 3 W | 1 | Phát thông báo chuyển khoản và các lời đọc bằng tiếng Việt. |
| BH1750 (module GY-302) | 1 | Đo độ rọi môi trường, hỗ trợ điều chỉnh đèn nền tự động. |
| Nút nhấn 4 chân | 5 | Điều khiển trực tiếp các chức năng của thiết bị. |
| Điện trở 1 kΩ | 1 | Mắc nối tiếp giữa GPIO5 và chân LED của module TFT trong mô hình. |
| Breadboard ZY-40, dây Dupont | 1 bộ | Kết nối linh kiện, thuận tiện tháo lắp và kiểm tra. |
| Nguồn DC 5 V qua USB | 1 | Cấp điện cho ESP32 từ laptop. |
| Vỏ in 3D R1.1 | 1 bộ | Cố định linh kiện, màn hình và loa; mặt sau để hở phục vụ trình diễn, quan sát dây nối. |

#### Hình ảnh linh kiện chính

| 1. ESP32 Devkit V1 | 2. TFT ILI9341 2.4 inch | 3. OLED I2C 0.96 inch |
| :---: | :---: | :---: |
| <img src="https://github.com/user-attachments/assets/17ba51f1-1d18-4823-a3a3-2cb74f1aa5f9" width="220" alt="ESP32"> | <img src="https://github.com/user-attachments/assets/5249714f-3d61-497d-b4d7-77f7870ee992" width="220" alt="TFT"> | <img src="https://github.com/user-attachments/assets/62dae4ce-b2a9-485a-bfdf-4c52fd858194" width="220" alt="OLED"> |
| **4. BH1750 GY-302** | **5. Module MAX98357A** | **6. Loa 4Ω 3W** |
| <img src="https://github.com/user-attachments/assets/3459dceb-3d8b-4f52-9411-4d49602839ef" width="220" alt="BH1750"> | <img src="https://github.com/user-attachments/assets/dd238bcb-eb12-488d-a36b-2bf195c1104b" width="220" alt="MAX"> | <img src="https://github.com/user-attachments/assets/084d9cc6-7cc1-44ea-a327-5b5a5fc529cc" width="220" alt="LOA"> |
| **7. Nút nhấn 4 chân** | **8. Pin Lipo 803040 3.7V** | **9. Module sạc và nâng áp** |
| <img src="https://github.com/user-attachments/assets/7d6f8bfd-e6b3-4ed7-a559-c39d2e9015da" width="220" alt="NutNhan"> | <img src="https://github.com/user-attachments/assets/b38e3ca1-2a59-471b-bdf8-c57aa26e55a4" width="220" alt="PinLipo"> | <img src="https://github.com/user-attachments/assets/f7fb4c8e-550d-43f1-b7aa-7e10588a164a" width="220" alt="Machsac"> |

#### Chức năng các nút nhấn

| Nút | GPIO | Thao tác | Chức năng |
| :---: | :---: | :---: | :--- |
| 1 | 13 | Nhấn 1 lần | Nghe lại giao dịch gần nhất. |
| 2 | 16 | Nhấn 1 lần | Tăng âm lượng. |
| 3 | 17 | Nhấn 1 lần | Giảm âm lượng. |
| 4 | 4 | Nhấn 1 lần | Đổi độ sáng: Tự động → Thấp → Vừa → Cao. |
| 5 | 15 | Nhấn 1 lần | Đọc tổng số tiền nhận được trong ngày. |

Các nút được nối về GND, hoạt động ở mức thấp khi nhấn. Chức năng đọc tổng sử dụng dữ liệu trong ngày, không phải tổng tất cả giao dịch trong lịch sử.

### 2. Phần mềm

| Thành phần | Chức năng |
| :--- | :--- |
| Visual Studio Code + PlatformIO | Phát triển, biên dịch và nạp firmware ESP32 bằng C/C++, Arduino framework. |
| SePay Live API | Cung cấp dữ liệu giao dịch của tài khoản ngân hàng đã kết nối. |
| Python | Lấy giao dịch qua HTTPS, xử lý thông tin tiền vào và ghi dữ liệu vào SQLite. |
| SQLite | Lưu lịch sử giao dịch, hỗ trợ tra cứu, thống kê và lưu các lần chốt ngày. |
| Node-RED | Kết nối dữ liệu với ESP32, xử lý lệnh điều khiển và trạng thái qua mạng nội bộ; nhận dữ liệu cảm biến qua MQTT. |
| Dashboard Node-RED | Sử dụng `node-red-dashboard 3.6.6` kết hợp giao diện tùy chỉnh; hiển thị doanh thu hôm nay, lịch sử, thống kê, biểu đồ độ rọi và trạng thái thiết bị. Hỗ trợ tìm kiếm, lọc dữ liệu, xuất Excel và điều khiển loa. |
| MQTT Broker online | Mosquitto qua MQTT/TLS (cổng 8886); trung chuyển bản tin độ rọi từ ESP32 đến Node-RED. |
| Piper TTS | Tổng hợp tiếng Việt trên laptop (mô hình `vi_VN-vais1000-medium`); dịch vụ giọng nói truyền dữ liệu PCM đến ESP32 qua TCP nội bộ. |

Dashboard trên laptop được mở qua trình duyệt; điện thoại truy cập sau khi ghép nối trong cùng mạng Wi-Fi. Mô hình hiện không sử dụng tính năng truy cập từ Internet bên ngoài mạng nội bộ.

### 3. Nguyên lý hoạt động 

#### Thanh toán và thông báo giao dịch

1. Khách hàng quét mã QR trên màn hình TFT và thực hiện chuyển khoản vào tài khoản ngân hàng.
2. SePay ghi nhận thông tin giao dịch. Chương trình Python trên laptop định kỳ truy vấn API qua HTTPS, xử lý giao dịch tiền vào và kiểm tra mã giao dịch để hạn chế trùng lặp.
3. Giao dịch được lưu vào SQLite. Node-RED lấy dữ liệu và gửi thông tin đến ESP32 qua UDP trong mạng Wi-Fi nội bộ.
4. ESP32 cập nhật giao dịch gần nhất trên TFT và yêu cầu dịch vụ giọng đọc trên laptop tổng hợp thông báo tiếng Việt bằng Piper.
5. Dữ liệu âm thanh được chuyển về ESP32, đi qua giao tiếp I²S đến MAX98357A rồi phát qua loa.
6. Dashboard cập nhật lịch sử, doanh thu trong ngày và trạng thái của thiết bị.

Quét QR không tự kích hoạt thông báo nhận tiền. Thiết bị phát thông báo dựa trên dữ liệu giao dịch hệ thống nhận được từ SePay.

#### Đo độ rọi và điều chỉnh độ sáng

BH1750 đo độ rọi môi trường và gửi số đo cho ESP32 qua I²C. ESP32 sử dụng giá trị này để chọn mức sáng thích hợp trong chế độ tự động, đồng thời gửi dữ liệu lên MQTT Broker online để Node-RED hiển thị đồng hồ và biểu đồ ánh sáng. Người sử dụng có thể đổi mức sáng thủ công bằng nút nhấn hoặc Dashboard.

#### Điều khiển và thống kê trên Dashboard

- Theo dõi doanh thu hôm nay và số giao dịch, xem lịch sử theo khoảng thời gian.
- Tìm kiếm theo mã giao dịch hoặc số tiền; thống kê tổng, số giao dịch, giao dịch lớn nhất/nhỏ nhất và khung giờ nhiều giao dịch.
- Chốt ngày, lưu kết quả đối chiếu doanh thu và xuất Excel.
- Theo dõi âm lượng, độ sáng, độ rọi thực tế, ba trạng thái kết nối chính (Loa, MQTT và SePay) và tối đa bảy hoạt động gần đây.
- Điều khiển âm lượng, độ sáng, nghe lại và đọc tổng; trạng thái từ ESP32 được phản hồi về Dashboard.
- Hỗ trợ giao diện sáng/tối và ghép điện thoại cùng Wi-Fi.

## Sơ đồ khối và lưu đồ thuật toán

### 1. Sơ đồ khối hệ thống

<img src="images/so-do-khoi.png" alt="Sơ đồ khối hệ thống loa chuyển khoản ESP32" width="100%">

<p align="center"><i>Hình 1. Sơ đồ khối hệ thống loa thông báo chuyển khoản sử dụng ESP32.</i></p>

#### Các giao thức truyền thông

| Giao thức | Đường truyền | Mục đích |
| :--- | :--- | :--- |
| HTTPS | SePay Live ↔ Python | Truy vấn dữ liệu giao dịch từ dịch vụ SePay. |
| MQTT | ESP32 → Broker online → Node-RED | Gửi độ rọi của cảm biến BH1750. |
| UDP | Node-RED ↔ ESP32 (Wi-Fi nội bộ) | Truyền dữ liệu giao dịch, lệnh điều khiển và phản hồi trạng thái. |
| TCP | ESP32 ↔ dịch vụ Piper (laptop) | Gửi yêu cầu đọc, nhận dữ liệu âm thanh PCM. |
| HTTP | Trình duyệt ↔ Dashboard | Giám sát và điều khiển trong mạng nội bộ. |
| I²C | ESP32 ↔ BH1750 | Đọc độ rọi. |
| SPI | ESP32 → TFT ILI9341 | Cập nhật nội dung hiển thị. |
| PWM | ESP32 → chân LED TFT | Điều chỉnh độ sáng đèn nền. |
| I²S | ESP32 → MAX98357A | Truyền tín hiệu âm thanh số. |

**Lưu ý:** MQTT Broker chỉ phục vụ truyền dữ liệu cảm biến ánh sáng trong kiến trúc hiện tại. Dữ liệu giao dịch thực được xử lý trên laptop và gửi đến ESP32 qua mạng nội bộ, không gửi thông tin thanh toán qua broker MQTT công cộng.

### 2. Lưu đồ thuật toán tổng quát

```mermaid
flowchart TD
    A([Bắt đầu]) --> B["Khởi tạo ESP32, TFT, BH1750 và các nút"]
    B --> C["Kết nối Wi-Fi, MQTT và dịch vụ trên laptop"]
    C --> D["Python truy vấn giao dịch từ SePay"]
    D --> E{"Có giao dịch tiền vào mới hợp lệ?"}
    E -->|Có| F["Lưu vào SQLite và cập nhật Dashboard"]
    F --> G["Gửi giao dịch đến ESP32 qua UDP"]
    G --> H["Cập nhật TFT, yêu cầu Piper và phát thông báo"]
    E -->|Không| I["Tiếp tục theo dõi"]
    H --> I
    I --> D
    C --> J["Đọc BH1750"]
    J --> K{"Chế độ sáng tự động?"}
    K -->|Có| L["Điều chỉnh đèn nền TFT"]
    K -->|Không| M["Giữ mức sáng thủ công"]
    L --> N["Gửi độ rọi qua MQTT"]
    M --> N
    N --> J
    C --> O["Nhận nút nhấn hoặc lệnh từ Dashboard"]
    O --> P["Thực thi và phản hồi trạng thái"]
    P --> O
```

Ba nhánh giao dịch, cảm biến và điều khiển hoạt động lặp lại; lưu đồ mô tả logic tổng quát chứ không phải một luồng thực thi tuần tự duy nhất.

## Sơ đồ chân và đấu nối

<img src="images/so-do-chan.png" alt="Sơ đồ nối dây ESP32, TFT, MAX98357A, BH1750 và năm nút nhấn" width="100%">

<p align="center"><i>Hình 2. Sơ đồ chân cắm minh họa theo phong cách Fritzing, dựa trên kết nối của mô hình.</i></p>

| Module | Chân module | Chân ESP32 |
| :--- | :--- | :--- |
| TFT ILI9341 | VCC, GND | 3V3, GND |
| | CS, RESET, DC | GPIO27, GPIO26, GPIO25 |
| | SDI/MOSI, SCK, SDO/MISO | GPIO23, GPIO18, GPIO19 |
| | LED | GPIO5 qua điện trở 1 kΩ |
| BH1750 | VCC, GND, ADDR | 3V3, GND, GND |
| | SDA, SCL | GPIO21, GPIO22 |
| MAX98357A | VIN, GND | VIN (5 V từ USB), GND |
| | DIN, BCLK, LRC/WS | GPIO14, GPIO32, GPIO33 |
| Loa | Hai dây loa | SPK+ và SPK− của MAX98357A |

Các chân cảm ứng của TFT, SD/GAIN của MAX98357A không sử dụng trong cách đấu đã chọn. Nối chung GND các module; không nối chung VIN với 3V3. Hai dây loa phải nối vào cặp ngõ ra SPK+/SPK−; không nối một cực loa về GND. Khi tháo lắp cần ngắt nguồn USB và đối chiếu tên chân trên từng module thật.

## Cấu trúc repository

```text
.
├── README.md
├── images/
│   ├── so-do-khoi.png
│   ├── so-do-chan.png
│   ├── mo-hinh-r1.1.png
│   └── lap-tft-thuc-te.webp
├── SourceCode/
│   ├── Mau-ESP32/       # Firmware PlatformIO V14.7
│   ├── Node-RED/        # Flow, giao diện, phụ thuộc Dashboard
│   ├── giong/           # Dịch vụ tổng hợp và truyền giọng đọc
│   ├── sepay_live.py    # Truy vấn, xử lý giao dịch và SQLite
│   ├── BAT-DAU.txt      # Hướng dẫn cài đặt bản tham khảo
│   └── 2-Khoi-dong.cmd  # Launcher Windows
└── Model3D/             # STL và phiếu in vỏ R1.1
```

Mã nguồn trong `SourceCode` là bản tham khảo V14.8.2 được tách từ bộ tài liệu dự án, không phải bản sao thư mục đang hoạt động trên laptop. Các tệp tạo riêng khi cấu hình (Wi-Fi, broker, QR, khóa ký/ghép điện thoại, cơ sở dữ liệu) không có trong repository. Tham khảo [hướng dẫn gốc](SourceCode/BAT-DAU.txt) trước khi cài; bản tham khảo sử dụng cấu hình và bộ Piper của V13 đã có trên máy. Không nạp trực tiếp thư mục `Mau-ESP32` khi chưa tạo các header cấu hình riêng. Không mở cổng Node-RED hoặc các dịch vụ loa ra Internet.

- PlatformIO: board `esp32doit-devkit-v1`, platform `espressif32 @ 6.12.0`, Arduino framework.
- Node-RED Dashboard: `node-red-dashboard 3.6.6` theo manifest, giữ đúng phụ thuộc đã chọn.
- Giọng Piper: `vi_VN-vais1000-medium`; engine và model không nằm trong repository. Xem [ghi công và thông tin giấy phép](SourceCode/Ghi-cong.txt).
- Các giấy phép Inter, ExcelJS, QR Code Generator được giữ nguyên trong thư mục `SourceCode/Node-RED`.

## Hướng dẫn vận hành mô hình

**Yêu cầu:** laptop Windows đã thiết lập dự án V14 Live, Node-RED, Python, Piper và cấu hình SePay riêng; ESP32 đã nạp firmware V14.7 theo sơ đồ chân trên. Laptop và loa cần cùng mạng Wi-Fi có Internet. Đây là hướng dẫn sử dụng bản chạy đã cấu hình, không phải quy trình cài đặt mới chỉ từ tài liệu README.

1. Cắm USB để cấp nguồn cho ESP32.
2. Trên laptop, mở thư mục dự án đang sử dụng, chạy `2-Khoi-dong.cmd` và đợi báo sẵn sàng.
3. Mở trình duyệt tại `http://127.0.0.1:1890/ui/`; kiểm tra kết nối loa, MQTT và SePay.
4. Để kết nối điện thoại, đưa điện thoại vào cùng Wi-Fi, chọn **Kết nối điện thoại** trên Dashboard và làm theo hướng dẫn ghép nối.
5. Thử các nút nhấn, đọc tổng trong ngày, nghe lại giao dịch và che/mở cảm biến BH1750.
6. Khi kết thúc, dừng dịch vụ bằng Ctrl+C, sau đó ngắt USB nếu cần.

Nếu Dashboard không mở, kiểm tra cửa sổ CMD và địa chỉ local; nếu doanh thu hôm nay bằng 0 sau 00:00, kiểm tra lịch sử theo ngày trước thay vì nhập lại dữ liệu.

## Kết quả

### 1. Mô hình phần cứng

Vỏ được thiết kế theo bản R1.1 (kích thước danh định 95 × 85 × 125 mm), gồm thân vỏ hở lưng, nóc, nẹp giữ 5 nút nhấn và hai kẹp loa. Mặt trước bố trí TFT và lưới loa; mặt trên bố trí nút nhấn và cảm biến BH1750. Mặt sau để hở nhằm thuận tiện kiểm tra và trình diễn dây nối.

| Bản thiết kế và bố trí linh kiện | Ảnh thực tế trong quá trình lắp màn hình |
| :---: | :---: |
| <img src="images/mo-hinh-r1.1.png" width="510" alt="Minh họa thiết kế vỏ R1.1"> | <img src="images/lap-tft-thuc-te.webp" width="270" alt="Ảnh lắp đặt TFT trên vỏ in 3D"> |

*Mô hình 3D là hình minh họa thiết kế; ảnh bên phải ghi lại bước lắp TFT, không phải ảnh chụp toàn bộ thiết bị đã hoàn thiện.*

### 2. Dashboard Node-RED V14.8.2

Dashboard được bố trí thành các khu vực chính:

| Khu vực | Nội dung hiển thị hoặc điều khiển |
| :--- | :--- |
| Tổng quan | Doanh thu hôm nay, số giao dịch, trạng thái Loa/MQTT/SePay, âm lượng, độ sáng, bảy hoạt động mới nhất. |
| Ánh sáng | Đồng hồ độ rọi (lux), biểu đồ thay đổi ánh sáng và độ sáng màn hình. |
| Thống kê | Tổng tiền, số giao dịch, giao dịch lớn nhất, nhỏ nhất, khung giờ nhiều giao dịch nhất và bộ lọc thời gian. |
| Giao dịch | Lịch sử, tìm theo mã giao dịch hoặc số tiền, chốt ngày và xuất Excel. |

*Ảnh giao diện Dashboard đang chạy và video demo hoàn chỉnh được bổ sung sau khi kiểm tra, che dữ liệu giao dịch và mã ghép nối cá nhân.*

### 3. Kết quả kiểm thử


| Hạng mục | Kết quả đã ghi nhận |
| :--- | :--- |
| Giao dịch thực (V14 Live, 22/12/2026) | Kiểm thử chuyển khoản 2.000 đ: loa đọc đúng số tiền, Dashboard cập nhật giao dịch. |
| Nghe lại, đọc tổng, cảm biến và khởi động lại (V14 Live) | Đã kiểm tra nghe lại, tổng tiền trong ngày, phản ứng cảm biến và giữ lịch sử khi khởi động lại. |
| Firmware ESP32 V14.7 (24/12/2026) | Đã nạp vào ESP32 và xác nhận cả năm nút đúng chức năng sau khi thay đổi nút số 5. |
| Dashboard V14.8.2 | Đã cập nhật trên laptop; kiểm tra xuất Excel với dữ liệu mẫu, tổng tiền và số giao dịch đúng. |
| Mô hình phần cứng | Đã lắp ráp màn hình, loa, cảm biến, nút nhấn và ESP32 trong vỏ in 3D. |
| Điện thoại | Đã kiểm thử ghép nối và điều khiển trực tiếp trong các phiên bản trước; bản hiện tại giữ phương án kết nối cùng Wi-Fi. |
| Kiểm tra dữ liệu lịch sử ở V13 | Nhập lại cùng một CSV, bỏ qua 27 bản ghi trùng và không làm thay đổi tổng tiền thử nghiệm 3.170.000 đ. Đây là kiểm thử nhập CSV lịch sử, không phải 27 giao dịch thực hoặc kiểm thử API V14.8.2. |

Các kết quả trên ghi nhận những lần thử cụ thể; chưa dùng để kết luận độ ổn định dài hạn hoặc khả năng khôi phục sau sự cố mất Wi-Fi trong khi ESP32 vẫn được cấp nguồn. Nên dùng dữ liệu thử hoặc video đã che thông tin riêng khi trình diễn công khai.

## Kết luận và hướng phát triển

Mô hình đã kết hợp ESP32, cảm biến ánh sáng, màn hình, loa và các dịch vụ trên laptop để thông báo chuyển khoản bằng tiếng Việt, lưu trữ lịch sử và giám sát qua Node-RED Dashboard. Hệ thống cho thấy khả năng ứng dụng các giao thức IoT vào một nhu cầu thanh toán thực tế.

**Hạn chế hiện tại:** cần laptop hoạt động để lấy dữ liệu, chạy Dashboard và tổng hợp giọng nói; cần Internet cho SePay và MQTT. Truy cập và điều khiển từ điện thoại giới hạn trong mạng Wi-Fi nội bộ. Đây là nguyên mẫu phục vụ học phần, chưa phải thiết bị thanh toán thương mại.

**Hướng phát triển:** chuyển các dịch vụ sang một máy chủ hoặc thiết bị độc lập, sử dụng MQTT Broker riêng có xác thực, thiết kế mạch tích hợp và đánh giá khả năng hoạt động ổn định trong thời gian dài.

## Video demo

Video minh họa dự kiến gồm: kiểm tra loa và TFT, thực hiện các nút nhấn, quan sát BH1750 trên Dashboard, điều khiển từ điện thoại cùng Wi-Fi và quan sát dây nối qua mặt sau. Chỉ thêm liên kết video thật sau khi quay và kiểm tra không lộ thông tin thanh toán hoặc mã ghép nối.


## Tài liệu tham khảo

1. **Giới thiệu loa thông báo chuyển khoản TingBox Pro:** Tham khảo chức năng, cách bố trí màn hình, loa và các nút điều khiển.  
   https://quang.vn/review-tingbox-pro-loa-chuyen-khoan-tot-nhat-2025

2. **Hướng dẫn sử dụng module khuếch đại âm thanh MAX98357A:** Tham khảo nguyên lý hoạt động, kết nối I2S và đấu nối loa.  
   https://robojax.com/tutorial_view.php?id=938&lang=vi

3. **Hướng dẫn sử dụng cảm biến ánh sáng BH1750:** Đọc dữ liệu cảm biến ánh sáng BH1750 và sơ đồ đầu nối.                           
   https://dongthoigian.net/esp32-do-anh-sang-bh1750-oled/
   

   









