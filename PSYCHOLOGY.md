# CĂN CỨ TÂM LÝ HỌC ỨNG DỤNG (`PSYCHOLOGY.md`)

**Học phần:** ED3280 – Tâm lý học ứng dụng | Đại học Bách khoa Hà Nội (HUST)  
**Nhóm thực hiện:** Nhóm 07 | **Giảng viên:** Phạm Mạnh Hà  

Tài liệu này tổng hợp cách các quy luật và khái niệm nền tảng của Tâm lý học nhận thức và Công thái học nhận thức (Human Factors Engineering) được vận dụng trực tiếp vào thiết kế sản phẩm **VIGIL**.

---

## 1. Đặt lại vấn đề theo hướng lấy con người làm trung tâm

Ý tưởng ban đầu của nhiều thiết bị chống ngủ gật là **vòng rung hoặc còi đánh thức** khi người trực đã gục đầu. Dưới góc độ Tâm lý học ứng dụng, hướng tiếp cận này mắc ba hạn chế căn bản:
1. Can thiệp quá muộn (khi suy giảm cảnh giác đã xảy ra từ trước và tiềm ẩn lỗi thao tác).
2. Kích thích cơ học/âm thanh mạnh gây phản xạ giật mình, làm rối loạn chú ý và tăng căng thẳng cấp tính.
3. Cố gắng chống lại nhu cầu phục hồi sinh lý thay vì tổ chức nghỉ ngơi an toàn.

Do đó, VIGIL đặt lại bài toán: **phát hiện sớm các dấu hiệu suy giảm tỉnh táo, hỗ trợ người trực hiểu rõ trạng thái của mình và phối hợp bàn giao để nghỉ đúng lúc**.

---

## 2. Sáu cơ sở tâm lý học vận dụng trong VIGIL

### 2.1. Suy giảm cảnh giác (Vigilance Decrement)
- **Bản chất tâm lý:** Khi con người thực hiện nhiệm vụ giám sát kéo dài, đơn điệu, ít kích thích thay đổi (điển hình là phòng điều khiển ca đêm), khả năng phát hiện tín hiệu bất thường giảm dần theo thời gian ngay cả khi họ chưa ngủ hẳn.
- **Vận dụng trong VIGIL:**
  - Tích hợp đồng hồ theo dõi thời gian làm việc liên tục và lịch nhắc nghỉ có thể cấu hình linh hoạt theo đặc thù ca trực (không áp đặt một mốc cứng cho mọi người).
  - Bổ sung trạng thái cảnh báo sớm **YELLOW** và nút **Tự báo mệt mỏi** để can thiệp trước khi hiệu suất sụt giảm sâu.

### 2.2. Quy luật Yerkes–Dodson
- **Bản chất tâm lý:** Mối quan hệ giữa mức hoạt hóa (arousal) và hiệu suất thực hiện nhiệm vụ có dạng **đường cong chữ U ngược** — đặc biệt rõ với các nhiệm vụ phức tạp như giám sát phòng điều khiển. Hoạt hóa quá thấp dẫn đến buồn ngủ, phản xạ chậm; hoạt hóa quá cao (căng thẳng, giật mình) dẫn đến thu hẹp chú ý và sai sót thao tác.
- **Vận dụng trong VIGIL:**
  - Loại bỏ hoàn toàn cảnh báo nhấp nháy, còi hú lớn bất ngờ hoặc rung giật mạnh.
  - Duy trì thiết kế màu sắc trầm dịu ở phòng trực tối, cảnh báo **YELLOW** nhẹ nhàng và **RED** nổi bật nhưng ổn định, giữ người trực trong vùng hoạt hóa phù hợp để thực hiện đúng quy trình bàn giao.
  - *Lưu ý minh bạch:* Đồ thị tương tác trên trang *Cơ sở tâm lý học* là đồ thị minh họa quy luật tâm lý, không phải dữ liệu đo thực nghiệm của VIGIL.

