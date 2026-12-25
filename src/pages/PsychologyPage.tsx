import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  CheckCircle2,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

// 10.1 Vigilance Decrement conceptual illustration ONLY — NOT empirical test results of VIGIL
const VIGILANCE_DATA = [
  { minute: '0p', noBreak: 96, withBreak: 96 },
  { minute: '15p', noBreak: 91, withBreak: 92 },
  { minute: '30p', noBreak: 83, withBreak: 86 },
  { minute: '45p', noBreak: 74, withBreak: 80 },
  { minute: '60p', noBreak: 66, withBreak: 75 },
  { minute: '75p (Nghỉ)', noBreak: 59, withBreak: 90 },
  { minute: '90p', noBreak: 52, withBreak: 85 },
  { minute: '105p', noBreak: 47, withBreak: 80 },
  { minute: '120p', noBreak: 43, withBreak: 76 },
];

type TrustMode = 'UNDERTRUST' | 'CALIBRATED' | 'OVERTRUST';

interface AlarmSimState {
  step: number;
  noisyFalseAlarms: number;
  noisyIgnoredReal: number;
  noisyTrust: number;
  vigilFalseAlarms: number;
  vigilRespondedReal: number;
  vigilTrust: number;
  log: string[];
}

const ALARM_EVENTS: { type: 'NOISE' | 'REAL'; label: string }[] = [
  { type: 'NOISE', label: 'Nhân viên cúi ghi sổ nhanh (1.1s)' },
  { type: 'NOISE', label: 'Chớp mắt + chỉnh kính cận' },
  { type: 'NOISE', label: 'Ngáp đơn lẻ 1 lần khi vẫn tỉnh táo' },
  { type: 'REAL', label: 'Mắt khép chậm + PERCLOS tăng 22% kéo dài' },
  { type: 'NOISE', label: 'Quay đầu nhìn màn hình phụ' },
  { type: 'NOISE', label: 'Ánh đèn phản chiếu thoáng qua' },
  { type: 'NOISE', label: 'Cúi lấy cốc nước trong 2 giây' },
  { type: 'REAL', label: 'Nhắm mắt 2.8s + đầu gật nhẹ (nguy cơ cao)' },
  { type: 'NOISE', label: 'Ngáp ngắn sau khi uống nước' },
  { type: 'REAL', label: 'PERCLOS 35% + mí mắt trĩu kéo dài' },
];

const ACADEMIC_REFERENCES = [
  {
    code: '[1]',
    citation:
      'Mackworth, N. H. (1948). The breakdown of vigilance during prolonged visual search. Quarterly Journal of Experimental Psychology, 1(1), 6–21; Warm, J. S., Parasuraman, R., & Matthews, G. (2008). Vigilance requires hard mental work and is stressful. Human Factors, 50(3), 433–441.',
    application: 'Cơ sở cho mô hình Suy giảm cảnh giác (10.1), đồng hồ trực & nhắc nghỉ linh hoạt.',
  },
  {
    code: '[2]',
    citation:
      'Yerkes, R. M., & Dodson, J. D. (1908). The relation of strength of stimulus to rapidity of habit-formation. Journal of Comparative Neurology and Psychology, 18(5), 459–482; Teigen, K. H. (1994). Yerkes–Dodson: A law for all seasons. Theory & Psychology, 4(4), 525–547.',
    application:
      'Cơ sở loại bỏ kích thích gây giật mình/ép thức (nhấp nháy, rung giật cưỡng bức), thiết kế nhịp phân cấp YELLOW/RED/GRAY/ACK tách bạch và hỗ trợ thêm cấu hình Êm dịu cho lớp học.',
  },
  {
    code: '[3]',
    citation:
      'Sendelbach, S., & Funk, M. (2013). Alarm fatigue: A patient safety concern. AACN Advanced Critical Care, 24(4), 378–386; Edworthy, J., & Hellier, E. (2006). Alarms and human behaviour: Implications for medical alarms. British Journal of Anaesthesia, 97(1), 12–17.',
    application: 'Cơ sở hội tụ đa chỉ báo, làm mượt EMA, Dwell time và cooldown chỉ cho YELLOW (không che RED).',
  },
  {
    code: '[4]',
    citation:
      'Parasuraman, R., & Riley, V. (1997). Humans and automation: Use, misuse, disuse, abuse. Human Factors, 39(2), 230–253; Lee, J. D., & See, K. A. (2004). Trust in automation: Designing for appropriate reliance. Human Factors, 46(1), 50–80.',
    application: 'Cơ sở trạng thái GRAY (Không đủ dữ liệu), tách nguồn DEMO/LIVE và thông điệp GREEN không bảo đảm an toàn tuyệt đối.',
  },
  {
    code: '[5]',
    citation:
      'Endsley, M. R. (1995). Toward a theory of situation awareness in dynamic systems. Human Factors, 37(1), 32–64.',
    application: 'Cơ sở mô hình 3 cấp nhận thức tình huống (Tri giác → Hiểu lý do → Chủ động chuẩn bị hành động bàn giao).',
  },
  {
    code: '[6]',
    citation:
      'Wickens, C. D. (2002, 2008). Multiple resources and mental workload. Theoretical Issues in Ergonomics Science, 3(2), 159–177; Human Factors, 50(3), 449–455.',
    application: 'Cơ sở mã hóa đa kênh dư thừa (màu + biểu tượng + chữ) không cạnh tranh quá mức với màn hình điều khiển chính.',
  },
  {
    code: '[7]',
    citation:
      'Wierwille, W. W., Ellsworth, L. A., Wreggit, S. S., Fairbanks, R. J., & Kirn, C. L. (1994). Research on vehicle-based driver status/performance monitoring (PERCLOS). NHTSA Technical Report DOT HS 808 247.',
    application: 'Bối cảnh nghiên cứu chỉ báo PERCLOS (lưu ý: các ngưỡng trong VIGIL chỉ là tham số bản mẫu học thuật chưa kiểm định).',
  },
];

