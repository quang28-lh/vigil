import type {
  AutoDemoStep,
  BiometricSample,
  DemoScenarioId,
} from '../types/vigil';

export interface DemoScenarioMeta {
  id: DemoScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  expectedLevel: 'GREEN' | 'YELLOW' | 'RED' | 'GRAY';
}

export const DEMO_SCENARIOS: DemoScenarioMeta[] = [
  {
    id: 'alert',
    label: 'Tỉnh táo',
    shortLabel: 'Tỉnh táo',
    description: 'Các chỉ báo ổn định quanh đường cơ sở (GREEN – Theo dõi).',
    expectedLevel: 'GREEN',
  },
  {
    id: 'fatigue_signs',
    label: 'Có dấu hiệu mệt mỏi',
    shortLabel: 'Dấu hiệu mệt',
    description: 'EAR giảm dần, PERCLOS tăng, kèm ngáp/chớp mắt chậm (YELLOW).',
    expectedLevel: 'YELLOW',
  },
  {
    id: 'high_risk',
    label: 'Nguy cơ ngủ gật cao',
    shortLabel: 'Nguy cơ cao',
    description: 'Nhắm mắt kéo dài, PERCLOS cao và đầu cúi xuống (RED – đề nghị bàn giao).',
    expectedLevel: 'RED',
  },
  {
    id: 'camera_occluded',
    label: 'Camera bị che',
    shortLabel: 'Camera bị che',
    description: 'Ống kính bị che/thiếu sáng → GRAY (Không đủ dữ liệu, không báo an toàn giả).',
    expectedLevel: 'GRAY',
  },
  {
    id: 'false_alarm',
    label: 'Cảnh báo nhầm (được lọc)',
    shortLabel: 'Lọc báo nhầm',
    description: 'Chỉ có 1 tín hiệu đơn lẻ (ngáp ngắn/liếc mắt) → bộ lọc chống báo nhầm giữ GREEN.',
    expectedLevel: 'GREEN',
  },
  {
    id: 'peer_confirmed',
    label: 'Đồng nghiệp xác nhận hỗ trợ',
    shortLabel: 'Đồng nghiệp nhận',
    description: 'Đồng nghiệp/điều hành tiếp nhận yêu cầu hỗ trợ và mở checklist bàn giao.',
    expectedLevel: 'RED',
  },
  {
    id: 'handover_done',
    label: 'Hoàn thành bàn giao',
    shortLabel: 'Xong bàn giao',
    description: '4 hạng mục bàn giao được xác nhận đầy đủ, sẵn sàng chuyển sang nghỉ ngơi.',
    expectedLevel: 'YELLOW',
  },
  {
    id: 'resting',
    label: 'Nghỉ ngơi',
    shortLabel: 'Nghỉ ngơi',
    description: 'Màn hình nghỉ ngơi tối giản, không kích thích mạnh, phục hồi an toàn.',
    expectedLevel: 'GRAY',
  },
];

