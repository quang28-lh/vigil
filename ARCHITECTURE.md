# KIẾN TRÚC HỆ THỐNG VIGIL (`ARCHITECTURE.md`)

## 1. Tổng quan công nghệ

VIGIL được thiết kế theo mô hình **Client-Side Local-First SPA** (chạy hoàn toàn trên trình duyệt cục bộ, không cần backend hay máy chủ xử lý video):

- **Frontend Framework:** React 19 + TypeScript 5.8 + Vite 8.
- **Styling & Design System:** Tailwind CSS v4 (`@tailwindcss/vite`) với CSS Custom Properties hỗ trợ Dark Mode (`#080F1C`, `#111E2E`, `#22D3EE`, `#BD1933`) và Light Mode, font **Be Vietnam Pro** & **JetBrains Mono**.
- **Motion & Icons:** Framer Motion + Lucide React.
- **Data Visualization:** Recharts 3 (biểu đồ telemetry trực tuyến, đường cong Vigilance Decrement, đường cong Yerkes–Dodson tương tác).
- **Computer Vision cục bộ:** `@mediapipe/tasks-vision` (MediaPipe Face Landmarker) với WASM và tệp mô hình `face_landmarker.task` đặt cục bộ tại `public/mediapipe/`.
- **Lưu trữ phi hình ảnh:** `localStorage` với prefix `vigil_ed3280_v1_*` (chỉ lưu cấu hình, đường cơ sở số học, nhật ký, ý tưởng nhóm, biên bản Think Aloud và ảnh bản mẫu giấy do người dùng chủ động tải lên — tuyệt đối không lưu khung hình webcam).
- **Kiểm thử:** Vitest 5 + Testing Library + jsdom.

---

## 2. Cấu trúc thư mục mã nguồn

```text
vigil/
├── public/
│   └── mediapipe/
│       ├── wasm/                  # MediaPipe WASM runtime cục bộ
│       └── face_landmarker.task   # Mô hình nhận diện 478 điểm đặc trưng cục bộ
├── src/
│   ├── types/vigil.ts             # Toàn bộ kiểu dữ liệu miền (Alerts, Biometrics, Handover, Ideation, Testing)
│   ├── engine/
│   │   ├── cvMetrics.ts           # Thuật toán thuần tính EAR, MAR, Head Pose, PERCLOS, Quality Gate, Baseline
│   │   ├── alertStateMachine.ts   # Máy trạng thái 4 mức + EMA smoothing + Dwell + Anti-fatigue cooldown
│   │   ├── demoEngine.ts          # 8 kịch bản DEMO + 8 bước trình diễn tự động (~104s)
│   │   ├── mediapipeService.ts    # Wrapper MediaPipe FaceLandmarker (GPU → fallback CPU → graceful unavailable)
│   │   ├── audioCues.ts           # Tạo âm sin dịu nhẹ tăng dần biên độ (tắt mặc định)
│   │   └── storage.ts             # Lưu trữ cục bộ, ước lượng dung lượng, xuất CSV (UTF-8 BOM) / JSON, xóa sạch
│   ├── store/
│   │   ├── ClockContext.tsx       # Context đồng hồ tách riêng (1s) tránh re-render toàn dashboard
│   │   └── VigilContext.tsx       # State trung tâm đồng bộ CV, DEMO MODE, Alerts, Rest, Handover, Ideation, Testing
│   ├── components/
│   │   ├── layout/                # Sidebar (desktop 240px/68px + mobile Sheet drawer), TopBar, DemoControlBar (thu gọn được)
│   │   ├── dashboard/             # StatusActionBanner, TelemetryChartsPanel (3 biểu đồ đồng bộ), EventLogTable (6 cột)
│   │   └── common/                # StatusBadge, ProvenanceBadge, InfoTooltip, WebcamMonitorCard, CameraConsentModal, RestScreenOverlay, RubricChecklistCard
│   ├── pages/                     # 11 trang chức năng độc lập
│   └── test/                      # Bộ kiểm thử đơn vị và tích hợp UI (Vitest)
├── start-vigil.bat                # Khởi động nhanh trên Windows
└── *.md                           # Bộ tài liệu học thuật và kỹ thuật
```

---

## 3. Luồng dữ liệu & Tách bạch nguồn gốc dữ liệu (Data Provenance)

Mọi dữ liệu trong ứng dụng đều được gắn thẻ `DataProvenance`:
- **`DEMO` (`DỮ LIỆU MÔ PHỎNG`):** Phát sinh từ `demoEngine.ts` trong chế độ trình diễn không cần webcam.
- **`LIVE_PROTOTYPE` (`TRỰC TIẾP BẢN MẪU`):** Tính toán cục bộ từ luồng `getUserMedia` + `MediaPipeFaceService` sau khi người dùng bấm đồng ý.
- **`USER_INPUT` (`NGƯỜI DÙNG NHẬP`):** Ý tưởng Kanban nhóm, ma trận đánh giá 1–3, biên bản Think Aloud, tự báo mệt mỏi và xác nhận bàn giao do người dùng nhập thực.

