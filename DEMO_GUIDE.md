# HƯỚNG DẪN TRÌNH DIỄN TRÊN LỚP TRONG 2 PHÚT (`DEMO_GUIDE.md`)

**Sản phẩm:** VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật (HUST ED3280 – Nhóm 07)  
**Phiên bản:** `v3.0.0`  
**Khẩu hiệu:** *Detect Early. Rest on Time. Stay Safe.*  
**Yêu cầu kỹ thuật:** Không cần Internet sau khi đã khởi động, **không cần webcam** (chạy trọn vẹn bằng **DEMO MODE**).

---

## 0. Chuẩn bị trước khi lên trình chiếu (30 giây)

1. Mở bản chạy cục bộ (nhấp đúp **`start-vigil.bat`** → `http://127.0.0.1:5173/`) hoặc bản trực tuyến `https://elegant-caramel-bf08e8.netlify.app/`.
2. Chọn **Dark Mode** nếu phòng học tắt đèn chiếu slide, hoặc bấm biểu tượng Mặt trời trên góc phải để chuyển **Light Mode** nếu phòng học sáng.
3. **Kích hoạt bộ âm thanh mô phỏng công nghiệp (Web Audio WAV):** Để tuân thủ chính sách autoplay trình duyệt, hệ thống khởi đầu ở trạng thái **`Chưa bật âm`** (không tự phát khi mới tải trang). Trước khi chạy DEMO, bấm nút **`Bật âm cảnh báo`** trên thanh đầu trang (hoặc vào **`Cài đặt`** bấm thử từng mức `YELLOW` / `RED` / `GRAY` / `ACK`, mức master gain mặc định `0,35` / `35%`). Nút **`Đã nhận cảnh báo (ACK)`** tách biệt hoàn toàn với **`Tắt tiếng` (Global Mute)** — cả hai đều **không xóa trạng thái `RED` hay đóng yêu cầu bàn giao**. Nếu phòng học cần êm nhẹ hơn, có thể chuyển sang profile **`Êm dịu cho lớp học`** trong `Cài đặt`.
4. Có thể bấm nút **`<`** ở góc trên Sidebar để thu gọn thanh điều hướng, mở rộng tối đa vùng hiển thị trên máy chiếu.
5. Đảm bảo thanh **DEMO MODE** đang mở (nếu ẩn, nhấn nút **Bảng DEMO** trên thanh trên cùng).

---

## 1. Kịch bản thuyết trình 120 giây (khớp Trình diễn tự động ~104 giây)

> **Mẹo trình chiếu:** Nhấn nút đỏ **`Trình diễn tự động (~104s)`** trên thanh DEMO MODE — ứng dụng sẽ tự chuyển kịch bản, chuyển trang và hiển thị lời dẫn tâm lý học ngay trên màn hình. Dùng **Tạm dừng / Bước trước / Bước tiếp / Reset DEMO** bất cứ lúc nào giảng viên đặt câu hỏi. Lưu ý: **`Reset DEMO` không bao giờ làm mất dữ liệu học thuật thật của Nhóm 07** (ý tưởng, ma trận, Think Aloud, phản biện).