### 2.3. Mệt mỏi cảnh báo (Alarm Fatigue)
- **Bản chất tâm lý:** Khi một hệ thống giám sát phát ra quá nhiều cảnh báo nhầm hoặc lặp đi lặp lại không cần thiết, người vận hành dần quen lờ (habituation), mất niềm tin và có xu hướng tắt hệ thống hoặc bỏ sót cảnh báo thật.
- **Vận dụng trong VIGIL:**
  - Áp dụng **hội tụ đa chỉ báo** (không kết luận từ một lần ngáp hay liếc mắt đơn lẻ).
  - Áp dụng **làm mượt dữ liệu (EMA)**, **thời gian xác nhận (dwell time)** và **thời gian chờ chống lặp cho cảnh báo YELLOW** — đồng thời giữ bất biến an toàn là không bao giờ chặn hay làm chậm cảnh báo **RED**.
  - Mọi cảnh báo đều **giải thích rõ lý do** để người trực đánh giá nhanh thay vì khó chịu với tín hiệu mơ hồ.

### 2.4. Tin cậy vào tự động hóa (Trust in Automation)
- **Bản chất tâm lý:** Sự tương tác giữa người và hệ thống tự động có ba trạng thái: **Thiếu tin cậy** (bỏ qua công cụ), **Tin cậy phù hợp (Calibrated Trust)** và **Quá tin cậy (Overtrust / Complacency)**. Nguy hiểm lớn nhất trong công nghiệp là người trực chủ quan tin rằng đèn xanh đồng nghĩa tuyệt đối an toàn.
- **Vận dụng trong VIGIL:**
  - Bắt buộc có trạng thái **GRAY – KHÔNG ĐỦ DỮ LIỆU** kèm nguyên nhân cụ thể mỗi khi camera tắt, bị che, thiếu sáng hoặc mất độ tin cậy.
  - Ở trạng thái **GREEN – Theo dõi**, thông điệp luôn ghi rõ *"chưa phát hiện dấu hiệu nguy cơ rõ ràng — không khẳng định an toàn tuyệt đối"*.
  - Công khai minh bạch giới hạn công nghệ và ngưỡng thử nghiệm bản mẫu.

### 2.5. Nhận thức tình huống (Situational Awareness – Mô hình 3 cấp, Endsley 1995)
- **Bản chất tâm lý:** Bao gồm ba cấp liên tiếp: **(1) Tri giác** các yếu tố trong môi trường → **(2) Hiểu** ý nghĩa của chúng → **(3) Dự phóng (Projection)** trạng thái ngắn hạn để ra quyết định.
- **Vận dụng trong VIGIL:**
  - *Cấp 1 (Tri giác):* Hiển thị rõ đồng hồ hoạt động liên tục, đồng hồ kể từ lần nghỉ phục hồi, chất lượng nhận diện và chỉ báo EAR/MAR/PERCLOS (kèm khoảng mất dữ liệu).
  - *Cấp 2 (Hiểu):* Giải thích trực tiếp nguyên nhân chuyển trạng thái (thay vì chỉ hiển thị một chấm màu như Prototype V1).
  - *Cấp 3 (Dự phóng & Hành động do con người đánh giá):* Cung cấp xu hướng hiện thời và mốc lịch nghỉ để người trực chủ động kích hoạt *Yêu cầu hỗ trợ → Bàn giao 4/4 → Nghỉ ngơi phục hồi*. *(Lưu ý minh bạch: bản mẫu hiện tại KHÔNG có mô hình AI dự báo nguy cơ ngủ gật trước nhiều phút và chưa kiểm chứng khả năng dự báo.)*

