import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  AUTO_DEMO_STEPS,
  DEMO_SCENARIOS,
  generateDemoBiometricSample,
} from '../engine/demoEngine';
import { FatigueAlertStateMachine } from '../engine/alertStateMachine';
import { STORAGE_KEYS } from '../engine/storage';
import App from '../App';

beforeEach(() => {
  window.localStorage.clear();
  window.scrollTo = vi.fn();
});

describe('Demo Engine & Auto Presentation', () => {
  it('total auto-presentation duration falls cleanly within 90–120 seconds and has 8 stages', () => {
    const totalSec = AUTO_DEMO_STEPS.reduce((sum, s) => sum + s.durationSec, 0);
    expect(AUTO_DEMO_STEPS.length).toBe(8);
    expect(totalSec).toBeGreaterThanOrEqual(90);
    expect(totalSec).toBeLessThanOrEqual(120);
  });

  it('all 8 demo scenarios stamp provenance=DEMO and match expected alert levels', () => {
    for (const sc of DEMO_SCENARIOS) {
      const sm = new FatigueAlertStateMachine();
      const sample = generateDemoBiometricSample(sc.id, 3, 50_000);
      expect(sample.provenance).toBe('DEMO');
      const evaluated = sm.evaluate(sample, null, { bypassDwellForScenario: true });
      expect(evaluated.level).toBe(sc.expectedLevel);
    }
  });
});

