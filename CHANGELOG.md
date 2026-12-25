# NHẬT KÝ THAY ĐỔI (`CHANGELOG.md`)

Tất cả các mốc phát triển quan trọng của **VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật (HUST ED3280 – Nhóm 07)**.

## v4.2.0 – 25/12/2026: Báo khi quay mặt đi

- Camera thật: quay mặt đi quá 5 giây thì hiện "MẤT TẬP TRUNG" (YELLOW) kèm một tiếng ngắn, nhắc lại mỗi 20 giây nếu vẫn chưa quay lại. Quay lại thì hết ngay.
- Tách khỏi buồn ngủ: không dùng còi RED và không tự thành RED.
- Quay hẳn đầu làm mất khuôn mặt thì vẫn đếm thêm tối đa 10 giây. Ghế trống hoặc hình tối không tự gây báo.
- "Đo mắt của tôi" lưu cả hướng nhìn thẳng, nên camera đặt lệch một bên vẫn dùng được.
- Cài đặt có mục chọn không báo, 5, 10 hoặc 20 giây.

## v4.1.2 – 25/12/2026: Còi chỉ kêu khi thấy dấu hiệu mất tỉnh táo

- Còi RED dừng ngay khi hết dấu hiệu. Trước đây còi lặp đến khi có người bấm nhận. RED vẫn hiện trên màn hình đến khi được đóng.
- Mất khuôn mặt giữa lúc RED thì còi kêu thêm tối đa 10 giây rồi im, phòng khi người trực gục khỏi khung hình.
- Tải lại trang, tắt camera hoặc mất tín hiệu không phát tiếng. Nhắc lại sau ACK chỉ phát khi dấu hiệu vẫn còn.
- Dấu hiệu RED quay lại sau khi đã ACK thì còi kêu lại và cần ACK lại, có ghi nhật ký.
- Bớt báo nhầm với camera thật: chưa đo tư thế riêng thì không tính gật đầu; chớp mắt ít không còn là dấu hiệu mệt; tần suất chớp mắt chỉ tính sau 30 giây; PERCLOS không tăng vọt trong 20 giây đầu; mất hình không còn bị cộng vào thời gian nhắm mắt.

## v4.1.1 – 25/12/2026: Sửa báo RED nhầm khi đang tỉnh

- Khi dùng camera thật mà chưa hiệu chỉnh, ngưỡng chung EAR 0,21 khiến người có mắt mở tự nhiên khoảng 0,19 bị tính là nhắm mắt. Nay chỉ mắt khép rõ (EAR dưới 0,15) mới được tính cho đến khi có số đo riêng. Đổi lại, trước khi đo mắt, hệ thống có thể bỏ sót lúc mắt chỉ khép hờ, nên khung camera nhắc đo ngay.
- Sau khi đo xong, thời gian nhắm mắt và PERCLOS tính theo ngưỡng cũ được xóa. Đo không thành công thì báo rõ.
- Mọi trang đều cho biết vì sao còi kêu, kèm nút dừng còi. Nút đóng RED chỉ có khi chỉ báo đã về GREEN.
- Không đổi: RED chưa xử lý không tự mất, ACK khác Đóng, DEMO vẫn dùng ngưỡng 0,21.

## v4.1.0 – 25/12/2026: Bớt chữ, dễ dùng hơn

**Giao diện**
- Giảm mạnh lượng chữ hiển thị trên cả 11 trang. Mỗi trang chỉ giữ phần cần để quyết định và bấm.
- Trang dài chia thành tab (Tâm lý học, SCAMPER & TRIZ, Báo cáo, Cài đặt). Lập luận, giới hạn và tài liệu tham khảo nằm trong mục đóng sẵn, bấm để mở.
- Quy trình bàn giao 7 bước thành thanh tiến trình; một đồng hồ nghỉ lớn thay cho ba thẻ bằng nhau.
- Nút chính đi theo bước cần làm: chưa có người nhận ca thì "Bàn giao trước khi nghỉ" nổi bật.

