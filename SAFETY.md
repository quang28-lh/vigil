# YÊU CẦU AN TOÀN, QUYỀN RIÊNG TƯ & GIỚI HẠN (`SAFETY.md`)

## 1. Tuyên bố phạm vi học thuật

**VIGIL** là bản mẫu phần mềm phục vụ học tập, nghiên cứu và trình diễn học thuật trong học phần **ED3280 – Tâm lý học ứng dụng** (Nhóm 07 – Đại học Bách khoa Hà Nội).

- Ứng dụng **không phải thiết bị y tế**, **không phải hệ thống an toàn công nghiệp đã được kiểm định** và **không được phép dùng làm công cụ bảo vệ an toàn duy nhất** trong vận hành thực tế.
- Ứng dụng **không kết nối** với thiết bị công nghiệp thật (SCADA/PLC), không điều khiển phần cứng bên ngoài và không gửi thông báo thật qua mạng.

---

## 2. Bốn yêu cầu an toàn cốt lõi

### Yêu cầu 1: Không ép con người làm việc tiếp bằng kích thích mạnh
- Không sử dụng cảnh báo nhấp nháy, còi hú đột ngột hay cơ chế rung giật mạnh.
- Khi ở trạng thái **RED – Nguy cơ cao**, hệ thống khuyến nghị **bàn giao và nghỉ ngơi**, tuyệt đối không khuyến khích tiếp tục làm việc bằng kích thích mạnh.

### Yêu cầu 2: Không suy luận từ chỉ báo đơn lẻ và không báo an toàn giả
- Không kết luận người trực buồn ngủ chỉ từ 1 lần ngáp, 1 lần cúi đầu hay 1 khung hình nhiễu.
- Khi camera tắt, bị che, thiếu sáng, mất khuôn mặt hoặc góc quay quá lớn → bắt buộc hiển thị **GRAY – KHÔNG ĐỦ DỮ LIỆU** kèm lý do cụ thể.
- Trạng thái **GREEN – Theo dõi** chỉ cho biết *"chưa phát hiện dấu hiệu nguy cơ rõ ràng"*, không bao giờ khẳng định *"chắc chắn an toàn"*.
- Cơ chế hạn chế cảnh báo lặp lại (anti-alarm-fatigue cooldown) chỉ áp dụng cho **YELLOW**, không bao giờ che giấu hay trì hoãn **RED**.

### Yêu cầu 3: Quy trình bàn giao an toàn có xác nhận của con người
- Khi chưa có đồng nghiệp hoặc người điều hành xác nhận tiếp nhận, hệ thống giữ trạng thái chờ hỗ trợ và hiển thị hướng dẫn liên hệ điều hành theo quy trình của đơn vị.
- Hệ thống **không bao giờ tự ý đánh dấu hoàn thành bàn giao**. Bàn giao chỉ hoàn tất khi có người tiếp nhận xác nhận và đủ cả 4 hạng mục bắt buộc: (1) tình trạng hiện tại, (2) nhiệm vụ chưa hoàn thành, (3) cảnh báo kỹ thuật đang tồn tại, (4) người tiếp nhận nhiệm vụ.

### Yêu cầu 4: An toàn nghiên cứu, trung thực học thuật & quyền riêng tư
- **An toàn khi thử nghiệm:** Hiệu chỉnh đường cơ sở chỉ thực hiện khi đang tỉnh táo. **Không** yêu cầu người tham gia tự gây thiếu ngủ, cố nhắm mắt lâu hoặc thực hiện hành vi nguy hiểm để kiểm tra thiết bị. Kiểm chứng học phần phải tuân thủ bản mẫu giấy hoặc đóng vai an toàn trong lớp.
- **Trung thực dữ liệu:** Mọi dữ liệu mô phỏng trong DEMO MODE đều gắn nhãn rõ `DEMO`; ứng dụng không tự tạo ý tưởng nhóm, không tự chấm biểu quyết và không điền số liệu Think Aloud giả.

---

## 3. Công bố bảo mật, quyền riêng tư & rủi ro máy dùng chung

