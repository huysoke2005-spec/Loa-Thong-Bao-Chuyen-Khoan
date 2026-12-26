# LOA THÔNG BÁO CHUYỂN KHOẢN SỬ DỤNG ESP32

> **Đề tài cuối kỳ môn học:** Phát triển ứng dụng IoT  
> **Giảng viên hướng dẫn:** TS. Nguyễn Anh Tuấn  
> **Sinh viên thực hiện:** Lã Quốc Huy - 23001609  
> **Trường:** Đại học Khoa học Tự nhiên, Đại học Quốc gia Hà Nội  

## Đặt vấn đề

### 1. Nhu cầu thực tế

Ngày nay, thanh toán bằng mã QR đã trở thành phương thức phổ biến tại các cửa hàng, quán ăn và các điểm bán lẻ nhờ sự tiện lợi và nhanh chóng. Tuy nhiên, việc xác nhận giao dịch vẫn gặp một số khó khăn như người bán phải thường xuyên kiểm tra điện thoại, dễ bỏ sót thông báo khi đông khách và mất thời gian đối chiếu số tiền nhận được. Việc khách hàng cung cấp ảnh chụp giao dịch cũng chưa đủ để xác nhận tiền đã thực sự vào tài khoản của người bán.

Những vấn đề trên đặt ra nhu cầu xây dựng một thiết bị thông báo chuyển khoản tự động với các chức năng chính:

- **Thông báo tiền vào bằng giọng nói:** Tự động phát thông báo số tiền đã nhận bằng tiếng Việt khi hệ thống ghi nhận giao dịch chuyển khoản thành công.
- **Hiển thị thông tin thanh toán:** Hiển thị mã QR, thông tin tài khoản, các giao dịch gần nhất, ngày giờ và trạng thái thiết bị trên màn hình TFT.
- **Giám sát và điều khiển:** Sử dụng Node-RED Dashboard để theo dõi lịch sử giao dịch, thống kê doanh thu và điều khiển thiết bị từ máy tính hoặc điện thoại trong cùng mạng Wi-Fi.
- **Thích ứng với điều kiện sử dụng:** Tự động điều chỉnh độ sáng màn hình theo ánh sáng môi trường và hỗ trợ điều khiển trực tiếp thông qua các nút nhấn.

### 2. Nguồn cảm hứng cho dự án

Ý tưởng xuất phát từ nhu cầu thực tế của người bán khi phải vừa phục vụ khách hàng, vừa theo dõi các giao dịch thanh toán. Đặc biệt, vào những thời điểm đông khách, việc liên tục sử dụng điện thoại để kiểm tra giao dịch có thể gây bất tiện và làm gián đoạn quá trình phục vụ.

Từ đó, em hướng tới xây dựng một thiết bị thông báo chuyển khoản bằng giọng nói kết hợp hiển thị trực quan và quản lý giao dịch tập trung, giúp người bán tiếp nhận thông tin nhanh chóng và đối chiếu thanh toán thuận tiện hơn.

## Nội dung chính

### 1. Phần cứng

| Linh kiện | Số lượng | Chức năng |
| :--- | :---: | :--- |
| ESP32 Devkit V1 | 1 | Xử lý trung tâm, kết nối Wi-Fi và điều khiển ngoại vi. |
| TFT ILI9341 2.4 inch | 1 | Hiển thị mã QR, thông tin ngân hàng, các giao dịch gần nhất, ngày giờ, âm lượng và độ sáng. |
| MAX98357A | 1 | Nhận tín hiệu âm thanh số I²S và khuếch đại để phát qua loa. |
| Loa 4 Ω – 3 W | 1 | Phát thông báo chuyển khoản và các lời đọc bằng tiếng Việt. |
| BH1750 | 1 | Đo độ rọi môi trường, hỗ trợ điều chỉnh đèn nền tự động. |
| Nút nhấn 4 chân | 5 | Điều khiển trực tiếp các chức năng của thiết bị. |
| Điện trở 1 kΩ | 1 | Mắc nối tiếp giữa GPIO5 và chân LED của module TFT trong mô hình. |
| Breadboard và dây Dupont | 1 bộ | Kết nối linh kiện, thuận tiện tháo lắp và kiểm tra. | 