// 8 steps × 13 seconds = 104 seconds (right inside the 90–120s presentation target)
export const AUTO_DEMO_STEPS: AutoDemoStep[] = [
  {
    index: 0,
    id: 'intro-dashboard',
    title: '1. Giới thiệu Dashboard VIGIL',
    subtitle: 'Trạm trực thông minh – Chế độ mô phỏng (DEMO)',
    durationSec: 13,
    targetPage: 'overview',
    scenario: 'alert',
    narration:
      'Chào mừng đến với VIGIL – Trạm trực thông minh hỗ trợ phòng ngừa ngủ gật ca đêm. Toàn bộ giao diện thiết kế theo công thái học nhận thức: phân cấp rõ ràng, không nhấp nháy gây nhiễu.',
    psychologyNote:
      'Nguyên lý kênh cảm giác & chú ý: thông tin trực quan rõ ràng nhưng không cạnh tranh với nhiệm vụ giám sát chính.',
  },
  {
    index: 1,
    id: 'green-monitoring',
    title: '2. Trạng thái GREEN – Theo dõi',
    subtitle: 'Chưa phát hiện nguy cơ rõ ràng (không khẳng định an toàn tuyệt đối)',
    durationSec: 13,
    targetPage: 'overview',
    scenario: 'alert',
    narration:
      'Ở trạng thái GREEN, hệ thống theo dõi thụ động EAR, MAR, PERCLOS và tư thế đầu so với đường cơ sở cá nhân. Lưu ý VIGIL không bao giờ tuyên bố "an toàn 100%" để tránh tâm lý quá tin cậy.',
    psychologyNote:
      'Tin cậy phù hợp vào tự động hóa (Calibrated Trust): hạn chế chủ quan (complacency).',
  },
  {
    index: 2,
    id: 'early-fatigue',
    title: '3. Xuất hiện dấu hiệu mệt mỏi ban đầu',
    subtitle: 'Hội tụ đa chỉ báo – không kết luận từ một tín hiệu đơn lẻ',
    durationSec: 13,
    targetPage: 'overview',
    scenario: 'false_alarm',
    narration:
      'Khi chỉ có một cú ngáp đơn lẻ thoáng qua, bộ lọc đa chỉ báo và làm mượt dữ liệu sẽ bỏ qua để tránh báo nhầm. Chỉ khi nhiều dấu hiệu hội tụ kéo dài mới kích hoạt cảnh báo.',
    psychologyNote:
      'Giải quyết mâu thuẫn kỹ thuật TRIZ & phòng tránh Mệt mỏi cảnh báo (Alarm Fatigue).',
  },
  {
    index: 3,
    id: 'yellow-warning',
    title: '4. Cảnh báo YELLOW – Nguy cơ tăng',
    subtitle: 'Tín hiệu nhẹ, có giải thích lý do và nút Yêu cầu hỗ trợ',
    durationSec: 13,
    targetPage: 'overview',
    scenario: 'fatigue_signs',
    narration:
      'Khi EAR giảm kèm PERCLOS tăng và chớp mắt chậm kéo dài, VIGIL chuyển sang YELLOW: hiển thị màu + biểu tượng + nguyên nhân cụ thể, khuyến nghị chuẩn bị nghỉ mà không gây giật mình.',
    psychologyNote:
      'Quy luật Yerkes–Dodson & TRIZ vật lý: tín hiệu đủ rõ để nâng nhận thức nhưng đủ dịu để không đẩy hoạt hóa lên mức hoảng loạn.',
  },
  {
    index: 4,
    id: 'red-critical',
    title: '5. Cảnh báo RED – Nguy cơ cao',
    subtitle: 'Nổi bật nhưng không nhấp nháy – Khuyến nghị bàn giao & nghỉ ngơi',
    durationSec: 13,
    targetPage: 'overview',
    scenario: 'high_risk',
    narration:
      'Khi nhắm mắt kéo dài kết hợp gật đầu và PERCLOS cao, hệ thống lập tức nâng lên RED mà không bị cơ chế chống lặp che giấu. Thay vì rung mạnh ép thức, VIGIL đề nghị bàn giao an toàn.',
    psychologyNote:
      'Chuyển đổi cốt lõi từ SCAMPER: từ "đánh thức cưỡng bức" sang "phòng ngừa và hỗ trợ nghỉ đúng lúc".',
  },
  {
    index: 5,
    id: 'request-support',
    title: '6. Kích hoạt yêu cầu hỗ trợ bàn giao',
    subtitle: 'Chuyển sang quy trình bàn giao ca trực minh bạch',
    durationSec: 13,
    targetPage: 'handover',
    scenario: 'high_risk',
    narration:
      'Nhân viên trực nhấn Yêu cầu bàn giao. Khi chưa có người tiếp nhận, hệ thống hiển thị rõ trạng thái chờ và hướng dẫn báo điều hành — tuyệt đối không tự ý đánh dấu hoàn thành.',
    psychologyNote:
      'Nhận thức tình huống (Situational Awareness) cấp 3: dự đoán rủi ro và chuyển hóa thành hành động phối hợp nhóm an toàn.',
  },
  {
    index: 6,
    id: 'peer-confirm-handover',
    title: '7. Đồng nghiệp xác nhận & hoàn tất bàn giao',
    subtitle: 'Kiểm tra đủ 4 hạng mục bàn giao trước khi rời vị trí',
    durationSec: 13,
    targetPage: 'handover',
    scenario: 'handover_done',
    narration:
      'Ở góc nhìn Người điều hành/Đồng nghiệp, đồng nghiệp tiếp nhận vị trí, đối chiếu đủ 4 mục (tình trạng hiện tại, nhiệm vụ dở dang, cảnh báo kỹ thuật, người tiếp nhận) rồi xác nhận hoàn thành.',
    psychologyNote:
      'Đảm bảo an toàn hệ thống: loại bỏ khoảng trống giám sát khi nhân viên rời trạm đi nghỉ.',
  },
  {
    index: 7,
    id: 'rest-screen',
    title: '8. Kết thúc tại màn hình nghỉ ngơi tối giản',
    subtitle: 'Phục hồi nhận thức – Đánh giá lại trước khi quay lại ca trực',
    durationSec: 13,
    targetPage: 'rest',
    scenario: 'resting',
    narration:
      'VIGIL chuyển sang màn hình nghỉ ngơi tối giản, không kích thích thị giác mạnh. Khi nghỉ xong, nhân viên đánh giá lại mức sẵn sàng trước khi quay lại nhiệm vụ. Detect Early. Rest on Time. Stay Safe.',
    psychologyNote:
      'Suy giảm cảnh giác (Vigilance Decrement): nghỉ đúng lúc là biện pháp căn bản nhất để khôi phục hiệu suất giám sát.',
  },
];

/**
 * Deterministic, smooth simulated biometric generator for DEMO MODE.
 * Every sample is strictly marked provenance: 'DEMO'.
 */
