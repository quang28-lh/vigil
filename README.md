# VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật

> **Detect Early. Rest on Time. Stay Safe.**

**Bản mẫu nghiên cứu và trình diễn học thuật**  
- **Trường:** Đại học Bách khoa Hà Nội (HUST)  
- **Học phần:** ED3280 – Tâm lý học ứng dụng  
- **Nhóm thực hiện:** Nhóm 07  
- **Giảng viên hướng dẫn:** Phạm Mạnh Hà  
- **Bối cảnh ứng dụng:** Nhân viên trực phòng điều khiển và giám sát ca đêm  

> **Tuyên bố phạm vi:** VIGIL là bản mẫu phục vụ nghiên cứu và trình diễn học thuật, **không phải hệ thống an toàn công nghiệp hay thiết bị y tế đã được kiểm định**.

---

## 1. Triết lý cốt lõi

> *"VIGIL không giúp con người làm việc lâu hơn bất chấp mệt mỏi, mà giúp họ nhận biết giới hạn của bản thân và hành động an toàn đúng lúc."*

Thay vì dùng kích thích mạnh (vòng rung giật, còi hú, đèn nhấp nháy) để ép người trực thức tiếp sau khi đã suy kiệt, VIGIL vận dụng Tâm lý học nhận thức và Công thái học nhận thức (Human Factors Engineering) để:
1. Phát hiện sớm dấu hiệu suy giảm tỉnh táo qua hội tụ đa chỉ báo (không kết luận từ 1 chỉ báo đơn lẻ).
2. Phát cảnh báo phân cấp nhẹ nhàng, ổn định, không nhấp nháy, giải thích rõ lý do và không dùng màu sắc làm tín hiệu duy nhất.
3. Hiển thị trung thực trạng thái **GRAY – KHÔNG ĐỦ DỮ LIỆU** khi camera tắt, bị che hoặc thiếu sáng (không bao giờ báo an toàn giả).
4. Dẫn dắt quy trình **Yêu cầu hỗ trợ → Đồng nghiệp xác nhận → Danh sách bàn giao 4 mục → Nghỉ ngơi tối giản → Đánh giá lại trước khi quay lại**.

---

## 2. Yêu cầu hệ thống & Cài đặt nhanh

- **Node.js:** phiên bản 20+ (đã kiểm thử trên Node.js `v24.21.0` & npm `11.19.0`).
- **Chạy hoàn toàn cục bộ trên `localhost`:** không cần API trả phí, không cần máy chủ xử lý video, không yêu cầu tài khoản.
- **MediaPipe WASM & Model (`face_landmarker.task`):** đã được tích hợp sẵn trong `public/mediapipe/` để hoạt động cục bộ.

### Cách 1: Khởi động nhanh trên Windows (khuyên dùng khi trình diễn)

Nhấp đúp vào tệp **`start-vigil.bat`** trong thư mục dự án. Script sẽ tự kiểm tra Node.js, cài đặt dependencies nếu chưa có, khởi động máy chủ cục bộ và tự mở trình duyệt tại `http://127.0.0.1:5173/`.

### Cách 2: Chạy bằng dòng lệnh

```bash
npm install
npm run dev
```

Mở trình duyệt tại: `http://127.0.0.1:5173/`

### Các lệnh kiểm tra chất lượng

```bash
npm run typecheck   # Kiểm tra TypeScript nghiêm ngặt
npm run lint        # Kiểm tra ESLint
npm run test        # Chạy bộ kiểm thử đơn vị & UI bằng Vitest
npm run build       # Đóng gói bản production (dist/)
```

---

## 3. Cấu trúc 11 trang chức năng