export const PsychologyPage: React.FC = () => {
  const [showWithBreak, setShowWithBreak] = useState(true);
  const [arousal, setArousal] = useState<number>(55);
  const [taskType, setTaskType] = useState<'COMPLEX' | 'SIMPLE'>('COMPLEX');

  const yerkesData = useMemo(() => {
    const peak = taskType === 'COMPLEX' ? 52 : 68;
    const spread = taskType === 'COMPLEX' ? 25 : 30;
    const pts = [];
    for (let x = 0; x <= 100; x += 5) {
      const y = Math.round(100 * Math.exp(-Math.pow((x - peak) / spread, 2)));
      pts.push({ arousal: x, performance: Math.max(8, y) });
    }
    return pts;
  }, [taskType]);

  const currentPerformance = useMemo(() => {
    const peak = taskType === 'COMPLEX' ? 52 : 68;
    const spread = taskType === 'COMPLEX' ? 25 : 30;
    return Math.max(8, Math.round(100 * Math.exp(-Math.pow((arousal - peak) / spread, 2))));
  }, [arousal, taskType]);

  const arousalZone =
    arousal < 32
      ? {
          name: 'Hoạt hóa thấp (Buồn ngủ / Giảm cảnh giác)',
          color: 'text-amber-600 dark:text-amber-300',
          box: 'border-amber-500/40 bg-amber-500/10',
          desc: 'Trạng thái thường gặp trong ca đêm đơn điệu. Phản xạ chậm, dễ bỏ sót tín hiệu bất thường trên bảng điều khiển. VIGIL cảnh báo sớm YELLOW để người trực sắp xếp nghỉ trước khi sụp giảm [1, 2].',
        }
      : arousal <= 72
        ? {
            name: 'Hoạt hóa phù hợp (Vùng hiệu suất tối ưu minh họa)',
            color: 'text-emerald-600 dark:text-emerald-300',
            box: 'border-emerald-500/40 bg-emerald-500/10',
            desc: 'Nhân viên trực tỉnh táo, ổn định cảm xúc và giữ được nhận thức tình huống tốt. Thiết kế VIGIL ưu tiên nhắc nghỉ đúng lúc và âm báo êm dịu thay vì kích thích mạnh [2, 6].',
          }
        : {
            name: 'Hoạt hóa quá cao (Căng thẳng / Giật mình / Quá tải)',
            color: 'text-red-600 dark:text-red-300',
            box: 'border-red-500/40 bg-red-500/10',
            desc: 'Xảy ra khi vòng rung giật mạnh, còi đột ngột hoặc cảnh báo nhấp nháy gây phản xạ giật mình và thu hẹp chú ý. Vì vậy VIGIL loại bỏ nhấp nháy và chọn preset âm êm dịu làm mặc định [2, 6].',
          };

  const [sim, setSim] = useState<AlarmSimState>({
    step: 0,
    noisyFalseAlarms: 0,
    noisyIgnoredReal: 0,
    noisyTrust: 85,
    vigilFalseAlarms: 0,
    vigilRespondedReal: 0,
    vigilTrust: 85,
    log: [],
  });

  const stepAlarmSim = () => {
    setSim((prev) => {
      if (prev.step >= ALARM_EVENTS.length) return prev;
      const ev = ALARM_EVENTS[prev.step];
      const isNoise = ev.type === 'NOISE';
      const nextNoisyFalse = prev.noisyFalseAlarms + (isNoise ? 1 : 0);
      const nextNoisyTrust = Math.max(18, prev.noisyTrust - (isNoise ? 11 : -2));
      const noisyMisses = !isNoise && nextNoisyTrust < 48 ? 1 : 0;
      const nextVigilTrust = Math.min(94, prev.vigilTrust + (isNoise ? 1 : 2));
      const vigilResponds = !isNoise ? 1 : 0;
      const entry = isNoise
        ? `#${prev.step + 1} [Nhiễu minh họa] ${ev.label}: Hệ thống 1 chỉ báo BÁO NHẦM → VIGIL lọc bỏ giữ GREEN.`
        : `#${prev.step + 1} [Nguy cơ minh họa] ${ev.label}: Hệ thống cũ ${noisyMisses ? 'BỊ NGƯỜI TRỰC BỎ QUA (habituation)' : 'phản hồi chậm'} → VIGIL giải thích rõ lý do.`;

      return {
        step: prev.step + 1,
        noisyFalseAlarms: nextNoisyFalse,
        noisyIgnoredReal: prev.noisyIgnoredReal + noisyMisses,
        noisyTrust: nextNoisyTrust,
        vigilFalseAlarms: prev.vigilFalseAlarms,
        vigilRespondedReal: prev.vigilRespondedReal + vigilResponds,
        vigilTrust: nextVigilTrust,
        log: [entry, ...prev.log],
      };
    });
  };

  const runAllAlarmSim = () => {
    let cur: AlarmSimState = {
      step: 0,
      noisyFalseAlarms: 0,
      noisyIgnoredReal: 0,
      noisyTrust: 85,
      vigilFalseAlarms: 0,
      vigilRespondedReal: 0,
      vigilTrust: 85,
      log: [],
    };
    ALARM_EVENTS.forEach((ev, idx) => {
      const isNoise = ev.type === 'NOISE';
      const nextNoisyTrust = Math.max(18, cur.noisyTrust - (isNoise ? 11 : -2));
      const noisyMisses = !isNoise && nextNoisyTrust < 48 ? 1 : 0;
      const entry = isNoise
        ? `#${idx + 1} [Nhiễu minh họa] ${ev.label}: Hệ thống 1 chỉ báo BÁO NHẦM → VIGIL lọc bỏ giữ GREEN.`
        : `#${idx + 1} [Nguy cơ minh họa] ${ev.label}: Hệ thống cũ ${noisyMisses ? 'BỊ BỎ QUA (Alarm Fatigue)' : 'phản hồi chậm'} → VIGIL giải thích rõ & hỗ trợ kịp thời.`;
      cur = {
        step: idx + 1,
        noisyFalseAlarms: cur.noisyFalseAlarms + (isNoise ? 1 : 0),
        noisyIgnoredReal: cur.noisyIgnoredReal + noisyMisses,
        noisyTrust: nextNoisyTrust,
        vigilFalseAlarms: 0,
        vigilRespondedReal: cur.vigilRespondedReal + (!isNoise ? 1 : 0),
        vigilTrust: Math.min(94, cur.vigilTrust + (isNoise ? 1 : 2)),
        log: [entry, ...cur.log],
      };
    });
    setSim(cur);
  };

  const resetAlarmSim = () =>
    setSim({
      step: 0,
      noisyFalseAlarms: 0,
      noisyIgnoredReal: 0,
      noisyTrust: 85,
      vigilFalseAlarms: 0,
      vigilRespondedReal: 0,
      vigilTrust: 85,
      log: [],
    });

  const [trustMode, setTrustMode] = useState<TrustMode>('CALIBRATED');
  const [saLevel, setSaLevel] = useState<1 | 2 | 3>(1);
  const [sensoryStyle, setSensoryStyle] = useState<'VIGIL' | 'INTRUSIVE'>('VIGIL');

  return (
    <div className="space-y-6">
      {/* Intro academic disclaimer */}
      <div className="vigil-card p-5 ">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Brain className="h-5 w-5 text-cyan-500" aria-hidden="true" />
            <h2 className="text-base font-bold">
              Nền tảng Tâm lý học Ứng dụng trong thiết kế VIGIL (ED3280)
            </h2>
          </div>
          <span className="rounded bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
            Mọi đường cong, tỷ lệ % &amp; mô phỏng dưới đây là MINH HỌA LÝ THUYẾT — KHÔNG phải kết quả thực nghiệm của VIGIL
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
          Mỗi mô hình bên dưới gắn trực tiếp với nguồn trích dẫn học thuật [1]–[7] cuối trang và
          quyết định thiết kế cụ thể trong giao diện, máy trạng thái và quy trình bàn giao của VIGIL.
        </p>
      </div>

      {/* 10.1 Vigilance Decrement & 10.2 Yerkes-Dodson */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* 10.1 Vigilance Decrement */}
        <div className="vigil-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                10.1 · Suy giảm cảnh giác [1]
              </span>
              <h3 className="text-base font-bold">
                Vigilance Decrement trong ca trực đơn điệu (Đường cong minh họa)
              </h3>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={showWithBreak}
                onChange={(e) => setShowWithBreak(e.target.checked)}
                className="accent-emerald-500"
              />
              So sánh minh họa có nghỉ ngắn
            </label>
          </div>

          <div className="h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={VIGILANCE_DATA} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="minute" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis domain={[30, 100]} tick={{ fontSize: 12, fill: '#94A3B8' }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="noBreak"
                  name="Trực liên tục không nghỉ (Minh họa lý thuyết)"
                  stroke="#EF4444"
                  strokeWidth={2.2}
                  isAnimationActive={false}
                />
                {showWithBreak && (
                  <Line
                    type="monotone"
                    dataKey="withBreak"
                    name="Có nghỉ phục hồi đúng lúc (Minh họa lý thuyết)"
                    stroke="#84B99B"
                    strokeWidth={2.2}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 text-xs leading-relaxed text-[var(--vigil-text-muted)] space-y-1">
            <p>
              <strong className="text-[var(--vigil-text)]">Định nghĩa &amp; nguồn [1]:</strong> Theo
              Mackworth (1948) và Warm, Parasuraman &amp; Matthews (2008), hiệu suất phát hiện tín
              hiệu hiếm giảm dần khi giám sát đơn điệu kéo dài do cạn kiệt tài nguyên chú ý, ngay cả
              khi chưa ngủ gật.
            </p>
            <p>
              <strong className="text-[var(--vigil-text)]">Quyết định thiết kế VIGIL:</strong> Tách
              đồng hồ hoạt động liên tục và đồng hồ từ lần nghỉ phục hồi đã xác nhận, kèm lịch nghỉ
              cấu hình linh hoạt và cảnh báo sớm YELLOW. <em>(Số % trên đồ thị chỉ để minh họa xu hướng,
              không phải đo thực nghiệm trên VIGIL.)</em>
            </p>
          </div>
        </div>

        {/* 10.2 Yerkes-Dodson */}
        <div className="vigil-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                10.2 · Quy luật Yerkes–Dodson [2]
              </span>
              <h3 className="text-base font-bold">Đường cong chữ U ngược minh họa tương tác</h3>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] p-0.5 text-xs">
              <button
                type="button"
                aria-pressed={taskType === 'COMPLEX'}
                onClick={() => setTaskType('COMPLEX')}
                className={`rounded px-2 py-1 font-semibold ${
                  taskType === 'COMPLEX'
                    ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                    : 'text-[var(--vigil-text-muted)]'
                }`}
              >
                Giám sát phức tạp
              </button>
              <button
                type="button"
                aria-pressed={taskType === 'SIMPLE'}
                onClick={() => setTaskType('SIMPLE')}
                className={`rounded px-2 py-1 font-semibold ${
                  taskType === 'SIMPLE'
                    ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                    : 'text-[var(--vigil-text-muted)]'
                }`}
              >
                Nhiệm vụ đơn giản
              </button>
            </div>
          </div>

          <div className="h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yerkesData} margin={{ top: 12, right: 16, left: -12, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis
                  dataKey="arousal"
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fontSize: 12, fill: '#94A3B8' }}
                  label={{
                    value: 'Mức hoạt hóa (Arousal – thang minh họa)',
                    position: 'insideBottom',
                    offset: -14,
                    fontSize: 12,
                    fill: '#94A3B8',
                  }}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fontSize: 12, fill: '#94A3B8' }}
                  unit="%"
                />
                <ReferenceLine x={32} stroke="#F59E0B" strokeDasharray="4 4" />
                <ReferenceLine x={72} stroke="#EF4444" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="performance"
                  name="Hiệu suất minh họa"
                  stroke="#8FBAD6"
                  fill="rgba(34,211,238,0.16)"
                  strokeWidth={2.2}
                  isAnimationActive={false}
                />
                <ReferenceDot
                  x={arousal}
                  y={currentPerformance}
                  r={6}
                  fill="#BD1933"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Điều chỉnh mức hoạt hóa minh họa:</span>
              <span className="font-mono-tabular text-cyan-600 dark:text-cyan-400">
                Hoạt hóa: {arousal}/100 · Hiệu suất minh họa: {currentPerformance}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={arousal}
              onChange={(e) => setArousal(Number(e.target.value))}
              aria-label="Thanh trượt mức hoạt hóa minh họa Yerkes-Dodson"
              className="w-full accent-cyan-500"
            />
            <div className={`rounded-lg border p-3 text-xs ${arousalZone.box}`}>
              <div className={`font-bold ${arousalZone.color}`}>{arousalZone.name}</div>
              <p className="mt-1 leading-relaxed text-[var(--vigil-text)]">{arousalZone.desc}</p>
            </div>
            <p className="text-[0.75rem] italic text-[var(--vigil-text-muted)]">
              Nguồn [2]: Yerkes &amp; Dodson (1908); Teigen (1994). Đường cong &amp; tỷ lệ % trên
              chỉ là mô hình minh họa khái niệm, không phải dữ liệu đo thực nghiệm của VIGIL.
            </p>
          </div>
        </div>
      </div>

      {/* 10.3 Alarm Fatigue Comparison Simulator (Explicitly labeled as illustrative simulation!) */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
              10.3 · Mệt mỏi cảnh báo (Alarm Fatigue) [3]
            </span>
            <h3 className="text-base font-bold">
              Mô phỏng minh họa (kịch bản giả định 10 sự kiện): 1 chỉ báo vs. Đa chỉ báo lọc nhiễu
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={stepAlarmSim}
              disabled={sim.step >= ALARM_EVENTS.length}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-40 dark:bg-cyan-500 dark:text-slate-950"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Sự kiện kế tiếp ({sim.step}/{ALARM_EVENTS.length})
            </button>
            <button
              type="button"
              onClick={runAllAlarmSim}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
            >
              Chạy đủ 10 sự kiện minh họa
            </button>
            <button
              type="button"
              onClick={resetAlarmSim}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] px-3 py-1.5 text-xs font-medium hover:bg-slate-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Đặt lại
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-red-500/35 bg-red-500/8 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-red-700 dark:text-red-300">
              <span>Mô phỏng: Hệ thống báo động 1 chỉ báo (không lọc nhiễu)</span>
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono-tabular">
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Báo nhầm (mô phỏng)</div>
                <div className="text-lg font-bold text-red-500">{sim.noisyFalseAlarms}</div>
              </div>
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Bị lờ (mô phỏng)</div>
                <div className="text-lg font-bold text-amber-500">{sim.noisyIgnoredReal}</div>
              </div>
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Tin cậy minh họa</div>
                <div className="text-lg font-bold">{sim.noisyTrust}%</div>
              </div>
            </div>
            <p className="text-[var(--vigil-text-muted)]">
              Theo Sendelbach &amp; Funk (2013) và Edworthy &amp; Hellier (2006) [3], báo nhầm dồn
              dập gây quen lờ cảnh báo (habituation) và tăng nguy cơ bỏ sót cảnh báo thật.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-300">
              <span>Mô phỏng: Nguyên lý thiết kế VIGIL (Đa chỉ báo &amp; giải thích)</span>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono-tabular">
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Báo nhầm (mô phỏng)</div>
                <div className="text-lg font-bold text-emerald-500">{sim.vigilFalseAlarms}</div>
              </div>
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Phản hồi (mô phỏng)</div>
                <div className="text-lg font-bold text-cyan-500">{sim.vigilRespondedReal}</div>
              </div>
              <div className="rounded bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Tin cậy minh họa</div>
                <div className="text-lg font-bold">{sim.vigilTrust}%</div>
              </div>
            </div>
            <p className="text-[var(--vigil-text-muted)]">
              <em>Lưu ý minh bạch:</em> Các con số 0 báo nhầm / {sim.vigilTrust}% là kết quả của mô
              hình mô phỏng kịch bản dạy học — <strong>không phải</strong> tỷ lệ sai số đo thực tế
              của VIGIL trong phòng trực.
            </p>
          </div>
        </div>

        {sim.log.length > 0 && (
          <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 space-y-1 text-xs">
            {sim.log.map((line, i) => (
              <div key={i} className="text-[var(--vigil-text-muted)]">
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 10.4 Automation Trust + 10.5 Situational Awareness + 10.6 Sensory Channels */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* 10.4 Trust in Automation */}
        <div className="vigil-card p-5 space-y-3.5">
          <div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
              10.4 · Tin cậy vào tự động hóa [4]
            </span>
            <h3 className="text-sm font-bold mt-0.5">Hiệu chỉnh niềm tin (Calibrated Trust)</h3>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {(
              [
                ['UNDERTRUST', 'Thiếu tin cậy'],
                ['CALIBRATED', 'Tin cậy phù hợp'],
                ['OVERTRUST', 'Quá tin cậy'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={trustMode === key}
                onClick={() => setTrustMode(key)}
                className={`rounded-lg border px-2 py-2 font-semibold ${
                  trustMode === key
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 pt-2.5 pb-2">
            <svg viewBox="0 0 220 76" className="mx-auto h-16 w-48" aria-hidden="true">
              <path d="M 22 66 A 88 88 0 0 1 78 16" fill="none" stroke="#F59E0B" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'UNDERTRUST' ? 1 : 0.3} />
              <path d="M 84 14 A 88 88 0 0 1 136 14" fill="none" stroke="#84B99B" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'CALIBRATED' ? 1 : 0.3} />
              <path d="M 142 16 A 88 88 0 0 1 198 66" fill="none" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'OVERTRUST' ? 1 : 0.3} />
              <g transform={`rotate(${trustMode === 'UNDERTRUST' ? -52 : trustMode === 'CALIBRATED' ? 0 : 52}, 110, 66)`}>
                <line x1="110" y1="66" x2="110" y2="22" stroke="#8FBAD6" strokeWidth="3" strokeLinecap="round" />
                <circle cx="110" cy="66" r="5" fill="#8FBAD6" />
              </g>
            </svg>
          </div>

          <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3.5 text-xs space-y-2 leading-relaxed">
            {trustMode === 'UNDERTRUST' && (
              <>
                <div className="font-bold text-amber-600 dark:text-amber-300">
                  Thiếu tin cậy (Disuse [4])
                </div>
                <p className="text-[var(--vigil-text-muted)]">
                  Xảy ra khi hệ thống báo nhầm liên tục hoặc hoạt động như &ldquo;hộp đen&rdquo;,
                  khiến người trực tắt bỏ công cụ (Parasuraman &amp; Riley, 1997).
                </p>
              </>
            )}
            {trustMode === 'CALIBRATED' && (
              <>
                <div className="font-bold text-emerald-600 dark:text-emerald-300">
                  Tin cậy phù hợp (Calibrated Trust [4])
                </div>
                <p className="text-[var(--vigil-text-muted)]">
                  Theo Lee &amp; See (2004), niềm tin cần tương xứng với năng lực thật của hệ thống:
                  VIGIL giải thích lý do, tách nguồn DEMO/LIVE, hiển thị GRAY khi thiếu dữ liệu và
                  không đồng nhất độ tin cậy điểm mặt với accuracy ngủ gật.
                </p>
              </>
            )}
            {trustMode === 'OVERTRUST' && (
              <>
                <div className="font-bold text-red-600 dark:text-red-300">
                  Quá tin cậy (Complacency / Misuse [4])
                </div>
                <p className="text-[var(--vigil-text-muted)]">
                  Nếu camera bị che mà vẫn hiện đèn xanh, người trực dễ chủ quan. Do đó VIGIL bắt
                  buộc chuyển <strong>GRAY – KHÔNG ĐỦ DỮ LIỆU</strong> và GREEN không bao giờ khẳng
                  định an toàn tuyệt đối.
                </p>
              </>
            )}
          </div>
        </div>

        {/* 10.5 Situational Awareness (Honest SA-3 without claiming unverified multi-minute prediction!) */}
        <div className="vigil-card p-5 space-y-3.5">
          <div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
              10.5 · Nhận thức tình huống (Endsley, 1995) [5]
            </span>
            <h3 className="text-sm font-bold mt-0.5">Mô hình 3 cấp (Situational Awareness)</h3>
          </div>

          <div className="space-y-2">
            {(
              [
                {
                  level: 1 as const,
                  title: 'Cấp 1: Tri giác (Perception)',
                  vigil:
                    'Hiển thị rõ hai đồng hồ trực/phục hồi, trạng thái camera/độ mới mẫu và diễn biến EAR/MAR/PERCLOS (kèm khoảng mất dữ liệu).',
                  action: 'Nhận biết nhanh dữ liệu đang có hay đang thiếu (GRAY).',
                },
                {
                  level: 2 as const,
                  title: 'Cấp 2: Hiểu (Comprehension)',
                  vigil:
                    'Giải thích trực tiếp tối đa 2–3 lý do hội tụ vì sao chuyển YELLOW/RED thay vì chỉ hiển thị chấm màu mơ hồ như V1.',
                  action: 'Hiểu rõ dấu hiệu mệt đang hội tụ hay chỉ là 1 tín hiệu nhiễu đơn lẻ.',
                },
                {
                  level: 3 as const,
                  title: 'Cấp 3: Dự phóng hành động (Projection – do con người đánh giá)',
                  vigil:
                    'Cung cấp xu hướng trực quan hiện thời và mốc lịch nghỉ để người trực chủ động sắp xếp bàn giao sớm trước khi kiệt sức. (Lưu ý: VIGIL hiện KHÔNG có mô hình AI dự báo nguy cơ trước nhiều phút và chưa kiểm chứng khả năng dự báo.)',
                  action:
                    'Chuyển hóa nhận thức thành quy trình bàn giao 4/4 hạng mục và nghỉ phục hồi có đánh giá lại.',
                },
              ]
            ).map((item) => (
              <button
                key={item.level}
                type="button"
                aria-expanded={saLevel === item.level}
                onClick={() => setSaLevel(item.level)}
                className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                  saLevel === item.level
                    ? 'border-cyan-500 bg-cyan-500/12'
                    : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                    {item.title}
                  </span>
                  <span className="font-mono-tabular text-[0.75rem] text-cyan-600 dark:text-cyan-400">
                    SA-{item.level}
                  </span>
                </div>
                {saLevel === item.level && (
                  <div className="mt-2 space-y-1 text-[var(--vigil-text-muted)]">
                    <p>
                      <strong className="text-[var(--vigil-text)]">Trong VIGIL:</strong> {item.vigil}
                    </p>
                    <p>
                      <strong className="text-[var(--vigil-text)]">Hành động:</strong> {item.action}
                    </p>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* 10.6 Sensory Channels & Attention (100% Unified with actual audio configuration!) */}
        <div className="vigil-card p-5 space-y-3.5">
          <div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
              10.6 · Kênh cảm giác &amp; Chú ý (Wickens) [6]
            </span>
            <h3 className="text-sm font-bold mt-0.5">Phân bổ kênh tín hiệu không cạnh tranh quá mức</h3>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              type="button"
              aria-pressed={sensoryStyle === 'VIGIL'}
              onClick={() => setSensoryStyle('VIGIL')}
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                sensoryStyle === 'VIGIL'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
              }`}
            >
              Thiết kế VIGIL
            </button>
            <button
              type="button"
              aria-pressed={sensoryStyle === 'INTRUSIVE'}
              onClick={() => setSensoryStyle('INTRUSIVE')}
              className={`rounded-lg border px-2.5 py-2 font-semibold ${
                sensoryStyle === 'INTRUSIVE'
                  ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                  : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
              }`}
            >
              Thiết kế gây nhiễu
            </button>
          </div>

          {sensoryStyle === 'VIGIL' ? (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/8 p-3.5 text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Dễ nhận biết · Không chiếm dụng chú ý chính [6]
              </div>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--vigil-text-muted)]">
                <li>
                  <strong className="text-[var(--vigil-text)]">Mã hóa đa kênh dư thừa:</strong> màu
                  sắc + biểu tượng hình học + chữ rõ nghĩa (hỗ trợ cả người rối loạn sắc giác).
                </li>
                <li>
                  <strong className="text-[var(--vigil-text)]">Ổn định, không nhấp nháy:</strong>{' '}
                  tránh kéo giật ánh mắt khỏi màn hình điều khiển chính.
                </li>
                <li>
                  <strong className="text-[var(--vigil-text)]">Bộ âm mô phỏng bảng điều khiển công nghiệp (thống nhất với Cài đặt):</strong>{' '}
                  khi người dùng chủ động bật âm, mặc định dùng bộ 4 tệp WAV tự tổng hợp cho bản mẫu
                  VIGIL (YELLOW: 2 xung 800Hz chống lặp 20s; RED: 6 xung 620/950Hz lặp có khoảng
                  nghỉ; GRAY: tín hiệu thiết bị ngắn 480/390Hz; ACK: xác nhận ngắn 780/1040Hz; mức
                  master gain khởi đầu 0,35 / 35%), kèm tùy chọn profile <strong>Êm dịu cho lớp học</strong>{' '}
                  và nút <strong>Tắt tiếng</strong> tách bạch hoàn toàn khỏi ACK và trạng thái nguy
                  cơ. Đây là âm mô phỏng tự tổng hợp cho học phần ED3280 — không phải bản ghi nhà
                  máy, không gắn nhãn chứng nhận IEC/ISA/SCADA và không thay thế kiểm định khả dụng.
                </li>
              </ul>
            </div>
          ) : (
            <div className="rounded-lg border border-red-500/35 bg-red-500/8 p-3.5 text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300">
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Xung đột tài nguyên chú ý (Không sử dụng)
              </div>
              <ul className="space-y-1.5 list-disc pl-4 text-[var(--vigil-text-muted)]">
                <li>Đèn đỏ nhấp nháy liên tục gây mỏi mắt và che lấp thông số điều khiển chính.</li>
                <li>Còi báo đột ngột hoặc vòng rung giật mạnh gây phản xạ giật mình và tăng lỗi thao tác.</li>
                <li>Phụ thuộc duy nhất vào màu sắc khiến người khó phân biệt màu dễ hiểu nhầm.</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Scholarly Citations & References Section (Section 6) */}
      <div className="vigil-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-cyan-500" aria-hidden="true" />
          <h3 className="text-sm font-bold">
            Nguồn tài liệu tham khảo cho định nghĩa, nhận định và quyết định thiết kế
          </h3>
        </div>
        <div className="space-y-2.5 text-xs">
          {ACADEMIC_REFERENCES.map((ref) => (
            <div
              key={ref.code}
              className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 space-y-1"
            >
              <div className="font-medium text-[var(--vigil-text)]">
                <span className="font-mono-tabular font-bold text-cyan-700 dark:text-cyan-300 mr-1.5">
                  {ref.code}
                </span>
                {ref.citation}
              </div>
              <div className="text-[var(--vigil-text-muted)]">
                <strong>Liên hệ thiết kế VIGIL:</strong> {ref.application}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