**Sửa lỗi**
- In báo cáo khi đang dùng nền tối không còn bị chữ trắng trên giấy trắng.
- Bỏ câu ghi sai rằng âm êm dịu là mặc định (mặc định là chuông gốc VIGIL).
- Đường dẫn `llms.txt` đúng cả khi web nằm trong thư mục con.

**Không đổi:** dữ liệu đã lưu, máy trạng thái cảnh báo, tách DEMO/LIVE và baseline, tách ACK/Mute/Resolved, cổng bàn giao 4/4, khóa mức 1–2/5, bộ âm WAV.

## v4.0.0 – 25/12/2026: Giao diện "trực đêm yên tĩnh" và công cụ ca trực

**Giao diện**
- Bảng màu trung tính cho 11 trang; màu vàng và đỏ mạnh dành cho YELLOW và RED. GREEN không còn nổi bật vì chỉ có nghĩa "chưa phát hiện", không phải "an toàn".
- Trang Tổng quan mới: trạng thái và việc cần làm, đồng hồ tới giờ nghỉ, dải ca trực.
- Thanh điều hướng dưới cho điện thoại, vùng chạm tối thiểu 44px, chữ tối thiểu 12px.

**Tính năng**
- Dải ca trực, bảng lệnh nhanh Ctrl+K, tự kiểm tra phản xạ 60 giây, soạn nháp bàn giao từ nhật ký phiên.

**Không đổi:** máy trạng thái cảnh báo, tách DEMO/LIVE và baseline, tách ACK/Mute/Resolved, cổng bàn giao 4/4, bộ âm WAV, MediaPipe cục bộ.

## [3.0.0] – 2026-11-28 (Nâng cấp toàn diện Nguồn dữ liệu, Máy trạng thái Nghỉ/Bàn giao, Dữ liệu học thuật ED3280 & Kiểm thử nghiệm thu)

### 1. Nguồn dữ liệu Camera & Tách biệt Baseline (Ưu tiên cao nhất)
- Tách hoàn toàn `liveBaseline` (`LIVE_PROTOTYPE`) và `demoBaseline` (`DEMO`) trong store và LocalStorage — baseline DEMO không bao giờ chuyển sang LIVE.
- Loại bỏ hoàn toàn fallback CDN ngoài (`storage.googleapis.com`) khỏi `mediapipeService.ts`; dừng đầy đủ `MediaStreamTrack`, xóa `video.srcObject` và `mediaPipeFaceService.dispose()` khi tắt hoặc rời khu vực giám sát.
- Thêm kiểm tra độ mới khung hình (`>5s` tự chuyển `GRAY` + `"Chưa đo"`); không suy diễn nguồn từ chế độ màn hình; phân biệt rõ độ tin cậy bám điểm mặt với độ chính xác phát hiện ngủ gật.

### 2. Nghỉ, Bàn giao & Quay lại nhiệm vụ thống nhất
- Tách hai đồng hồ độc lập trong `ClockContext`: **Thời gian hoạt động liên tục** và **Thời gian kể từ nghỉ phục hồi đã xác nhận** (`sinceConfirmedRecoverySec`). Đóng màn hình nghỉ sau vài giây ghi nhận `Gián đoạn – chưa phục hồi` và không đặt lại lịch nghỉ.
- Khóa mọi đường mở màn hình nghỉ toàn màn hình khi chưa có đồng nghiệp xác nhận tiếp nhận & đủ 4/4 hạng mục bàn giao.
- Bỏ hoàn toàn mặc định điểm sẵn sàng `4/5` (khởi đầu `null`), chặn quay lại ca khi chưa chọn hoặc `≤ 2/5`; bổ sung nhánh **Nghỉ thêm / Báo điều hành phân ca** (không ghi "hoàn tất an toàn") và nhánh **Hủy có lý do bắt buộc**.
- Lưu bền vững cờ **Tự báo rất buồn ngủ** vào LocalStorage, giữ trạng thái hành động nổi bật ngay cả khi CV đang `GREEN` hoặc camera lỗi.

