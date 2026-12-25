# BÁO CÁO KIỂM THỬ PHẦN MỀM THỰC TẾ (`TEST_REPORT.md`)

**Dự án:** VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật (HUST ED3280 – Nhóm 07)  
**Phiên bản kiểm thử:** `v3.0.0` (Đợt nâng cấp toàn diện 8 nhóm yêu cầu kỹ thuật, tâm lý học & trung thực dữ liệu ED3280)  
**Môi trường kiểm thử:** Windows · Node.js `v24.21.0` · npm `11.19.0` · Vite `8.4.0` · Vitest `5.1.2`  
**Trạng thái tổng thể:** **ĐẠT (0 lỗi TypeScript, 0 lỗi/0 cảnh báo ESLint, 21/21 kiểm thử tự động đạt trên 4 tệp, 0 cảnh báo chunk-size khi build, 0 lỗi JS runtime & 0px tràn ngang trên cả 11 trang và 4 mức viewport `390/768/1024/1440px`, 0 yêu cầu mạng tới `storage.googleapis.com`)**

> **Lưu ý minh bạch học thuật:** Báo cáo này ghi nhận kết quả kiểm thử kỹ thuật phần mềm thực tế cho bản mẫu ứng dụng web. Các bản ghi `QA_AUDIT`, `QA` và `DEMO` là kiểm thử/trình diễn phần mềm, **không phải** nghiên cứu, ý tưởng hay biểu quyết thật của nhóm và được loại hoàn toàn khỏi số đếm minh chứng học phần. Báo cáo này **không thay thế** hoạt động thử nghiệm bản mẫu giấy / Think Aloud trên lớp học và **không khẳng định** độ chính xác phát hiện ngủ gật lâm sàng hay đạt chuẩn an toàn công nghiệp trên webcam vật lý.

---

## 1. Kiểm tra tĩnh, Kiểm thử tự động & Đóng gói

| Hạng mục | Lệnh thực thi | Kết quả thực tế |
| --- | --- | --- |
| Kiểm tra kiểu TypeScript | `npm.cmd run typecheck` (`tsc -b --noEmit`) | **Đạt** – 0 lỗi |
| Kiểm tra chất lượng mã ESLint | `npm.cmd run lint` (`eslint .`) | **Đạt** – 0 lỗi, 0 cảnh báo |
| Kiểm thử đơn vị, bất biến & UI Vitest | `npm.cmd run test` (`vitest run`) | **Đạt** – 4 tệp, **21/21 test đạt** |
| Đóng gói Production Build | `npm.cmd run build` (`tsc -b && vite build`) | **Đạt** – biên dịch `3,219` modules trong `581ms`, entry chính `180.44 kB` (`48.23 kB` gzip), **0 cảnh báo chunk > 500 kB** |

---

## 2. Kết quả kiểm thử tự động (Vitest – 21/21 đạt)

1. **`src/test/cvMetrics.test.ts` (4/4 đạt):**
   - Tính toán `EAR`, lọc chất lượng khung hình (`OCCLUDED`, `LOW_LIGHT`, `OFF_ANGLE`, `GOOD`), `LiveBiometricTracker` và hiệu chỉnh đường cơ sở cá nhân.
2. **`src/test/alertStateMachine.test.ts` (4/4 đạt):**
   - Trả về `GRAY – KHÔNG ĐỦ DỮ LIỆU` khi thiếu mẫu hoặc camera bị che (không bao giờ trả về an toàn giả).
   - Giữ `GREEN` khi chỉ xuất hiện 1 tín hiệu đơn lẻ (ví dụ chỉ ngáp một mình) và không khẳng định chắc chắn an toàn.
   - Chỉ chuyển sang `YELLOW` khi hội tụ đa chỉ báo và duy trì vượt thời gian xác nhận (`dwell time`).
   - Cooldown chống lặp chỉ áp dụng cho `YELLOW`, tuyệt đối **không bao giờ che giấu hay trì hoãn** `RED`.