#### Hình ảnh linh kiện

| **1. ESP32 Devkit V1**| **2. TFT ILI9341 2.4 inch** | **3. BH1750 GY-302** | **4. Module MAX98357A** |
| :---: | :---: | :---: | :---: |
| <img src="https://github.com/user-attachments/assets/17ba51f1-1d18-4823-a3a3-2cb74f1aa5f9" width="220" alt="ESP32"> | <img src="https://github.com/user-attachments/assets/5249714f-3d61-497d-b4d7-77f7870ee992" width="220" alt="TFT"> | <img src="https://github.com/user-attachments/assets/3459dceb-3d8b-4f52-9411-4d49602839ef" width="220" alt="BH1750"> | <img src="https://github.com/user-attachments/assets/dd238bcb-eb12-488d-a36b-2bf195c1104b" width="220" alt="MAX"> |
| **5. Loa 4Ω 3W** | **6. Nút nhấn 4 chân** | **7. Điện trở 1 kΩ** | **8. Dây Dupont** |
| <img src="https://github.com/user-attachments/assets/084d9cc6-7cc1-44ea-a327-5b5a5fc529cc" width="220" alt="LOA"> | <img src="https://github.com/user-attachments/assets/7d6f8bfd-e6b3-4ed7-a559-c39d2e9015da" width="220" alt="NutNhan"> | <img src="https://github.com/user-attachments/assets/67d563f2-e46e-4b03-8e0d-2a29a36c8832" width="220" alt="DienTro"> | <img src="https://github.com/user-attachments/assets/2702fddb-9880-4850-9529-fb5055799507" width="220" alt="Dupont"> | 

#### Chức năng các nút nhấn

| Nút | Chân ESP32 kết nối | Thao tác | Chức năng |
| :---: | :---: | :---: | :--- |
| 1 | D13 | Nhấn 1 lần | Nghe lại giao dịch gần nhất. |
| 2 | RX2 | Nhấn 1 lần | Tăng âm lượng. |
| 3 | TX2 | Nhấn 1 lần | Giảm âm lượng. |
| 4 | D4 | Nhấn 1 lần | Đổi độ sáng: Tự động → Thấp → Vừa → Cao. |
| 5 | D15 | Nhấn 1 lần | Đọc tổng số tiền nhận được trong ngày. |


### 2. Phần mềm

| Thành phần | Chức năng |
| :--- | :--- |
| VSCode + PlatformIO | Phát triển, biên dịch và nạp firmware ESP32 bằng C/C++, Arduino framework. |
| SePay Live API | Cung cấp dữ liệu giao dịch của tài khoản ngân hàng đã kết nối. |
| Python | Lấy giao dịch qua HTTPS, xử lý thông tin tiền vào và ghi dữ liệu vào SQLite. |
| SQLite | Lưu lịch sử giao dịch, hỗ trợ tra cứu, thống kê và lưu các lần chốt ngày. |
| Node-RED | Kết nối dữ liệu với ESP32, xử lý lệnh điều khiển và trạng thái qua mạng nội bộ; nhận dữ liệu cảm biến qua MQTT. |
| Dashboard Node-RED | Hiển thị doanh thu hôm nay, lịch sử giao dịch, thống kê, biểu đồ độ rọi và trạng thái thiết bị. Hỗ trợ tìm kiếm, lọc dữ liệu, xuất Excel và điều khiển loa. |
| MQTT Broker online | EMQX (broker.emqx.io) qua MQTT/TLS cổng 8883; trung chuyển dữ liệu độ rọi từ ESP32 đến Node-RED. |
| Piper TTS | Tổng hợp giọng đọc tiếng Việt trên laptop và truyền dữ liệu PCM đến ESP32 qua TCP nội bộ. |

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

<img src="images/so-do-khoi.png" alt="Sơ đồ khối hệ thống loa chuyển khoản ESP32" width="90%">

### 2. Lưu đồ thuật toán tổng quát