### 3. Cảnh báo thống nhất, Dữ liệu học thuật & Đề ED3280
- Thống nhất âm thanh với trang Tâm lý học: mặc định preset **Êm dịu / Trình diễn lớp học**, trạng thái **Mute** rõ ràng (không xóa RED) và tùy chọn **Trạm điều khiển thực tế**; phân biệt 4 trạng thái (Đã thấy cảnh báo, Tắt tiếng, Hết nguy cơ, Đã xử lý); kiểm tra thứ tự ngưỡng `YELLOW < RED`.
- Tách mục đích phiên `ACADEMIC / QA / DEMO` và cách nhập; loại `QA_AUDIT / QA / DEMO` & bản nháp thiếu tạo hình/cơ chế khỏi số đếm minh chứng học phần.
- Ma trận đánh giá khởi đầu điểm `null` (không tự chấm `2/3` hay `8/12`), chỉ tính `/12` sau khi chấm đủ 4/4; Think Aloud giữ thời gian trống là `null` (`"Chưa đo"` trên UI, ô trống CSV — không thành `0`).
- Bổ sung sửa/chuyển cụm ý tưởng, trạng thái tự lưu & lỗi lưu rõ ràng; Xuất/Nhập hồ sơ JSON v2 kiểm tra schema, từ chối ảnh mặt/video webcam, phát hiện trùng ID, xem trước và chọn quy tắc hợp nhất; tự sao lưu v1 trước khi migration.
- Bám sát đề ED3280: thêm Tab **Bài toán & Persona** (Persona giả định vs Khảo sát thật, 5 trường hợp biên, Phát biểu lại vấn đề), chuẩn hóa SCAMPER theo vòng rung & 3 phản hồi đề bài (bỏ khẳng định cảm biến gia tốc / lưu video máy chủ), bổ sung vai trò/phiếu cá nhân/tranh luận, chuỗi liên kết sáng tạo, **Cổng 4 yêu cầu bắt buộc riêng** và ánh xạ 6 tiêu chí Mục 7 (`1,5 · 2,5 · 2,0 · 1,0 · 1,5 · 1,5`).
- Bổ sung trích dẫn học thuật [1]–[7] trên trang Tâm lý học, gỡ tuyên bố dự báo nguy cơ trước nhiều phút ở SA-3, thêm bảng công bố quyền riêng tư đầy đủ + rủi ro máy dùng chung và nhãn A11y cho toàn bộ checkbox/slider/nút chấm điểm.
- Mở rộng bộ kiểm thử tự động lên **21/21 test Vitest** qua 4 tệp.

---

## [2.0.0] – 2026-11-28 (Thiết kế lại Dashboard Trạm trực VIGIL & Chuẩn hóa Responsive / A11y / Safety Invariants)