| Mốc thời gian | Bước trên VIGIL | Nội dung thuyết trình ngắn gọn | Điểm nhấn Tâm lý học ứng dụng |
| --- | --- | --- | --- |
| **0:00 – 0:15** | **Bước 1:** Giới thiệu Dashboard (`Tổng quan`) | Giới thiệu VIGIL – bản mẫu trạm trực cho nhân viên phòng điều khiển ca đêm. Nhấn mạnh nhãn **DEMO** tách bạch hoàn toàn khỏi **Camera thật (LIVE)**, 2 đồng hồ riêng (**Hoạt động liên tục** vs **Từ nghỉ phục hồi gần nhất**), camera mặc định **TẮT** bảo vệ quyền riêng tư. | Kênh cảm giác & chú ý: thiết kế gọn, không gây nhiễu nhiệm vụ giám sát chính. |
| **0:15 – 0:30** | **Bước 2:** Trạng thái `GREEN – Theo dõi` | Ở trạng thái theo dõi, VIGIL tổng hợp đa chỉ báo (`EAR`, `MAR`, `PERCLOS`, tư thế đầu). Hệ thống **không bao giờ khẳng định "an toàn 100%"** để người trực không chủ quan; đồng thời nếu người trực bấm **`Tự báo rất buồn ngủ`**, trạng thái hỗ trợ vẫn nổi bật ngay cả khi CV đang `GREEN`. | Tin cậy phù hợp vào tự động hóa (*Calibrated Trust*) [6]. |
| **0:30 – 0:45** | **Bước 3:** `Cảnh báo nhầm (được lọc)` | Khi chỉ có 1 cú ngáp đơn lẻ thoáng qua, VIGIL **không báo động giả** mà lọc bỏ giữ `GREEN`. Điều này giải quyết mâu thuẫn kỹ thuật TRIZ giữa độ nhạy và báo nhầm. | Phòng tránh *Mệt mỏi cảnh báo (Alarm Fatigue)* [5]. |
| **0:45 – 1:00** | **Bước 4:** Cảnh báo `YELLOW – Nguy cơ tăng` | Khi nhiều dấu hiệu mệt mỏi hội tụ kéo dài (`EAR` giảm + `PERCLOS` tăng + ngáp), hệ thống chuyển sang `YELLOW`: tín hiệu âm dịu nhẹ không gây giật mình, kèm **màu + biểu tượng + giải thích lý do**, phân biệt nút **`Đã thấy cảnh báo`** với **`Hết nguy cơ`** và **`Yêu cầu hỗ trợ`**. | Quy luật *Yerkes–Dodson* [1] & TRIZ tách theo điều kiện. |
| **1:00 – 1:15** | **Bước 5:** Cảnh báo `RED – Nguy cơ cao` | Khi nhắm mắt kéo dài + đầu cúi + `PERCLOS` cao, VIGIL lên thẳng `RED` (không nhấp nháy, không bị cooldown hay nút Mute che giấu). Thay vì rung mạnh ép thức, VIGIL đề nghị **Yêu cầu bàn giao**. | Đảo ngược SCAMPER từ vòng rung chống ngủ gật → *phòng ngừa & nghỉ đúng lúc*. |
| **1:15 – 1:35** | **Bước 6–7:** `Bàn giao ca trực` (máy trạng thái chung) | Nhân viên gửi yêu cầu hỗ trợ → Chờ tiếp nhận → Đồng nghiệp/Điều hành xác nhận và hoàn tất đủ **4/4 checklist** (tự điền nhanh chỉ tồn tại trong phiên DEMO; ở ca thật phải xác nhận thủ công). Có nhánh **Báo điều hành** và **Hủy có lý do**. | *Nhận thức tình huống* [4] → hành động phối hợp nhóm an toàn (lấp lỗ hổng an toàn không bỏ trống trạm). |
| **1:35 – 1:50** | **Bước 8:** `Màn hình nghỉ ngơi tối giản` | Mọi đường mở nghỉ toàn màn hình ở trạm trực đều bị **cổng bàn giao** kiểm tra trước. Kết thúc nghỉ, thang tự đánh giá tỉnh táo khởi tạo **chưa chọn (`null`, không mặc định 4/5)**; nếu chọn `1–2/5` hoặc chưa chọn, hệ thống **chặn quay lại ca** và hướng dẫn nghỉ thêm / báo điều hành. | Khắc phục *Suy giảm cảnh giác (Vigilance Decrement)* [2] & tự đánh giá trung thực. |
| **1:50 – 2:00** | **Chốt thông điệp** (bật nhanh `Camera bị che` → `GRAY`) | Nhấn **`Camera bị che`** để chứng minh trạng thái `GRAY – KHÔNG ĐỦ DỮ LIỆU` (dữ liệu hiện `"Chưa đo"`, biểu đồ ngắt đoạn trung thực, không báo an toàn giả), rồi chốt câu thông điệp chính của Nhóm 07. | *"VIGIL không giúp con người làm việc lâu hơn bất chấp mệt mỏi, mà giúp họ nhận biết giới hạn của bản thân và hành động an toàn đúng lúc."* |