```mermaid
flowchart TD
    A(["Bắt đầu"]) --> B["Khởi tạo ESP32, TFT, MAX98357A, BH1750 và 5 nút"]  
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

## Giao thức MQTT và luồng Node-RED 

<img alt="Flow" src="https://github.com/user-attachments/assets/fda18588-9d74-492c-926d-9dd57bffcb21" width="90%">

## Sơ đồ chân và đấu nối
 
<img src="https://github.com/user-attachments/assets/89ba8858-3f16-4917-bc6c-4d3e3d033d0d" alt="SoDo"  width="90%">

### Bảng kết nối các linh kiện

| Thiết bị | Chân linh kiện | Chân kết nối |
| :--- | :--- | :--- |
| **TFT ILI9341 2.4 inch** | VCC | 3V3 |
| | GND | GND |
| | CS | D27 |
| | RESET | D26 |
| | DC | D25 |
| | SDI (MOSI) | D23 |
| | SCK | D18 |
| | LED | D5 qua điện trở 1 kΩ |
| | SDO (MISO) | D19 |
| **BH1750 (GY-302)** | VCC | 3V3 |
| | GND | GND |
| | SCL | D22 |
| | SDA | D21 |
| | ADDR | GND |
| **MAX98357A** | VIN | VIN (5V) |
| | GND | GND |
| | DIN | D14 |
| | BCLK | D32 |
| | LRC | D33 |
| **Loa 4 Ω – 3 W** | Cực dương (+) | SPK+ của MAX98357A |
| | Cực âm (-) | SPK- của MAX98357A |
| **Nút 1 – Nghe lại** | Chân trên | D13 |
| | Chân đối bên dưới | GND |
| **Nút 2 – Tăng âm lượng** | Chân trên | RX2 (GPIO16) |
| | Chân đối bên dưới | GND |
| **Nút 3 – Giảm âm lượng** | Chân trên | TX2 (GPIO17) |
| | Chân đối bên dưới | GND |
| **Nút 4 – Độ sáng** | Chân trên | D4 |
| | Chân đối bên dưới | GND |
| **Nút 5 – Đọc tổng ngày** | Chân trên | D15 |
| | Chân đối bên dưới | GND |

## Kết quả

### 1. Mô hình phần cứng

<img src="https://github.com/user-attachments/assets/6541bdd6-b1da-4889-917d-69ca8733e35d" alt="MoHinh1" width="50%">

### 2. Dashboard Node-RED

Dashboard được bố trí thành các khu vực chính:

| Khu vực | Nội dung hiển thị hoặc điều khiển | 
| :--- | :--- |
| Tổng quan | Giao dịch gần nhất, doanh thu hôm nay, số giao dịch, trạng thái thiết bị, âm lượng, độ sáng và hoạt động gần đây. |
| Ánh sáng | Đồng hồ độ rọi, biểu đồ thay đổi ánh sáng với các khoảng thời gian.|  
| Thống kê | Tổng số tiền, số giao dịch, giao dịch lớn nhất, nhỏ nhất, khung giờ nhiều giao dịch nhất và bộ lọc thời gian. |
| Giao dịch | Lịch sử giao dịch, tìm kiếm mã giao dịch hoặc số tiền và xuất Excel. |

<img alt="DB1" src="https://github.com/user-attachments/assets/50799803-6fc5-484f-8315-2081f425ba27" width="90%">

<img alt="DB2" src="https://github.com/user-attachments/assets/73d72e93-b865-4b2b-ba23-e54a2a79496e" width="90%">

#### Các chức năng của Dashboard

**1. Tổng quan**
- Hiển thị số tiền và thời gian của giao dịch gần nhất.
- Cho phép nghe lại thông báo chuyển khoản.
- Hiển thị tổng số tiền nhận được trong ngày, số lượng giao dịch và so sánh với ngày hôm trước.
- Hỗ trợ đọc tổng doanh thu bằng giọng nói và lưu bản chốt ngày.

<img width="750" alt="8" src="https://github.com/user-attachments/assets/7db93bc0-8a8f-4c57-8fcb-91ed5eb69c10" />


| Giao dịch hôm nay | Chốt ngày |
| :---: | :---: |
| <img alt="1" src="https://github.com/user-attachments/assets/21c1ee8f-956a-4c74-b2dc-2d52107bae20" width="350"> | <img alt="2" src="https://github.com/user-attachments/assets/599695aa-206e-4144-b4c1-6e3ee27c93ad"  width="350"> |

**2. Điều khiển thiết bị**
- Theo dõi trạng thái hoạt động của loa.
- Điều chỉnh âm lượng từ 0% đến 100%.
- Điều chỉnh độ sáng màn hình TFT theo 4 chế độ: Tự động, Thấp, Vừa và Cao.

<img width="500" alt="3" src="https://github.com/user-attachments/assets/80be6273-7d00-44ae-b4eb-b7e03d6e2c46" />

**3. Giám sát cảm biến ánh sáng**
- Hiển thị độ rọi môi trường (lux) đo được từ cảm biến BH1750 qua MQTT Broker EMQX.
- Biểu diễn sự thay đổi độ rọi theo thời gian bằng đồng hồ đo và biểu đồ đường.
- Cho phép lựa chọn khoảng thời gian theo dõi: 1 phút, 5 phút, 15 phút, 30 phút và 1 giờ.

<img width="900" alt="4" src="https://github.com/user-attachments/assets/5605cb20-13f6-45ca-ae6d-c1e63f9d42f1" />


**4. Thống kê giao dịch**
- Thống kê tổng số tiền và số lượng giao dịch theo ngày, tuần, tháng hoặc toàn bộ thời gian đã lưu.
- Xác định giao dịch có giá trị lớn nhất, nhỏ nhất và khung giờ có nhiều giao dịch nhất.
- Hiển thị biểu đồ thống kê số tiền theo thời gian.

<img width="800" alt="5" src="https://github.com/user-attachments/assets/755eb9ee-c1c4-4f15-9761-a65921b46565" />


**5. Quản lý lịch sử giao dịch**
- Hiển thị danh sách các giao dịch đã được ghi nhận từ SePay.
- Tìm kiếm theo mã giao dịch, số tiền và lọc theo khoảng giá trị.
- Cho phép nghe lại từng giao dịch và xuất dữ liệu đã lọc ra tệp Excel.

<img width="800" alt="6" src="https://github.com/user-attachments/assets/f73358bb-c223-443f-8fbd-e33ab9cdde99" />


**6. Giám sát kết nối**
- Theo dõi trạng thái kết nối của loa ESP32, MQTT và SePay.
- Hiển thị các hoạt động gần đây của hệ thống.
- Hỗ trợ kết nối điện thoại bằng mã QR và mã ghép nối để giám sát, điều khiển loa trong cùng mạng Wi-Fi.

<img width="600" alt="7" src="https://github.com/user-attachments/assets/02b37cb4-c30b-49fe-b603-fb67dd3c697f" />

## Cấu trúc mã nguồn

Dự án được tổ chức theo từng module chức năng riêng biệt, tách toàn bộ khóa và dữ liệu cá nhân vào thư mục `Rieng/` (đã loại trừ trong `.gitignore`):

```text
Loa-Thong-Bao-Chuyen-Khoan/
├── Model3D/                         # File STL vỏ in 3D bản R1.1 (thân hở lưng, nóc, nẹp nút, kẹp loa) và phiếu in
├── images/                          # Sơ đồ khối, sơ đồ chân và hình ảnh minh họa
└── SourceCode/
    ├── Mau-ESP32/                   # Firmware ESP32 (PlatformIO / Arduino)
    │   ├── include/                 # broker_config.example.h (EMQX TLS + chứng chỉ gốc), money_vi.h, sample.h
    │   └── src/                     # Chia module: main.cpp, display.h, network.h, lux_mqtt.h, dashboard.h, voice_vi.h, memory_v10.h
    ├── Node-RED/                    # flows.json (MQTT EMQX 8883 + UDP 19168), xử lý API/SQLite và giao diện Dashboard (giao-dien/)
    ├── giong/                       # Dịch vụ tổng hợp giọng nói tiếng Việt Piper TTS (maychu.py, am.py, chuanbi.py)
    ├── chay.py, sepay_live.py       # Truy vấn SePay Live API (HTTPS), lọc giao dịch tiền vào, chống trùng và lưu SQLite
    └── 0-Kiem-tra.cmd .. 3-Quen-token.cmd   # Các tập lệnh kiểm tra ngoại tuyến, thiết lập, khởi chạy và xóa token