### Bố cục & Hệ thống thiết kế (tham khảo `satnaing/shadcn-admin` – MIT License)
- **Layout chuẩn trạm giám sát (`max-w-[1680px]`):** Sidebar `240px` thu gọn còn `68px` trên desktop (`lg+`) và chuyển thành ngăn kéo di động (`Sheet dialog`, đóng bằng `Esc`, tự động lấy focus) dưới `1024px`, khắc phục hoàn toàn tràn ngang ở `390px`.
- **Header gọn + Chế độ Trình bày (`Trình bày`):** Tiêu đề `"Tổng quan trạm trực"`, 1 nhãn nguồn rõ ràng (DEMO / Camera), điều khiển `Bảng DEMO` (thu gọn mặc định), `Trình bày` (thu gọn sidebar, tăng cỡ chữ, ẩn chi tiết phụ), âm thanh, Sáng/Tối và đồng hồ phụ tách khỏi `aria-live`.
- **Thiết kế lại Tổng quan 6 vùng:**
  1. **Dải trạng thái & Hành động ưu tiên (`StatusActionBanner`):** Biểu tượng + màu + văn bản + tối đa 2–3 lý do chính + 1 nút hành động ưu tiên; nâng mức ưu tiên hỗ trợ/bàn giao ngay khi người trực `Tự báo rất buồn ngủ` kể cả lúc CV đang `GREEN`.
  2. **4 thẻ tóm tắt (`SummaryCardsGrid`):** Thay hàng 8 thẻ chật bằng 4 thẻ rõ ràng (Thời gian làm việc liên tục, Thời gian đến lịch nghỉ, Camera & chất lượng dữ liệu — phân tách rõ độ tin cậy bám điểm mặt với độ chính xác phát hiện ngủ gật, và Tổng lượt ghi nhận trong phiên kèm phần mở rộng chi tiết phụ).
  3. **Khu giám sát chính 7/5:** Khung Camera/DEMO 16:9 ổn định phân biệt đủ 6 trạng thái (`OFF`, `REQUESTING`, `INITIALIZING`, `ACTIVE`, `DENIED`, `ERROR`) + Bảng hướng dẫn súc tích có tiến độ bàn giao và ngăn thông số kỹ thuật có thể thu gọn.
  4. **3 biểu đồ nhỏ đồng bộ trục thời gian (`TelemetryChartsPanel`):** Tách riêng `EAR`, `MAR`, `PERCLOS (%)` với `syncId`, giữ đơn vị riêng, thể hiện rõ khoảng mất dữ liệu (`connectNulls={false}` + vùng đánh dấu mất dữ liệu, tuyệt đối không nối đường giả), tooltip hiển thị nguồn từng mẫu.
  5. **Bảng nhật ký sự kiện 6 cột (`EventLogTable`):** `Thời gian | Mức độ | Sự kiện | Mô tả | Nguồn | Thao tác liên quan`, khởi tạo trung thực rỗng khi chưa có sự kiện, hỗ trợ lọc mức độ, lọc nguồn, tìm kiếm và cuộn ngang nội bộ trên di động.

### Hiệu suất, Dữ liệu & Bất biến nghiệp vụ
- **Tách `ClockContext` (1s) & Ref-driven Landmarks:** Loại bỏ re-render toàn dashboard mỗi giây và mỗi khung hình webcam; `TelemetryChartsPanel` và `EventLogTable` được bọc `React.memo`.
- **Chuyển DEMO → Camera lỗi/từ chối:** Lập tức về `GRAY`, chỉ số hiển thị `"Chưa đo"`, ẩn hoàn toàn khuôn mặt DEMO giả và giữ nguyên nguồn gốc `DEMO` cho các mẫu cũ.
- **Bất biến âm báo, nghỉ ngơi & bàn giao:** Tắt âm không xóa `RED` hoặc đóng bàn giao; mở rồi đóng màn hình nghỉ không tự đánh dấu phục hồi hay reset đồng hồ trực; mức tỉnh táo `1/5`–`2/5` bị chặn quay lại ca; `Reset DEMO` không xóa dữ liệu học thuật nhóm.
- **Khả năng truy cập (`A11y`):** Bọc `<MotionConfig reducedMotion="user">`, bổ sung `@media (prefers-reduced-motion: reduce)`, vòng focus rõ ràng, quản lý focus/Escape cho các modal và mở rộng bộ kiểm thử lên **16/16 test Vitest đạt**.

---

## [1.1.0] – 2026-11-28 (Nâng cấp chất lượng trình diễn `1920×1080` & Tối ưu hiệu suất)

### Hiệu suất & Kiến trúc
- **Tối ưu tải trang & tách mã nguồn:** Áp dụng `React.lazy` cho 10 trang phụ, `manualChunks` trong `vite.config.ts` và tải động (`dynamic import`) `@mediapipe/tasks-vision` chỉ khi người dùng bật camera cục bộ — giảm entry JS chính từ `1,250 kB` xuống `113 kB` (`32 kB` gzip) và đạt 0 cảnh báo chunk-size.
- Loại bỏ truy vấn `HEAD` dư thừa trước khi nạp `face_landmarker.task` cục bộ (đạt 0 failed network requests).