describe('VIGIL v3.0 Section 8 UI Acceptance Tests', () => {
  it('renders clean Overview with empty initial event log and collapsible DEMO bar', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Tổng quan trạm trực' })).toBeInTheDocument();
    expect(
      screen.getByText(/Chưa có sự kiện nào được ghi nhận trong phiên này/i),
    ).toBeInTheDocument();

    expect(screen.queryByText(/Bảng DEMO · Dữ liệu mô phỏng/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    expect(screen.getByText(/Bảng DEMO · Dữ liệu mô phỏng/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Camera bị che' }));
    expect(screen.getAllByText(/KHÔNG ĐỦ DỮ LIỆU/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Chưa đo').length).toBeGreaterThan(0);
  });

  it('self-reporting HIGH fatigue creates a persistent urgent action state even when CV is GREEN or after remount', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    expect(screen.getByRole('heading', { name: /GREEN · THEO DÕI/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tự báo rất buồn ngủ/i }));

    expect(
      screen.getByRole('heading', { name: /ƯU TIÊN HỖ TRỢ · NGƯỜI TRỰC TỰ BÁO RẤT BUỒN NGỦ/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Yêu cầu bàn giao ngay/i })).toBeInTheDocument();

    // Unmount and remount to confirm persistence in localStorage
    unmount();
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /ƯU TIÊN HỖ TRỢ · NGƯỜI TRỰC TỰ BÁO RẤT BUỒN NGỦ/i }),
    ).toBeInTheDocument();
  });

  it('DEMO -> webcam denied enters GRAY, displays "Chưa đo", hides fake face, isolates DEMO baseline from LIVE, and keeps mute from clearing RED', async () => {
    const user = userEvent.setup();
    const deniedErr = new DOMException('Permission denied', 'NotAllowedError');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(deniedErr),
      },
    });

    // Pre-seed a DEMO baseline in localStorage — it MUST NEVER become a LIVE baseline!
    window.localStorage.setItem(
      STORAGE_KEYS.demoBaseline,
      JSON.stringify({
        calibratedAt: Date.now(),
        alertEar: 0.33,
        alertMar: 0.19,
        neutralPitch: -1,
        baselineBlinkRate: 15,
        sampleCount: 5,
        provenance: 'DEMO',
      }),
    );

    render(<App />);

    // 1. Trigger RED and verify mute NEVER clears RED
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tắt còi báo động/i }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();
    expect(screen.getByText(/Đang tắt tiếng \(cảnh báo vẫn hiệu lực\)/i)).toBeInTheDocument();

    // 2. Switch DEMO -> Live Camera (denied)
    await user.click(screen.getByRole('button', { name: /Bật camera/i }));
    await user.click(
      await screen.findByRole('button', { name: /Tôi đồng ý – Bật Camera cục bộ/i }),
    );

    expect(
      await screen.findByText(/Quyền truy cập camera đã bị từ chối/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /GRAY · KHÔNG ĐỦ DỮ LIỆU/i })).toBeInTheDocument();
    expect(screen.getAllByText('Chưa đo').length).toBeGreaterThan(0);
    expect(
      screen.queryByLabelText(/Mô phỏng vùng nhận diện khuôn mặt trong Chế độ DEMO/i),
    ).not.toBeInTheDocument();

    // 3. Verify on Monitoring page that DEMO baseline did NOT leak into LIVE baseline
    await user.click(screen.getByRole('button', { name: /Giám sát thông minh/i }));
    expect(await screen.findByText(/Chưa hiệu chỉnh từ camera thật/i)).toBeInTheDocument();
    expect(screen.getByText(/0\.330/)).toBeInTheDocument(); // Shown only in DEMO box, not LIVE!
  });

  it('blocks station rest without valid handover, enforces 4/4 handover, starts readiness unanswered (NOT 4/5), blocks 1/5 & 2/5, and records interrupted rest without recovery', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Trying to open full-screen rest on Rest page WITHOUT handover MUST be blocked!
    await user.click(screen.getByRole('button', { name: /Quản lý thời gian nghỉ/i }));
    await user.click(
      await screen.findByRole('button', { name: /Mở màn hình nghỉ ngơi \(cần đã bàn giao\)/i }),
    );
    expect(
      await screen.findByText(/Không thể mở màn hình nghỉ toàn màn hình khi chưa bố trí đồng nghiệp/i),
    ).toBeInTheDocument();

    // 2. Start valid handover -> peer accept -> 4/4 checklist -> complete
    await user.click(screen.getByRole('button', { name: /Bàn giao ca trực/i }));
    await user.click(await screen.findByRole('button', { name: /Gửi yêu cầu hỗ trợ bàn giao/i }));

    await user.click(screen.getByRole('button', { name: /Chuyển sang góc nhìn Đồng nghiệp/i }));
    await user.click(screen.getByRole('button', { name: /Xác nhận tiếp nhận bàn giao/i }));

    // Trying to complete before checking all 4 boxes fails
    await user.click(
      screen.getByRole('button', { name: /Xác nhận hoàn thành bàn giao \(đủ 4\/4 mục\)/i }),
    );
    expect(
      screen.getByText(/Cần xác nhận đầy đủ cả 4 hạng mục trong danh sách kiểm tra bàn giao/i),
    ).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    for (const cb of checkboxes) {
      if (!(cb as HTMLInputElement).checked) {
        await user.click(cb);
      }
    }
    await user.click(
      screen.getByRole('button', { name: /Xác nhận hoàn thành bàn giao \(đủ 4\/4 mục\)/i }),
    );

    // 3. Enter Rest -> close early ("Đóng tạm") -> verify logged as interrupted, NOT recovered!
    await user.click(await screen.findByRole('button', { name: /Chuyển sang nghỉ ngơi/i }));
    await user.click(
      await screen.findByRole('button', { name: /Sang bước Đánh giá lại bàn giao/i }),
    );

    // 4. Readiness check MUST start unanswered (NOT 4/5) with resume button disabled!
    const resumeBtn = await screen.findByRole('button', {
      name: /Hoàn tất đánh giá & Quay lại giám sát/i,
    });
    expect(resumeBtn).toBeDisabled();
    expect(screen.getByText(/Chưa chọn mức tỉnh táo/i)).toBeInTheDocument();

    // Selecting 1/5 AND 2/5 MUST keep resume button disabled!
    await user.click(screen.getByRole('button', { name: /Chọn mức tỉnh táo 1 trên 5/i }));
    expect(resumeBtn).toBeDisabled();
    expect(screen.getByText(/Chưa đủ điều kiện quay lại ca/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Chọn mức tỉnh táo 2 trên 5/i }));
    expect(resumeBtn).toBeDisabled();

    // Escalation branch records "Đã báo điều hành / nghỉ thêm" (NEVER "hoàn tất an toàn")
    await user.click(
      screen.getByRole('button', { name: /Báo điều hành phân ca \/ thay người/i }),
    );
    expect(
      await screen.findByText(/Đã báo điều hành \/ nghỉ thêm \(chưa quay lại ca\)/i),
    ).toBeInTheDocument();

    // 5. Verify on Rest Management page that the early closed rest was saved as interrupted, NOT recovered
    await user.click(screen.getByRole('button', { name: /Quản lý thời gian nghỉ/i }));
    expect(await screen.findByText(/Gián đoạn – chưa phục hồi/i)).toBeInTheDocument();
  });

  it('matrix option starts unscored (NOT 8/12), Think Aloud blank time stays "Chưa đo", draft/QA excluded, and Reset DEMO keeps academic records', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Ideation -> Kanban: add 1 complete academic idea + 1 draft (missing mechanisms)
    await user.click(screen.getByRole('button', { name: /SCAMPER & TRIZ/i }));
    await user.click(await screen.findByRole('tab', { name: /Ý tưởng nhóm/i }));

    await user.type(
      screen.getByPlaceholderText(/Cảnh báo nhẹ kèm thanh giải thích/i),
      'Ý tưởng nhóm thật cần bảo toàn sau Reset',
    );
    await user.type(
      screen.getByPlaceholderText(/Chắp ghép \/ Đảo ngược/i),
      'Đảo ngược mục tiêu',
    );
    await user.type(
      screen.getByPlaceholderText(/Giảm Alarm Fatigue/i),
      'Giảm mệt mỏi cảnh báo',
    );
    await user.click(screen.getByRole('button', { name: /Thêm ý tưởng hoàn chỉnh vào cụm/i }));

    // Add incomplete draft -> saved as Bản nháp, NOT counted in complete total
    await user.type(
      screen.getByPlaceholderText(/Cảnh báo nhẹ kèm thanh giải thích/i),
      'Ý tưởng nháp chưa đủ cơ chế',
    );
    await user.click(screen.getByRole('button', { name: /Lưu dưới dạng Bản nháp/i }));
    expect(screen.getByText(/Bản nháp \(chưa tính\)/i)).toBeInTheDocument();

    // 2. Matrix tab: new option starts null -> "Chưa chấm đủ (0/4)" (NEVER 8/12!)
    await user.click(screen.getByRole('tab', { name: /Ma trận đánh giá 1–3/i }));
    await user.type(
      screen.getByLabelText(/Tên phương án cần đánh giá/i),
      'Phương án VIGIL v2',
    );
    await user.click(screen.getByRole('button', { name: /Thêm phương án/i }));
    expect(screen.getByText(/Chưa chấm đủ \(0\/4\)/i)).toBeInTheDocument();
    expect(screen.queryByText('8/12')).not.toBeInTheDocument();

    // 3. Testing page: Think Aloud with blank response time renders "Chưa đo" (NOT "0s")
    await user.click(screen.getByRole('button', { name: /Thử nghiệm sản phẩm/i }));
    await user.type(await screen.findByPlaceholderText(/VD: P01, P02/i), 'P01');
    await user.type(
      screen.getByPlaceholderText(/VD: Nhận diện RED và bấm bàn giao/i),
      'Đọc trạng thái GRAY',
    );
    await user.click(screen.getByRole('button', { name: /Lưu biên bản thử nghiệm thực tế/i }));
    const taTable = screen.getByRole('table');
    expect(within(taTable).getByText('Chưa đo')).toBeInTheDocument();
    expect(within(taTable).queryByText('0s')).not.toBeInTheDocument();

    // 4. Reset DEMO MUST preserve academic group ideas & Think Aloud records
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: /Reset DEMO/i }));

    await user.click(screen.getByRole('button', { name: /SCAMPER & TRIZ/i }));
    await user.click(await screen.findByRole('tab', { name: /Ý tưởng nhóm/i }));
    expect(screen.getByText('Ý tưởng nhóm thật cần bảo toàn sau Reset')).toBeInTheDocument();
  });
});