export function generateDemoBiometricSample(
  scenario: DemoScenarioId,
  tick: number,
  now: number = Date.now(),
): BiometricSample {
  const waveA = Math.sin(tick * 0.45);
  const waveB = Math.cos(tick * 0.28);

  switch (scenario) {
    case 'alert':
      return {
        timestamp: now,
        ear: Number((0.32 + waveA * 0.015).toFixed(3)),
        mar: Number((0.18 + Math.abs(waveB) * 0.04).toFixed(3)),
        eyeClosureDurationSec: 0.14,
        blinkRatePerMin: Number((15 + waveA * 2).toFixed(1)),
        perclos: Number((4.5 + Math.abs(waveB) * 2.5).toFixed(1)),
        headPose: {
          pitch: Number((-1.5 + waveA * 2.0).toFixed(1)),
          yaw: Number((waveB * 4.0).toFixed(1)),
          roll: Number((waveA * 1.5).toFixed(1)),
        },
        brightness: 148,
        trackingConfidence: 0.94,
        faceDetected: true,
        qualityStatus: 'GOOD',
        provenance: 'DEMO',
      };

    case 'false_alarm':
      // Single isolated transient cue (brief yawn OR brief glance) while eyes & PERCLOS remain alert
      return {
        timestamp: now,
        ear: Number((0.30 + waveA * 0.012).toFixed(3)),
        mar: Number((0.63 + Math.abs(waveA) * 0.04).toFixed(3)), // Single cue: yawn only
        eyeClosureDurationSec: 0.22,
        blinkRatePerMin: 16.5,
        perclos: Number((6.8 + Math.abs(waveB) * 1.8).toFixed(1)),
        headPose: {
          pitch: -2.0,
          yaw: Number((waveB * 6.0).toFixed(1)),
          roll: 1.0,
        },
        brightness: 142,
        trackingConfidence: 0.91,
        faceDetected: true,
        qualityStatus: 'GOOD',
        provenance: 'DEMO',
      };

    case 'fatigue_signs':
    case 'handover_done':
      return {
        timestamp: now,
        ear: Number((0.205 + waveA * 0.012).toFixed(3)),
        mar: Number((0.61 + Math.abs(waveB) * 0.05).toFixed(3)),
        eyeClosureDurationSec: Number((1.45 + Math.abs(waveA) * 0.35).toFixed(2)),
        blinkRatePerMin: Number((27.5 + waveA * 2.5).toFixed(1)),
        perclos: Number((22.5 + Math.abs(waveB) * 4.0).toFixed(1)),
        headPose: {
          pitch: Number((-11.5 + waveA * 2.5).toFixed(1)),
          yaw: Number((waveB * 5.0).toFixed(1)),
          roll: Number((3.5 + waveA * 2.0).toFixed(1)),
        },
        brightness: 136,
        trackingConfidence: 0.89,
        faceDetected: true,
        qualityStatus: 'GOOD',
        provenance: 'DEMO',
      };

    case 'high_risk':
    case 'peer_confirmed':
      return {
        timestamp: now,
        ear: Number((0.148 + waveA * 0.01).toFixed(3)),
        mar: Number((0.54 + Math.abs(waveB) * 0.08).toFixed(3)),
        eyeClosureDurationSec: Number((3.1 + Math.abs(waveA) * 0.6).toFixed(2)),
        blinkRatePerMin: Number((6.2 + Math.abs(waveB) * 1.2).toFixed(1)),
        perclos: Number((39.5 + Math.abs(waveA) * 5.5).toFixed(1)),
        headPose: {
          pitch: Number((-21.5 + waveA * 2.5).toFixed(1)),
          yaw: Number((waveB * 6.0).toFixed(1)),
          roll: Number((6.0 + waveA * 2.0).toFixed(1)),
        },
        brightness: 132,
        trackingConfidence: 0.87,
        faceDetected: true,
        qualityStatus: 'GOOD',
        provenance: 'DEMO',
      };

    case 'camera_occluded':
      return {
        timestamp: now,
        ear: 0,
        mar: 0,
        eyeClosureDurationSec: 0,
        blinkRatePerMin: 0,
        perclos: 0,
        headPose: { pitch: 0, yaw: 0, roll: 0 },
        brightness: 9,
        trackingConfidence: 0.12,
        faceDetected: false,
        qualityStatus: 'OCCLUDED',
        qualityReason:
          'Mô phỏng tình huống ống kính camera bị che khuất hoặc ánh sáng quá yếu — không thể xác thực trạng thái người trực.',
        provenance: 'DEMO',
      };

    case 'resting':
      return {
        timestamp: now,
        ear: 0,
        mar: 0,
        eyeClosureDurationSec: 0,
        blinkRatePerMin: 0,
        perclos: 0,
        headPose: { pitch: 0, yaw: 0, roll: 0 },
        brightness: 0,
        trackingConfidence: 0,
        faceDetected: false,
        qualityStatus: 'UNAVAILABLE',
        qualityReason: 'Người trực đang trong thời gian nghỉ ngơi phục hồi (tạm dừng giám sát thị giác).',
        provenance: 'DEMO',
      };
  }
}