3. **`src/test/acceptanceInvariants.test.ts` (6/6 đạt):**
   - **Tách nguồn baseline & ngưỡng hợp lệ:** `computeBaselineFromSamples` chỉ tính trên mẫu cùng nguồn (`LIVE` không trộn `DEMO`, `DEMO` không bao giờ trở thành baseline `LIVE`); `validatePrototypeThresholds` từ chối cấu hình sai thứ tự `YELLOW >= RED` hoặc không hữu hạn.
   - **Lọc dữ liệu học thuật & chấm điểm `null`:** `isAcademicCompleteIdea`, `isAcademicEvaluationOption`, `isAcademicThinkAloud` loại tuyệt đối bản ghi gắn cờ `QA_AUDIT` / `QA` / `DEMO` hoặc ý tưởng nháp thiếu kỹ thuật/cơ chế; `computeOptionTotalScore` trả về `null` cho tới khi chủ động chấm đủ 4/4 tiêu chí (không mặc định `2/3` hay `8/12`).
   - **Think Aloud thời gian trống giữ `null`:** `formatResponseTimeLabel(null) === 'Chưa đo'`; `buildThinkAloudCsv` xuất ô trống `""` (không bao giờ tự đổi thành `0`).
   - **Xuất/Nhập hồ sơ kiểm schema & quyền riêng tư:** `buildExportBundle` đặt `containsWebcamMedia: false`; `validateAndPreviewImport` chặn gói chứa dữ liệu ảnh mặt/video webcam, đếm bản ghi `QA`/`DEMO`, phát hiện ID trùng lặp và hợp nhất minh bạch theo 3 quy tắc (`SKIP_DUPLICATES`, `OVERWRITE_DUPLICATES`, `CLONE_NEW_IDS`) mà không âm thầm ghi đè.
   - **Di chuyển phiên bản lưu trữ `v1 → v2` an toàn:** `migrateStorageIfNeeded` sao lưu nguyên vẹn khóa `v1` vào `vigil_ed3280_backup_v1` trước khi tách baseline `LIVE`/`DEMO` và chuẩn hóa các mục cũ mà không xóa dữ liệu nhóm đã nhập.
   - **Tránh trùng lặp nhãn & toàn vẹn đồng hồ:** Kiểm chứng logic tách đồng hồ hoạt động liên tục và đồng hồ kể từ nghỉ phục hồi đã xác nhận.
4. **`src/test/demoAndUi.test.tsx` (7/7 đạt):**
   - Tổng thời lượng Trình diễn tự động `104s` (8 bước); 8/8 kịch bản DEMO gắn nhãn `DEMO` và khớp mức cảnh báo kỳ vọng.
   - Trang `Tổng quan trạm trực` khởi tạo nhật ký trống trung thực; `Tự báo rất buồn ngủ` tạo trạng thái hành động bền vững nổi bật dù CV đang `GREEN` hay camera lỗi.
   - Chuyển `DEMO → Camera thật` khi bị từ chối quyền (`NotAllowedError`) lập tức về `GRAY`, vô hiệu mẫu cũ thành `"Chưa đo"`, ẩn khuôn mặt giả và không đổi nguồn mẫu cũ sang `LIVE`.
   - `Mute` (tắt tiếng) không xóa trạng thái `RED` hay đóng yêu cầu bàn giao; trạng thái `Đã thấy` tách bạch khỏi `Hết nguy cơ`.
   - Cổng kiểm tra bàn giao chặn mở màn hình nghỉ toàn màn hình ở trạm trực khi chưa có người tiếp nhận + `4/4` checklist; màn hình nghỉ ngơi khởi tạo mức sẵn sàng là `null` (không mặc định `4/5`), chặn quay lại ở `null` hoặc `≤ 2/5`, và đóng sớm lưu trạng thái `Chưa xác nhận phục hồi` không reset lịch nghỉ phục hồi.
   - `Reset DEMO` không làm mất ý tưởng học thuật thật nhóm đã nhập (`SCAMPER & TRIZ`).
   - Kiểm tra nhãn truy cập (`aria-label`) và tương tác luồng bàn giao → nghỉ → đánh giá lại đầy đủ.

---

## 3. Kiểm thử trình duyệt trực tiếp (11 trang, 4 Viewport & Kiểm toán mạng)

Thực hiện trên bản chạy cục bộ `http://127.0.0.1:5173/` (0 lỗi JS runtime / `pageerror`):

### A. Kiểm thử Responsive & Chống tràn ngang