```

## Hướng dẫn cài đặt và sử dụng

1. **Chuẩn bị môi trường:** Máy tính Windows 10/11 đã cài Python 3, Node.js (từ bản 22 trở lên, hỗ trợ `node:sqlite`), Node-RED (`node-red-dashboard`), bộ giọng Piper tiếng Việt, VS Code kèm PlatformIO và tài khoản **SePay Live** đã liên kết tài khoản ngân hàng.
2. **Cấu hình Wi-Fi và MQTT:** Tạo tệp cấu hình Wi-Fi (`wifi_config.h`) và sao chép `SourceCode/Mau-ESP32/include/broker_config.example.h` thành `broker_config.h` (sử dụng `mqtts://broker.emqx.io:8883` cùng bộ chứng chỉ gốc tích hợp sẵn).
3. **Thiết lập lần đầu:** Chạy `SourceCode/1-Chuan-bi.cmd`, dán API Token SePay Live vào hộp thoại bảo mật và xác nhận số tài khoản nhận tiền để sinh thư mục cấu hình riêng `Rieng/` và mã QR cho thiết bị.
4. **Nạp firmware cho ESP32:** Mở thư mục `SourceCode/Rieng/ESP32` trong VS Code, chọn **PlatformIO → Upload** *(không chọn Erase Flash)*. Sau khi nạp xong, quét thử mã QR hiển thị trên màn hình TFT bằng ứng dụng ngân hàng để kiểm tra đúng thông tin tài khoản.
5. **Khởi chạy hệ thống:** Chạy `SourceCode/2-Khoi-dong.cmd`, đợi cửa sổ dòng lệnh báo **SẴN SÀNG**, sau đó mở trình duyệt tại `http://127.0.0.1:1890/ui/` để theo dõi và điều khiển (có thể bấm **Kết nối điện thoại** để ghép thiết bị di động trong cùng mạng Wi-Fi).
 
