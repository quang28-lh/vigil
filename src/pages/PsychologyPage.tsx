import React, { useMemo, useState } from 'react';
import { Check, Play, RotateCcw, X } from 'lucide-react';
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
import { Disclosure } from '../components/common/Disclosure';
import { TabPanel, Tabs } from '../components/common/Tabs';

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
  },
  {
    code: '[2]',
    citation:
      'Yerkes, R. M., & Dodson, J. D. (1908). The relation of strength of stimulus to rapidity of habit-formation. Journal of Comparative Neurology and Psychology, 18(5), 459–482; Teigen, K. H. (1994). Yerkes–Dodson: A law for all seasons. Theory & Psychology, 4(4), 525–547.',
  },
  {
    code: '[3]',
    citation:
      'Sendelbach, S., & Funk, M. (2013). Alarm fatigue: A patient safety concern. AACN Advanced Critical Care, 24(4), 378–386; Edworthy, J., & Hellier, E. (2006). Alarms and human behaviour: Implications for medical alarms. British Journal of Anaesthesia, 97(1), 12–17.',
  },
  {
    code: '[4]',
    citation:
      'Parasuraman, R., & Riley, V. (1997). Humans and automation: Use, misuse, disuse, abuse. Human Factors, 39(2), 230–253; Lee, J. D., & See, K. A. (2004). Trust in automation: Designing for appropriate reliance. Human Factors, 46(1), 50–80.',
  },
  {
    code: '[5]',
    citation:
      'Endsley, M. R. (1995). Toward a theory of situation awareness in dynamic systems. Human Factors, 37(1), 32–64.',
  },
  {
    code: '[6]',
    citation:
      'Wickens, C. D. (2002, 2008). Multiple resources and mental workload. Theoretical Issues in Ergonomics Science, 3(2), 159–177; Human Factors, 50(3), 449–455.',
  },
  {
    code: '[7]',
    citation:
      'Wierwille, W. W., Ellsworth, L. A., Wreggit, S. S., Fairbanks, R. J., & Kirn, C. L. (1994). Research on vehicle-based driver status/performance monitoring (PERCLOS). NHTSA Technical Report DOT HS 808 247.',
  },
];

const MODELS = [
  {
    id: 'vigilance',
    label: 'Suy giảm cảnh giác',
    idea: 'Canh màn hình càng lâu, càng dễ bỏ sót.',
    design: 'hai đồng hồ trực riêng, nhắc nghỉ theo lịch.',
    source: '[1]',
  },
  {
    id: 'yerkes',
    label: 'Yerkes–Dodson',
    idea: 'Quá buồn ngủ hay quá căng thẳng đều làm kém đi.',
    design: 'không rung, không nhấp nháy để ép thức.',
    source: '[2]',
  },
  {
    id: 'alarm',
    label: 'Mệt mỏi cảnh báo',
    idea: 'Báo nhầm nhiều, người trực sẽ lờ cả báo thật.',
    design: 'chờ nhiều chỉ báo cùng bất thường rồi mới báo.',
    source: '[3]',
  },
  {
    id: 'trust',
    label: 'Tin vào máy',
    idea: 'Chỉ nên tin máy đúng bằng khả năng của nó.',
    design: 'luôn nêu lý do; thiếu dữ liệu thì hiện GRAY.',
    source: '[4]',
  },
  {
    id: 'awareness',
    label: 'Nhận thức tình huống',
    idea: 'Thấy, hiểu, rồi mới hành động đúng.',
    design: 'mỗi cảnh báo có trạng thái, lý do và nút hành động.',
    source: '[5]',
  },
  {
    id: 'channels',
    label: 'Kênh chú ý',
    idea: 'Cảnh báo phải dễ thấy mà không giành mất sự chú ý.',
    design: 'màu, biểu tượng và chữ luôn đi cùng nhau.',
    source: '[6]',
  },
] as const;

type ModelId = (typeof MODELS)[number]['id'];

const TRUST_TEXT: Record<TrustMode, string> = {
  UNDERTRUST: 'Báo nhầm liên tục hoặc không giải thích khiến người trực tắt bỏ công cụ.',
  CALIBRATED: 'Người trực biết máy đo được gì, không đo được gì và nguồn dữ liệu từ đâu.',
  OVERTRUST: 'Camera bị che mà vẫn báo xanh thì dễ chủ quan. VIGIL chuyển sang GRAY.',
};

const SA_STEPS = [
  { title: 'Thấy', text: 'Thời gian trực, chỉ báo mắt, và cả lúc mất dữ liệu.' },
  { title: 'Hiểu', text: 'Hai, ba lý do vì sao chuyển YELLOW hoặc RED.' },
  { title: 'Tính trước', text: 'Mốc nghỉ kế tiếp để sắp xếp bàn giao. VIGIL không tự dự báo cơn buồn ngủ.' },
];