### Sửa lỗi thực tế phát hiện qua kiểm thử trình duyệt
- **Reset sạch trạng thái khi tắt Camera:** Tắt webcam cục bộ lập tức xóa sạch `EAR`, `MAR`, `PERCLOS`, `Pitch`, `Độ tin cậy` về `--` và chuyển trạng thái `GRAY – KHÔNG ĐỦ DỮ LIỆU`.
- **Phân tách trung thực nguồn dữ liệu:** Phiếu bàn giao và lượt nghỉ do người dùng chủ động tạo được gắn nhãn chính xác `NGƯỜI DÙNG NHẬP` (`NHẬP THỰC`) thay vì `DEMO`.
- **Việt hóa hoàn toàn nhật ký nghỉ:** Chuyển các mã `SCHEDULED`, `EARLY_REQUEST`, `HANDOVER_RECOVERY`, `SELF_REPORT_FATIGUE`, `DEMO` sang nhãn tiếng Việt chuẩn trên giao diện và tệp CSV xuất ra.
- **Đặt lại vị trí cuộn khi đổi trang** và sửa hướng mở mặc định của `InfoTooltip` xuống dưới để không che thanh tiêu đề; căn 3 nút chân hộp thoại quyền riêng tư Camera trên 1 hàng gọn.

### Nâng cấp UI/UX & Trình diễn học thuật
- **Tối ưu mật độ hiển thị `1920×1080`:** Thu gọn `DemoControlBar`, tự động ẩn trên các trang học thuật/cài đặt (vẫn bật lại tức thì bằng `Bảng DEMO`), bổ sung phím tắt trình chiếu (`Alt+S` thu gọn Sidebar, `Alt+P` Pause/Resume, `Alt+←/→` chuyển bước) và loại bỏ banner lặp thừa trên Tổng quan để hiển thị cân đối KPI + HUD + Cảnh báo + Biểu đồ.
- **Nâng cấp khung giám sát DEMO HUD:** Bổ sung thước đo trực quan `ĐỘ MỞ MẮT` (EAR) và thước `GÓC ĐẦU` (Head Pitch) cùng trục tham chiếu quang học.
- **Màu sắc ngữ nghĩa công thái học:** `PERCLOS`, `MAR`, `EAR` và `Thời gian nhắm mắt` trên trang *Giám sát thông minh* đổi màu động đúng theo ngưỡng thử nghiệm (xanh/trung tính khi bình thường, chỉ vàng/đỏ khi vượt ngưỡng).
- **Hoàn thiện trang Cơ sở tâm lý học:** Sửa triệt để lỗi cắt chữ nhãn trục hoành `Mức hoạt hóa (Arousal)` và chuẩn hóa trục tung `0–100%` trên đồ thị Yerkes–Dodson; bổ sung thanh đo độ tin cậy trực quan ở mô phỏng Alarm Fatigue và đồng hồ hiệu chỉnh 3 vùng tin cậy SVG ở mục Automation Trust.
- **Cân đối SCAMPER & Báo cáo:** Làm nổi bật `R – Reverse` trải trọn hàng 3 của lưới SCAMPER; bổ sung bộ lọc tra cứu nguồn dữ liệu và nút nhảy nhanh trên Bảng tiêu chí Mục 7 tại *Báo cáo*; tinh gọn tóm tắt 6 trọng số Mục 7 trên *Giới thiệu dự án* (không lặp bảng).
- **Mở rộng kiểm thử tự động:** Nâng từ 11 lên **13/13 kiểm thử Vitest đạt**, bổ sung test từ chối quyền camera (`NotAllowedError`), test nguồn dữ liệu bàn giao thủ công và test tự ẩn Demo Bar.

---

## [1.0.0] – 2026-11-28 (Phiên bản nền tảng hoàn chỉnh)

- Xây dựng đầy đủ 11 trang chức năng, máy trạng thái cảnh báo 4 mức (`GREEN`, `YELLOW`, `RED`, `GRAY`), chế độ `DEMO MODE` 8 kịch bản + Trình diễn tự động `~104s`, tích hợp MediaPipe Face Landmarker cục bộ, quy trình bàn giao ca trực 7 bước (2 góc nhìn), quản lý nghỉ ngơi & màn hình nghỉ tối giản, 6 mô hình tâm lý học tương tác, SCAMPER & TRIZ + Kanban 5 cụm + Ma trận 1–3, Think Aloud V1/V2 + xuất CSV/PDF, bộ tài liệu đầy đủ và `start-vigil.bat`.