1. **Camera mặc định tắt** khi khởi động ứng dụng; chỉ bật sau khi người dùng đọc cam kết và đồng ý.
2. **Xử lý thị giác máy tính 100% cục bộ:** MediaPipe WASM & mô hình `face_landmarker.task` nạp hoàn toàn từ `/mediapipe/` (đã loại bỏ fallback CDN ngoài `storage.googleapis.com`). Ngoại lệ tĩnh duy nhất: phông chữ Google Fonts khi có kết nối mạng (không truyền dữ liệu cá nhân hay hình ảnh).
3. **Không lưu video hoặc ảnh chụp từ webcam** vào ổ đĩa, LocalStorage hay hồ sơ JSON xuất ra (bộ nhập hồ sơ cũng chủ động từ chối tệp chứa dữ liệu webcam).
4. **Dừng sạch tài nguyên:** Khi tắt camera hoặc rời khu vực giám sát, ứng dụng dừng toàn bộ `MediaStreamTrack`, gỡ `srcObject` và giải phóng `MediaPipeFaceService`.
5. **Nơi lưu, thời hạn & sao lưu an toàn:** Dữ liệu phi hình ảnh (cài đặt, nhật ký, ý tưởng, biên bản, ảnh bản mẫu giấy) lưu trong `window.localStorage` của trình duyệt cho đến khi người dùng xóa. Khi nâng cấp schema, ứng dụng tự sao lưu dữ liệu cũ trước khi chuyển đổi (không xóa dữ liệu để chữa lỗi).
6. **Rủi ro máy dùng chung:** Trên máy phòng lab hoặc máy chiếu dùng chung, người dùng tiếp theo có thể thấy dữ liệu trong `localStorage` nếu chưa xóa. Hãy **Xuất JSON hồ sơ** về máy cá nhân rồi bấm **Xóa toàn bộ dữ liệu cục bộ** tại trang *Cài đặt* sau khi kết thúc buổi học.
7. **Không báo cáo accuracy ngủ gật chưa kiểm chứng:** Độ tin cậy điểm mặt MediaPipe ≠ độ chính xác phát hiện ngủ gật đã đo; bản mẫu chưa có tập dữ liệu ground-truth ca đêm thực tế.

---

## 4. Giới hạn công nghệ chưa được kiểm chứng

- **Ngưỡng thử nghiệm bản mẫu:** Các ngưỡng EAR, MAR, thời gian nhắm mắt, PERCLOS và góc cúi đầu trong VIGIL là tham số thử nghiệm học thuật, chưa được xác thực lâm sàng hay kiểm định thống kê trên nhân viên ca đêm thực tế.
- **Điều kiện môi trường & ngoại hình:** Ánh sáng phòng trực tối, kính phản quang, khẩu trang, tư thế ngồi lệch góc hoặc camera độ phân giải thấp ảnh hưởng trực tiếp đến độ chính xác MediaPipe Face Landmarker.
- **Sai biệt cá nhân:** Đặc điểm hình học mắt và nhịp chớp mắt tự nhiên khác nhau giữa từng cá nhân.
- **Lịch nghỉ linh hoạt:** Không tồn tại một chu kỳ làm việc – nghỉ cố định duy nhất làm tiêu chuẩn an toàn chung cho mọi người dùng và mọi môi trường công nghiệp.

---

## 5. Bài tự kiểm tra phản xạ (v4.0.0)

- Bài 60 giây phỏng theo Psychomotor Vigilance Task, dùng để học tập và tự quan sát. Nó **không phải** PVT chuẩn và chưa được nhóm kiểm chứng.
- Kết quả không đổi mức cảnh báo, không xóa RED và **không xác nhận** người trực đủ điều kiện quay lại ca.
- Bài kiểm tra không mở được khi đang có RED hoặc tự báo rất buồn ngủ, và tự dừng nếu RED xuất hiện giữa chừng.
- Chỉ lưu thời gian phản hồi của tối đa 20 lần gần nhất trong `localStorage`; bị xóa cùng nút "Xóa toàn bộ dữ liệu cục bộ".