const CHANNELS: Record<'VIGIL' | 'INTRUSIVE', [string, string][]> = {
  VIGIL: [
    ['Nhiều kênh', 'Màu, biểu tượng và chữ, nên người khó phân biệt màu vẫn hiểu.'],
    ['Ổn định', 'Không nhấp nháy, không kéo mắt khỏi màn hình chính.'],
    ['Âm riêng từng mức', 'Bốn âm tự tổng hợp, không phải âm chứng nhận công nghiệp.'],
  ],
  INTRUSIVE: [
    ['Đèn nhấp nháy', 'Gây mỏi mắt, che mất thông số chính.'],
    ['Còi, rung đột ngột', 'Gây giật mình, tăng thao tác sai.'],
    ['Chỉ dùng màu', 'Người khó phân biệt màu dễ hiểu nhầm.'],
  ],
};

interface ChoiceRowProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: readonly (readonly [T, string])[];
}

function ChoiceRow<T extends string>({ value, onChange, options }: ChoiceRowProps<T>) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--vigil-border)] p-1">
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-11 rounded-md px-3.5 text-sm font-semibold ${
            value === key
              ? 'bg-[var(--vigil-text)] text-[var(--vigil-bg)]'
              : 'text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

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
          name: 'Quá thấp: buồn ngủ',
          color: 'text-amber-600 dark:text-amber-300',
          box: 'border-amber-500/40 bg-amber-500/10',
          desc: 'Phản xạ chậm, dễ bỏ sót tín hiệu. VIGIL báo YELLOW sớm để kịp nghỉ.',
        }
      : arousal <= 72
        ? {
            name: 'Vừa phải: tỉnh táo',
            color: 'text-emerald-600 dark:text-emerald-300',
            box: 'border-emerald-500/40 bg-emerald-500/10',
            desc: 'Nắm được tình huống. VIGIL chỉ nhắc nghỉ đúng lúc.',
          }
        : {
            name: 'Quá cao: căng thẳng',
            color: 'text-red-600 dark:text-red-300',
            box: 'border-red-500/40 bg-red-500/10',
            desc: 'Giật mình, chú ý bị thu hẹp. Vì vậy VIGIL không rung, không nhấp nháy.',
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
        ? `#${prev.step + 1} ${ev.label}: 1 chỉ báo: báo nhầm · VIGIL: lọc bỏ`
        : `#${prev.step + 1} ${ev.label}: 1 chỉ báo: ${noisyMisses ? 'bị bỏ qua' : 'phản hồi chậm'} · VIGIL: báo kèm lý do`;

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
        ? `#${idx + 1} ${ev.label}: 1 chỉ báo: báo nhầm · VIGIL: lọc bỏ`
        : `#${idx + 1} ${ev.label}: 1 chỉ báo: ${noisyMisses ? 'bị bỏ qua' : 'phản hồi chậm'} · VIGIL: báo kèm lý do`;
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
  const [sensoryStyle, setSensoryStyle] = useState<'VIGIL' | 'INTRUSIVE'>('VIGIL');
  const [model, setModel] = useState<ModelId>('vigilance');
  const current = MODELS.find((m) => m.id === model) ?? MODELS[0];
  const trust = TRUST_TEXT[trustMode];

  return (
    <div className="space-y-5">
      <Tabs label="Sáu mô hình tâm lý học" idPrefix="psy" items={MODELS} value={model} onChange={setModel} />

      <TabPanel key={model} idPrefix="psy" id={model} active className="vigil-card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="max-w-[60ch]">
            <h2 className="vigil-display text-2xl font-semibold leading-tight">{current.idea}</h2>
            <p className="mt-2 text-sm text-[var(--vigil-text-muted)]">
              <strong className="text-[var(--vigil-text)]">Trong VIGIL:</strong> {current.design}
            </p>
          </div>
          <span className="text-xs text-[var(--vigil-text-muted)]">
            {current.source} · Minh họa lý thuyết
          </span>
        </div>

        {model === 'vigilance' && (
          <div className="space-y-3">
          <div className="h-[260px] w-full">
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
                  name="Không nghỉ"
                  stroke="#94A3B8"
                  strokeDasharray="6 4"
                  strokeWidth={2.2}
                  isAnimationActive={false}
                />
                {showWithBreak && (
                  <Line
                    type="monotone"
                    dataKey="withBreak"
                    name="Có nghỉ"
                    stroke="#84B99B"
                    strokeWidth={2.2}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={showWithBreak}
                onChange={(e) => setShowWithBreak(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              So với khi có nghỉ
            </label>
          </div>
        )}

        {model === 'yerkes' && (
          <div className="space-y-4">
          <div className="h-[260px] w-full">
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
                    value: 'Mức hoạt hóa',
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
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[55ch] text-sm" aria-live="polite">
                <div className={`font-bold ${arousalZone.color}`}>{arousalZone.name}</div>
                <p className="mt-0.5 text-[var(--vigil-text-muted)]">{arousalZone.desc}</p>
              </div>
              <ChoiceRow
                value={taskType}
                onChange={setTaskType}
                options={[
                  ['COMPLEX', 'Việc phức tạp'],
                  ['SIMPLE', 'Việc đơn giản'],
                ]}
              />
            </div>
          </div>
        )}

        {model === 'alarm' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full !min-w-0 text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--vigil-border)] text-xs text-[var(--vigil-text-muted)]">
                    <th className="py-2 pr-3 font-semibold">10 sự kiện</th>
                    <th className="py-2 pr-3 font-semibold">Báo nhầm</th>
                    <th className="py-2 pr-3 font-semibold">Bị bỏ qua</th>
                    <th className="py-2 font-semibold">Tin cậy</th>
                  </tr>
                </thead>
                <tbody className="vigil-display text-2xl font-semibold">
                  <tr className="border-b border-[var(--vigil-border-subtle)]">
                    <th className="py-3 pr-3 font-sans text-sm font-semibold">1 chỉ báo</th>
                    <td className="py-3 pr-3">{sim.noisyFalseAlarms}</td>
                    <td className="py-3 pr-3">{sim.noisyIgnoredReal}</td>
                    <td className="py-3">{sim.noisyTrust}%</td>
                  </tr>
                  <tr>
                    <th className="py-3 pr-3 font-sans text-sm font-semibold">Nhiều chỉ báo</th>
                    <td className="py-3 pr-3">{sim.vigilFalseAlarms}</td>
                    <td className="py-3 pr-3">0</td>
                    <td className="py-3">{sim.vigilTrust}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runAllAlarmSim}
                className="vigil-btn-primary inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Chạy mô phỏng
              </button>
              <button
                type="button"
                onClick={stepAlarmSim}
                disabled={sim.step >= ALARM_EVENTS.length}
                className="vigil-btn-quiet inline-flex h-11 items-center rounded-lg px-4 text-sm font-semibold disabled:opacity-45"
              >
                Từng bước ({sim.step}/{ALARM_EVENTS.length})
              </button>
              {sim.step > 0 && (
                <button
                  type="button"
                  onClick={resetAlarmSim}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Đặt lại
                </button>
              )}
            </div>
            <p className="text-xs text-[var(--vigil-text-muted)]">
              Kịch bản giả định, không phải sai số đo được của VIGIL.
            </p>
            {sim.log.length > 0 && (
              <ol className="max-h-40 space-y-1 overflow-y-auto text-sm text-[var(--vigil-text-muted)]">
                {sim.log.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            )}
          </div>
        )}

        {model === 'trust' && (
          <div className="flex flex-col items-center gap-4 text-center">
            <svg viewBox="0 0 220 76" className="mx-auto h-28 w-full max-w-xs" aria-hidden="true">
              <path d="M 22 66 A 88 88 0 0 1 78 16" fill="none" stroke="#F59E0B" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'UNDERTRUST' ? 1 : 0.3} />
              <path d="M 84 14 A 88 88 0 0 1 136 14" fill="none" stroke="#84B99B" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'CALIBRATED' ? 1 : 0.3} />
              <path d="M 142 16 A 88 88 0 0 1 198 66" fill="none" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" opacity={trustMode === 'OVERTRUST' ? 1 : 0.3} />
              <g transform={`rotate(${trustMode === 'UNDERTRUST' ? -52 : trustMode === 'CALIBRATED' ? 0 : 52}, 110, 66)`}>
                <line x1="110" y1="66" x2="110" y2="22" stroke="#8FBAD6" strokeWidth="3" strokeLinecap="round" />
                <circle cx="110" cy="66" r="5" fill="#8FBAD6" />
              </g>
            </svg>
            <ChoiceRow
              value={trustMode}
              onChange={setTrustMode}
              options={[
                ['UNDERTRUST', 'Quá ít'],
                ['CALIBRATED', 'Vừa đủ'],
                ['OVERTRUST', 'Quá nhiều'],
              ]}
            />
            <p className="max-w-[50ch] text-sm" aria-live="polite">
              {trust}
            </p>
          </div>
        )}

        {model === 'awareness' && (
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SA_STEPS.map((step, i) => (
              <li key={step.title} className="vigil-card-elevated p-4">
                <div className="vigil-display text-3xl font-semibold text-[var(--vigil-text-muted)]">{i + 1}</div>
                <h3 className="mt-1 text-base font-bold">{step.title}</h3>
                <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">{step.text}</p>
              </li>
            ))}
          </ol>
        )}

        {model === 'channels' && (
          <div className="space-y-4">
            <ChoiceRow
              value={sensoryStyle}
              onChange={setSensoryStyle}
              options={[
                ['VIGIL', 'Cách VIGIL làm'],
                ['INTRUSIVE', 'Cách gây nhiễu'],
              ]}
            />
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-live="polite">
              {CHANNELS[sensoryStyle].map(([title, text]) => (
                <li key={title} className="vigil-card-elevated p-4">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    {sensoryStyle === 'VIGIL' ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                    )}
                    {title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </TabPanel>

      <Disclosure title="Tài liệu tham khảo" hint={`${ACADEMIC_REFERENCES.length} mục`}>
        <ol className="max-w-[80ch] space-y-3 text-sm">
          {ACADEMIC_REFERENCES.map((ref) => (
            <li key={ref.code}>
              <span className="mr-1.5 font-semibold">{ref.code}</span>
              {ref.citation}
            </li>
          ))}
        </ol>
      </Disclosure>
    </div>
  );
};