## Kết luận và hướng phát triển

Mô hình đã kết hợp ESP32, cảm biến ánh sáng, màn hình, loa và các dịch vụ trên laptop để thông báo chuyển khoản bằng tiếng Việt, lưu trữ lịch sử và giám sát qua Node-RED Dashboard. Hệ thống cho thấy khả năng ứng dụng các giao thức IoT vào một nhu cầu thanh toán thực tế.

**Hạn chế:** cần laptop hoạt động để lấy dữ liệu, chạy Dashboard và tổng hợp giọng nói; cần Internet cho SePay và MQTT. Truy cập và điều khiển từ điện thoại giới hạn trong mạng Wi-Fi nội bộ. Đây là nguyên mẫu phục vụ học phần, chưa phải thiết bị thanh toán thương mại.

**Hướng phát triển:** chuyển các dịch vụ sang một máy chủ hoặc thiết bị độc lập, sử dụng MQTT Broker riêng có xác thực, thiết kế mạch tích hợp và đánh giá khả năng hoạt động ổn định trong thời gian dài.

## Video demo

### 1. Demo chuyển khoản và các nút nhấn trên thiết bị

https://github.com/user-attachments/assets/82d9baf3-1a65-456d-bdf9-fd0db5a1d18a

### 2. Demo giám sát và điều khiển qua Node-RED Dashboard

https://github.com/user-attachments/assets/893a843a-9130-434e-b2f4-04a064eceb32

### 3. Demo kết nối và điều khiển qua điện thoại

https://github.com/user-attachments/assets/445fe024-aa09-4503-8a33-170b41ffd692

## Tài liệu tham khảo

1. **Giới thiệu loa thông báo chuyển khoản TingBox Pro:** Tham khảo chức năng, cách bố trí màn hình, loa và các nút điều khiển.  
   https://quang.vn/review-tingbox-pro-loa-chuyen-khoan-tot-nhat-2025

2. **Hướng dẫn sử dụng module khuếch đại âm thanh MAX98357A:** Tham khảo nguyên lý hoạt động, kết nối I2S và đấu nối loa.  
   https://robojax.com/tutorial_view.php?id=938&lang=vi

3. **Hướng dẫn sử dụng cảm biến ánh sáng BH1750:** Đọc dữ liệu cảm biến ánh sáng BH1750 và sơ đồ đấu nối.                  
   https://dongthoigian.net/esp32-do-anh-sang-bh1750-oled/


   