| Viewport | Hành vi giao diện xác minh | Tràn ngang (`overflowPx`) | Kết quả |
| --- | --- | --- | --- |
| **`1440×900`** | Desktop đầy đủ: Sidebar `240px`, Header gọn + nhãn `Mute`, Banner trạng thái, 4 thẻ tóm tắt 2 đồng hồ, Khu 7/5, 3 biểu đồ đồng bộ | **`0px`** | **Đạt** |
| **`1024×768`** | Sidebar desktop hiển thị gọn, thanh công cụ header xuống dòng hợp lý | **`0px`** | **Đạt** |
| **`768×1024`** | Sidebar ẩn; nút `Mở menu điều hướng` mở ngăn kéo `role="dialog"` và đóng bằng phím `Escape` | **`0px`** | **Đạt** |
| **`390×844` (Mobile)** | Một cột hoàn toàn, bảng cuộn ngang trong vùng riêng, ngăn kéo đóng/mở bằng `Escape` | **`0px`** | **Đạt** |

### B. Kiểm thử toàn bộ 11 trang & Chế độ Sáng/Tối (`1440×900`)

Cả **11/11 trang** (`Tổng quan trạm trực`, `Giám sát thông minh`, `Trung tâm cảnh báo`, `Quản lý thời gian nghỉ`, `Bàn giao ca trực`, `Cơ sở tâm lý học`, `SCAMPER & TRIZ`, `Thử nghiệm sản phẩm`, `Báo cáo tổng hợp`, `Cài đặt & Quyền riêng tư`, `Giới thiệu dự án`) đều tải mượt ở cả Dark Mode và Light Mode với `0px` tràn ngang và `0` lỗi JS runtime.

### C. Kiểm toán mạng & Quyền riêng tư thực tế (50 yêu cầu HTTP ghi nhận)

- **`storage.googleapis.com`:** **`0` yêu cầu** (đã gỡ bỏ hoàn toàn fallback CDN ngoài trong `src/engine/mediapipeService.ts`; WASM và mô hình `face_landmarker.task` tải 100% cục bộ từ `/mediapipe/`).
- **Yêu cầu ngoài duy nhất còn lại:** Phông chữ tĩnh `fonts.gstatic.com` / `fonts.googleapis.com` phục vụ hiển thị chữ tiếng Việt khi có Internet, **không gửi bất kỳ dữ liệu người dùng nào**, và đã được công bố rõ trong bảng **Minh bạch quyền riêng tư & Lưu trữ cục bộ** tại trang `Cài đặt`, `SAFETY.md` và `public/llms.txt`.
- **Giải phóng tài nguyên camera:** Đã xác minh khi dừng camera hoặc rời chế độ `LIVE`, hệ thống dừng toàn bộ `MediaStreamTrack`, xóa `video.srcObject = null` và gọi `mediaPipeFaceService.dispose()`.

---

## 4. Hạng mục chưa xác minh (Phạm vi bản mẫu học thuật)

- **Chưa đo độ chính xác phát hiện ngủ gật trên webcam vật lý thực tế:** Môi trường kiểm thử tự động và headless chỉ xác minh quy trình xin quyền, khởi tạo cục bộ MediaPipe, ngắt luồng/mất mặt/thiếu sáng và fallback trung thực sang `GRAY` / `"Chưa đo"`. Ứng dụng tuyệt đối **không** đồng nhất độ tin cậy điểm mốc khuôn mặt (`landmarkConfidence`) với độ chính xác phát hiện ngủ gật.
- **Dữ liệu học phần thực tế của Nhóm 07:** Ứng dụng giữ sạch dữ liệu thật (ý tưởng đủ 5 ý/người, phiếu biểu quyết cá nhân, biên bản Think Aloud thật, ảnh mẫu giấy trước/sau, kết quả khảo sát thật) để Nhóm 07 tự điền trung thực trong quá trình thực hiện bài tập ED3280.

---

## 5. Bổ sung v4.0.0 (25/12/2026)

Các mục 1–4 ở trên là kết quả của v3.0.0 và được giữ nguyên làm lịch sử.

- Môi trường: Linux, Vitest `5.1.2`. Typecheck, ESLint và build không có lỗi; **50/50 kiểm thử đạt trên 8 tệp**.
- `src/test/experience.test.tsx` (11 kiểm thử mới): dải ca trực không trộn DEMO với LIVE, bản nháp bàn giao có RED chưa xử lý và không tự đánh dấu checklist, cách tính phản xạ, bài phản xạ bị chặn khi có RED, bảng lệnh nhanh.
- **Chưa kiểm tra:** webcam vật lý, nghe trực tiếp bộ âm WAV, độ chính xác của phép đo phản xạ trên từng loại màn hình và chuột.
