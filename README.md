# LOA THÔNG BÁO CHUYỂN KHOẢN SỬ DỤNG ESP32
> **Đề tài cuối kỳ môn học:** Phát triển ứng dụng IoT  
> **Giảng viên hướng dẫn:** TS. Nguyễn Anh Tuấn  
> **Sinh viên thực hiện:** Lã Quốc Huy - 23001609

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

## Sơ đồ khối

<img width="700" height="450" alt="SoDoKhoi" src="https://github.com/user-attachments/assets/2b20461f-f076-44ef-8a02-8cdf1a1f11fb" />



## Tài liệu tham khảo

1. **Giới thiệu loa thông báo chuyển khoản TingBox Pro:** Tham khảo chức năng, cách bố trí màn hình, loa và các nút điều khiển.  
   https://quang.vn/review-tingbox-pro-loa-chuyen-khoan-tot-nhat-2025

2. **Hướng dẫn sử dụng module khuếch đại âm thanh MAX98357A:** Tham khảo nguyên lý hoạt động, kết nối I2S và đấu nối loa.  
   https://robojax.com/tutorial_view.php?id=938&lang=vi

3. **Hướng dẫn sử dụng cảm biến ánh sáng BH1750:** Đọc dữ liệu cảm biến ánh sáng BH1750 và sơ đồ đầu nối.                           
   https://dongthoigian.net/esp32-do-anh-sang-bh1750-oled/
   

   