```text
[Webcam cục bộ (đồng ý)] ──► MediaPipe FaceLandmarker ──► cvMetrics (EAR/MAR/Pose/Quality)
                                                                      │
[DEMO Engine (8 kịch bản)] ───────────────────────────────────────────▼
                                                          FatigueAlertStateMachine
                                                    (Quality Gate → EMA → Multi-cue → Dwell → Cooldown)
                                                                      │
                                  ┌─────────────────┬─────────────────┴──────────────────┐
                                  ▼                 ▼                                    ▼
                        [Dashboard & Alerts]  [Handover 7 bước]               [Rest Overlay & Logs]
```

---

## 4. Kiến trúc máy trạng thái cảnh báo (`FatigueAlertStateMachine`)

1. **Cổng chất lượng dữ liệu (Quality Gate):** Nếu độ sáng < ngưỡng, bị che, không thấy mặt, quay đầu quá 36° hoặc độ tin cậy < 0.55 → lập tức chuyển **`GRAY – KHÔNG ĐỦ DỮ LIỆU`**.
2. **Làm mượt tín hiệu (EMA):** $s_t = \alpha x_t + (1 - \alpha) s_{t-1}$ giúp giảm nhiễu tức thời trên EAR, MAR, PERCLOS.
3. **Quy tắc hội tụ đa chỉ báo:** Không nâng lên `YELLOW` hay `RED` chỉ từ một tín hiệu đơn lẻ (ví dụ một lần ngáp thoáng qua bị lọc bỏ).
4. **Xác nhận theo thời gian (Temporal Dwell):** Trạng thái ứng viên phải duy trì liên tục qua cửa sổ xác nhận trước khi chuyển trạng thái (giảm báo nhầm do chớp mắt hoặc liếc sổ).
5. **Bất biến chống che giấu nguy cơ cao:** Bộ đếm cooldown chống mệt mỏi cảnh báo **chỉ áp dụng cho thông báo `YELLOW` lặp lại**, tuyệt đối **không bao giờ** trì hoãn hay ẩn tín hiệu `RED`.
6. **Còi bám theo dấu hiệu, sự kiện bám theo người xử lý:** Còi `RED` chỉ kêu khi dấu hiệu còn hiện diện; hết dấu hiệu thì im, nhưng sự kiện vẫn mở trên màn hình đến khi có người xử lý. Mất khuôn mặt giữa lúc `RED` khi camera đang chạy: còi kêu thêm tối đa 10 giây. Dấu hiệu quay lại sau khi đã ACK thì cần ACK lại.
7. **Quay mặt đi (`LookAwayTracker`, chỉ camera thật):** Đầu lệch quá 36° so với hướng nhìn thẳng đã đo, kéo dài quá 5 giây (chọn 5/10/20 giây hoặc tắt trong Cài đặt) → `YELLOW` với `cause: 'LOOK_AWAY'` và tiêu đề "MẤT TẬP TRUNG". Đây là thời gian đo trực tiếp, không phải kết luận buồn ngủ, và không bao giờ tự thành `RED`. Ngưỡng là của bản mẫu, chưa kiểm định.

---

## 5. Kiến trúc quy trình Bàn giao ca trực & Nghỉ ngơi

Máy trạng thái bàn giao (`HandoverStage`) và quy trình nghỉ ngơi áp đặt các bất biến an toàn trực tiếp trong mã nguồn:
- Không thể hoàn thành bàn giao khi `peerAcceptedAt` chưa được thiết lập bởi góc nhìn **Người điều hành / Đồng nghiệp**.
- Hàm `completeHandover()` từ chối xác nhận nếu bất kỳ hạng mục nào trong 4 hạng mục kiểm tra bắt buộc chưa được đánh dấu.
- Đánh giá lại sau nghỉ (`completeReadinessAndResume` và `finishRest`) chặn mức tỉnh táo `1/5` và `2/5` — không cho phép quay lại ca trực hay đánh dấu đã phục hồi khi người trực chưa đủ sẵn sàng.
- Đóng màn hình nghỉ mà không xác nhận phục hồi sẽ ghi nhận trạng thái `Chưa xác nhận phục hồi` và không đặt lại bộ đếm giờ làm việc liên tục.

---

## 6. Ghi nhận nguồn tham khảo giao diện (Attribution)

- Thiết kế bố cục shell, thanh điều hướng `Sidebar` thu gọn/ngăn kéo di động và hệ thống phân lớp card trung tính tham khảo ý tưởng từ [`satnaing/shadcn-admin`](https://github.com/satnaing/shadcn-admin) (**MIT License**, Copyright © Sat Naing). Mã nguồn cài đặt lại hoàn toàn theo miền nghiệp vụ trạm trực VIGIL trên React + Tailwind CSS v4 + Recharts.

---

## 7. Lớp trải nghiệm v4.0.0

- `src/store/ExperienceContext.tsx`: quan sát trạng thái trạm (chỉ đọc) để dựng dải ca trực, và giữ trạng thái mở/đóng của bảng lệnh và bài phản xạ. Không thay đổi cảnh báo.
- `src/engine/shiftTimeline.ts`, `src/engine/pvt.ts`: logic thuần, có kiểm thử riêng.
- `src/components/`: `ShiftStrip`, `ShiftClockPanel`, `CommandPalette`, `ReactionTest`, `MobileTabBar`.
- Bảng màu nằm ở khối `@theme` trong `src/index.css`: tên lớp Tailwind (`cyan`, `emerald`, `slate`) giữ nguyên, giá trị màu được định nghĩa lại.
- Phông số liệu đổi từ JetBrains Mono sang Barlow Semi Condensed (Google Fonts).