### 2.6. Kênh cảm giác và phân bổ chú ý (Sensory Channels & Multiple Resource Theory, Wickens 2002/2008)
- **Bản chất tâm lý:** Tài nguyên chú ý thị giác và thính giác của nhân viên trực phòng điều khiển là hữu hạn và phải ưu tiên cho bảng điều khiển vận hành chính. Tín hiệu hỗ trợ cần đủ rõ nhưng không được cạnh tranh quá mức với nhiệm vụ chính.
- **Vận dụng trong VIGIL:**
  - Sử dụng **mã hóa dư thừa đa kênh**: màu sắc + biểu tượng hình học + mã trạng thái + chữ tiếng Việt ngắn gọn (tránh phụ thuộc duy nhất vào màu sắc, hỗ trợ cả người khó phân biệt màu).
  - **Cấu hình âm thanh thống nhất với trang Cài đặt:** mặc định dùng preset **Êm dịu / Trình diễn lớp học** (âm sin tăng dần biên độ nhẹ nhàng ở mức 55%, không gây giật mình), có nút **Tắt tiếng (Mute)** rõ ràng (tắt tiếng không xóa RED) và tùy chọn preset **Trạm điều khiển thực tế** khi cần mô phỏng môi trường ồn.
  - Màn hình nghỉ ngơi tối giản giảm tối đa tải thị giác trong thời gian phục hồi.

---

## 3. Tài liệu tham khảo chính

1. Mackworth, N. H. (1948); Warm, J. S., Parasuraman, R., & Matthews, G. (2008) – *Vigilance Decrement*.
2. Yerkes, R. M., & Dodson, J. D. (1908); Teigen, K. H. (1994) – *Yerkes–Dodson Law*.
3. Sendelbach, S., & Funk, M. (2013); Edworthy, J., & Hellier, E. (2006) – *Alarm Fatigue*.
4. Parasuraman, R., & Riley, V. (1997); Lee, J. D., & See, K. A. (2004) – *Trust in Automation*.
5. Endsley, M. R. (1995) – *Situation Awareness in Dynamic Systems*.
6. Wickens, C. D. (2002, 2008) – *Multiple Resource Theory*.
7. Wierwille, W. W. et al. (1994) – *PERCLOS research indicator (NHTSA DOT HS 808 247)*.

---

## 4. Chuyển hóa sáng tạo qua SCAMPER và TRIZ

- **SCAMPER (7 thành phần):** Chuyển dịch toàn diện từ vòng tay rung phản ứng muộn sang hệ thống giám sát thụ động, cá nhân hóa đường cơ sở, lọc nhiễu đa chỉ báo và điều phối bàn giao nghỉ ngơi.
- **TRIZ – Mâu thuẫn kỹ thuật:** Tăng độ nhạy phát hiện sớm ↔ Nguy cơ tăng báo nhầm → Giải quyết bằng hội tụ đa chỉ báo, làm mượt và xác nhận theo thời gian.
- **TRIZ – Mâu thuẫn vật lý:** Tín hiệu vừa phải đủ rõ vừa phải đủ nhẹ không gây giật mình → Giải quyết theo **nguyên tắc tách theo thời gian và điều kiện** (nhắc nghỉ sớm + phân cấp GREEN/YELLOW/RED ổn định không nhấp nháy).
- **Kết quả lý tưởng cuối cùng (IFR):** *Người dùng được nghỉ trước khi sự suy giảm tỉnh táo gây ra sai sót, không cần kích thích mạnh để tiếp tục làm việc.*

---

## Bổ sung v4.0.0: Tự kiểm tra phản xạ

- Dinges, D. F., & Powell, J. W. (1985). Microcomputer analyses of performance on a portable, simple visual RT task during sustained operations. *Behavior Research Methods, Instruments, & Computers, 17*, 652–655.
- Basner, M., Mollicone, D., & Dinges, D. F. (2011). Validity and sensitivity of a brief psychomotor vigilance test (PVT-B) to total and partial sleep deprivation. *Acta Astronautica, 69*, 949–959.

VIGIL dùng khoảng chờ ngẫu nhiên 1–4 giây như PVT-B và mốc lỡ nhịp 500 ms như PVT gốc, nhưng rút còn 60 giây. Vì vậy kết quả **không so sánh được** với số liệu trong hai nghiên cứu trên.