---

## 2. Xử lý nhanh câu hỏi phản biện từ giảng viên

- **Hỏi: "Cơ sở tâm lý học và tài liệu tham khảo đâu?"** → Mở trang **`Cơ sở tâm lý học`**, chỉ hệ thống trích dẫn **`[1]–[7]`**, thanh trượt minh họa **Yerkes–Dodson** (được gắn nhãn rõ là đường cong khái niệm minh họa, không phải kết quả đo thực nghiệm của VIGIL) và mô phỏng **Alarm Fatigue**.
- **Hỏi: "Sản phẩm khác gì vòng rung chống ngủ gật và bám 3 phản hồi trong đề thế nào?"** → Mở **`SCAMPER & TRIZ`**: phần nghiên cứu người dùng có **Persona giả định** (tách rõ khỏi **Khảo sát thật**), **Trường hợp biên**, **Phát biểu lại vấn đề**, bảng **SCAMPER bám sát 3 phản hồi của đề** (không bịa cảm biến gia tốc hay lưu video máy chủ) và chuỗi truy vết 6 bước từ *kỹ thuật tạo hình → ý tưởng → SCAMPER/TRIZ → quyết định → thay đổi sản phẩm → kết quả thử thật*.
- **Hỏi: "Nếu webcam lỗi, từ chối quyền hoặc bị che thì sao?"** → Bấm **`Camera bị che`** hoặc thử bật **`Camera thật`** khi không có webcam: hệ thống lập tức dừng sinh số DEMO, vô hiệu mẫu cũ về `null`/`"Chưa đo"`, chuyển **`GRAY`**, không hiển thị khuôn mặt giả và tách hoàn toàn **Baseline DEMO** khỏi **Baseline LIVE**.
- **Hỏi: "Số liệu ý tưởng, chấm điểm và Think Aloud có phải dữ liệu bịa sẵn không?"** → Mở **`SCAMPER & TRIZ`**, **`Thử nghiệm sản phẩm`** và **`Báo cáo`**:
  - Phương án mới trong Ma trận đánh giá khởi tạo điểm `null` (`Chưa chấm đủ 0/4`), chỉ tính tổng `/12` sau khi chủ động chấm đủ 4 tiêu chí.
  - Thời gian phản hồi Think Aloud bỏ trống giữ `null` (UI ghi `"Chưa đo"`, CSV để trống, không chuyển thành `0`).
  - Mọi bản ghi gắn cờ `QA_AUDIT` / `QA` / `DEMO` đều bị loại khỏi tổng minh chứng học phần.
  - Trang **`Báo cáo`** tách riêng **Cổng 4 yêu cầu bắt buộc** (không bù bằng điểm giao diện, không tự nhận `"đáp ứng an toàn"`) với **Ánh xạ 6 tiêu chí Mục 7** theo đúng trọng số `1,5 · 2,5 · 2,0 · 1,0 · 1,5 · 1,5`.
- **Hỏi: "Vấn đề quyền riêng tư và dữ liệu camera xử lý ra sao?"** → Mở **`Cài đặt & Quyền riêng tư`**: bảng **Minh bạch quyền riêng tư & Lưu trữ cục bộ** công bố rõ loại dữ liệu, mục đích, ai xem, lưu ở đâu, thời gian lưu, cách xuất/xóa JSON kiểm schema (tuyệt đối không kèm ảnh mặt/video webcam), cảnh báo máy tính dùng chung và cam kết MediaPipe chạy 100% cục bộ (`/mediapipe/`, 0 yêu cầu tới `storage.googleapis.com`).