1. **Tổng quan trạm trực:** Dashboard 6 vùng theo lưới 12 cột (tận dụng rộng tới `1680px`, tương thích `390/768/1024/1440px`): Header gọn + Chế độ Trình bày, Dải trạng thái & 1 hành động ưu tiên, 4 thẻ tóm tắt minh bạch, Khu giám sát chính 7/5 (Camera/DEMO + Bảng hướng dẫn), 3 biểu đồ nhỏ đồng bộ trục thời gian (`EAR`, `MAR`, `PERCLOS %`, thể hiện rõ khoảng mất dữ liệu không nối đường giả) và Bảng nhật ký sự kiện 6 cột có lọc/tìm kiếm.
2. **Giám sát thông minh:** Nhận diện MediaPipe Face Landmarker cục bộ (khi người dùng đồng ý), EAR, MAR, thời gian nhắm mắt, tần suất chớp mắt, PERCLOS (nghiên cứu), ước lượng tư thế đầu, kiểm tra chất lượng dữ liệu, hiệu chỉnh đường cơ sở cá nhân khi tỉnh táo và bảng ngưỡng thử nghiệm bản mẫu.
3. **Trung tâm cảnh báo:** Máy trạng thái 4 mức (`GREEN`, `YELLOW`, `RED`, `GRAY`), làm mượt EMA, thời gian xác nhận (dwell time) và chống mệt mỏi cảnh báo (không bao giờ che giấu RED).
4. **Quản lý thời gian nghỉ:** Đồng hồ trực liên tục, lịch nghỉ tùy cấu hình, tự báo mệt mỏi, yêu cầu nghỉ sớm, nhật ký nghỉ và **màn hình nghỉ ngơi tối giản**.
5. **Bàn giao ca trực:** Chu trình 7 bước với hai góc nhìn mô phỏng (**Nhân viên trực** / **Người điều hành – Đồng nghiệp**), bắt buộc có người tiếp nhận và đủ 4 hạng mục bàn giao.
6. **Cơ sở tâm lý học:** 6 mô hình tương tác trực quan (Vigilance Decrement, Yerkes–Dodson có thanh trượt, Alarm Fatigue mô phỏng 10 sự kiện, Automation Trust 3 trạng thái, Situational Awareness 3 cấp, Kênh cảm giác & chú ý).
7. **SCAMPER & TRIZ:** 7 thành phần SCAMPER so sánh vòng rung vs. VIGIL, 2 mâu thuẫn TRIZ + Kết quả lý tưởng cuối cùng (IFR), Kanban/Affinity Map 5 cụm cho 8 thành viên Nhóm 07 và Ma trận đánh giá 1–3 (không tự tạo dữ liệu giả).
8. **Thử nghiệm sản phẩm:** So sánh tương tác Prototype V1 (chỉ màu) vs. Prototype V2 (đa kênh + hành động), biểu mẫu Think Aloud, tải ảnh bản mẫu giấy trước/sau, xuất CSV và in PDF.
9. **Báo cáo:** Tổng hợp báo cáo phân tách rõ dữ liệu thật (`NGƯỜI DÙNG NHẬP`), dữ liệu webcam bản mẫu (`TRỰC TIẾP`) và dữ liệu mô phỏng (`DEMO`), kèm Bảng đối chiếu tiêu chí Mục 7 (10 điểm).
10. **Cài đặt:** Cam kết bảo mật & quyền riêng tư, giới hạn công nghệ, Dark/Light Mode, âm báo nhẹ tùy chọn (mặc định tắt), chỉnh ngưỡng thử nghiệm bản mẫu và xóa toàn bộ dữ liệu cục bộ.
11. **Giới thiệu dự án:** Hồ sơ học thuật HUST ED3280, mục tiêu, 4 yêu cầu an toàn, hướng phát triển, khai báo sử dụng AI và bảng kiểm chuẩn bị tiêu chí Mục 7.

---

## 4. Chế độ DEMO MODE (Ưu tiên trình diễn trên lớp)

Thanh điều khiển **DEMO MODE** ở phía trên hoạt động hoàn toàn không cần webcam và không cần Internet sau khi tải xong tài nguyên:
- 8 nút chuyển nhanh tình huống: *Tỉnh táo*, *Có dấu hiệu mệt mỏi*, *Nguy cơ ngủ gật cao*, *Camera bị che*, *Cảnh báo nhầm (được lọc)*, *Đồng nghiệp xác nhận hỗ trợ*, *Hoàn thành bàn giao*, *Nghỉ ngơi*.
- **Trình diễn tự động (~104 giây, 8 bước)** với đầy đủ nút *Pause*, *Resume*, *Bước trước*, *Bước tiếp*, *Reset Demo* và lời dẫn tâm lý học đi kèm.
- Mọi dữ liệu mô phỏng đều gắn nhãn rõ **`DEMO` / `DỮ LIỆU MÔ PHỎNG (DEMO)`**.

---

## 5. Tài liệu đi kèm

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) – Kiến trúc phần mềm, luồng dữ liệu & state machine.
- [`PSYCHOLOGY.md`](./PSYCHOLOGY.md) – Cơ sở Tâm lý học ứng dụng (ED3280).
- [`SAFETY.md`](./SAFETY.md) – Yêu cầu an toàn, quyền riêng tư và giới hạn công nghệ.
- [`DEMO_GUIDE.md`](./DEMO_GUIDE.md) – Kịch bản trình diễn trên lớp trong 2 phút.
- [`TEST_REPORT.md`](./TEST_REPORT.md) – Báo cáo kết quả kiểm thử phần mềm thực tế.
- [`CHANGELOG.md`](./CHANGELOG.md) – Nhật ký phát triển và hoàn thiện.

---

## 6. Nguồn tham khảo giao diện & Giấy phép

- Bố cục khung dashboard, thanh điều hướng `Sidebar` có thể thu gọn và hệ phân lớp bề mặt (surface/border/spacing) được tham khảo từ dự án nguồn mở [`satnaing/shadcn-admin`](https://github.com/satnaing/shadcn-admin) theo giấy phép **MIT License** (Copyright © Sat Naing).
- VIGIL giữ nguyên kiến trúc miền, stack React + TypeScript + Vite + Tailwind CSS + Recharts + MediaPipe riêng của dự án và **không sao chép** router, Clerk, dữ liệu kinh doanh mẫu (doanh thu/đơn hàng/khách hàng) hay `package.json` từ repo tham khảo.
