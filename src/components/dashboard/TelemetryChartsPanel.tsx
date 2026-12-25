import React, { useMemo } from 'react';
import { Activity, AlertCircle } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PrototypeThresholds, TelemetryPoint } from '../../types/vigil';
import { ProvenanceBadge } from '../common/ProvenanceBadge';

interface TelemetryChartsPanelProps {
  telemetryHistory: TelemetryPoint[];
  thresholds: PrototypeThresholds;
  baselineEar: number | null;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | null;
    payload?: TelemetryPoint;
  }>;
  label?: string;
  unit: string;
}

const SynchronizedTooltip: React.FC<ChartTooltipProps> = ({ active, payload, label, unit }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const provenanceLabel =
    point.provenance === 'DEMO'
      ? 'MÔ PHỎNG (DEMO)'
      : point.provenance === 'LIVE_PROTOTYPE'
        ? 'CAMERA TRỰC TIẾP (BẢN MẪU)'
        : 'NGƯỜI DÙNG NHẬP';

  return (
    <div className="rounded-lg border border-slate-600/80 bg-slate-950 px-3 py-2 text-xs text-slate-100 shadow-lg space-y-1">
      <div className="font-mono-tabular font-semibold text-slate-300">{label}</div>
      {point.isGap ? (
        <div className="text-amber-300 font-medium">
          Mất dữ liệu (GRAY) — không nội suy
          {point.gapReason ? `: ${point.gapReason}` : ''}
        </div>
      ) : (
        <div className="font-mono-tabular font-bold text-cyan-300">
          {payload[0].name}: {payload[0].value ?? 'Chưa đo'} {unit}
        </div>
      )}
      <div className="text-[0.75rem] text-slate-400">Nguồn mẫu: {provenanceLabel}</div>
    </div>
  );
};

/**
 * Three compact synchronized charts (EAR, MAR, PERCLOS %) sharing one time axis (Section III.5).
 * - Preserves separate units and prototype threshold reference lines.
 * - Explicitly displays missing-data gaps (`connectNulls={false}` + gray gap bands).
 * - Never fills fake zeros or interpolates across gaps.
 * - Memoized to avoid redundant re-renders.
 */
export const TelemetryChartsPanel: React.FC<TelemetryChartsPanelProps> = React.memo(
  ({ telemetryHistory, thresholds, baselineEar }) => {
    const validPointsCount = useMemo(
      () => telemetryHistory.filter((p) => !p.isGap && p.ear !== null).length,
      [telemetryHistory],
    );

    const hasDemoPoints = useMemo(
      () => telemetryHistory.some((p) => p.provenance === 'DEMO'),
      [telemetryHistory],
    );
    const hasLivePoints = useMemo(
      () => telemetryHistory.some((p) => p.provenance === 'LIVE_PROTOTYPE'),
      [telemetryHistory],
    );
    const gapCount = useMemo(
      () => telemetryHistory.filter((p) => p.isGap).length,
      [telemetryHistory],
    );

    // Compute contiguous missing-data gap intervals for subtle gray ReferenceArea markers
    const gapIntervals = useMemo(() => {
      const spans: { x1: string; x2: string }[] = [];
      let startLabel: string | null = null;
      let prevLabel: string | null = null;
      for (const pt of telemetryHistory) {
        if (pt.isGap) {
          if (startLabel === null) startLabel = pt.timeLabel;
          prevLabel = pt.timeLabel;
        } else if (startLabel !== null && prevLabel !== null) {
          spans.push({ x1: startLabel, x2: prevLabel });
          startLabel = null;
          prevLabel = null;
        }
      }
      if (startLabel !== null && prevLabel !== null) {
        spans.push({ x1: startLabel, x2: prevLabel });
      }
      return spans;
    }, [telemetryHistory]);

    const earLimit = baselineEar
      ? Number((baselineEar * thresholds.earClosureRatioOfBaseline).toFixed(3))
      : thresholds.earAbsoluteFallback;

    return (
      <section aria-label="Biểu đồ diễn biến chỉ báo EAR, MAR và PERCLOS" className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <h2 className="text-base font-bold">Biểu đồ diễn biến chỉ báo (chung trục thời gian)</h2>
            </div>
            <p className="mt-0.5 text-sm text-[var(--vigil-text-muted)]">
              Ba chỉ báo tách đơn vị độc lập · Khoảng mất dữ liệu (GRAY) được ngắt đoạn rõ ràng,
              không nối đường giả.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasDemoPoints && <ProvenanceBadge provenance="DEMO" compact />}
            {hasLivePoints && <ProvenanceBadge provenance="LIVE_PROTOTYPE" compact />}
            {gapCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-slate-500/12 px-2 py-0.5 text-xs font-medium text-[var(--vigil-text-muted)]">
                Khoảng mất dữ liệu: {gapCount} mẫu
              </span>
            )}
          </div>
        </div>

        {validPointsCount < 2 ? (
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-6 text-sm text-[var(--vigil-text-muted)]">
            <AlertCircle className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <div>
              <strong className="text-[var(--vigil-text)]">Chưa đủ dữ liệu để vẽ diễn biến.</strong>{' '}
              Cần tối thiểu 2 mẫu hợp lệ từ camera cục bộ hoặc Chế độ DEMO.
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Chart 1: EAR */}
            <div className="vigil-card-elevated p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                <span className="font-semibold text-sm">
                  EAR – Tỷ lệ độ mở mắt <span className="font-normal text-[var(--vigil-text-muted)]">(tỷ lệ 0.00–0.45)</span>
                </span>
                <span className="font-mono-tabular text-[var(--vigil-text-muted)]">
                  Đường đứt nét: ngưỡng bản mẫu {earLimit}
                </span>
              </div>
              <div className="h-[115px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart
                    data={telemetryHistory}
                    syncId="vigil-telemetry"
                    margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis dataKey="timeLabel" hide />
                    <YAxis domain={[0, 0.45]} ticks={[0, 0.15, 0.3, 0.45]} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <Tooltip content={<SynchronizedTooltip unit="(tỷ lệ)" />} />
                    {gapIntervals.map((g, i) => (
                      <ReferenceArea
                        key={i}
                        x1={g.x1}
                        x2={g.x2}
                        fill="rgba(148,163,184,0.22)"
                        strokeOpacity={0}
                      />
                    ))}
                    <ReferenceLine y={earLimit} stroke="#F59E0B" strokeDasharray="4 4" />
                    <Line
                      type="monotone"
                      dataKey="ear"
                      name="EAR"
                      stroke="#8FBAD6"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: MAR */}
            <div className="vigil-card-elevated p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                <span className="font-semibold text-sm">
                  MAR – Khẩu độ miệng <span className="font-normal text-[var(--vigil-text-muted)]">(tỷ lệ 0.00–0.90)</span>
                </span>
                <span className="font-mono-tabular text-[var(--vigil-text-muted)]">
                  Đường đứt nét: ngưỡng ngáp bản mẫu {thresholds.marYawnThreshold}
                </span>
              </div>
              <div className="h-[115px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart
                    data={telemetryHistory}
                    syncId="vigil-telemetry"
                    margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis dataKey="timeLabel" hide />
                    <YAxis domain={[0, 0.9]} ticks={[0, 0.3, 0.6, 0.9]} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <Tooltip content={<SynchronizedTooltip unit="(tỷ lệ)" />} />
                    {gapIntervals.map((g, i) => (
                      <ReferenceArea
                        key={i}
                        x1={g.x1}
                        x2={g.x2}
                        fill="rgba(148,163,184,0.22)"
                        strokeOpacity={0}
                      />
                    ))}
                    <ReferenceLine
                      y={thresholds.marYawnThreshold}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="mar"
                      name="MAR"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 3: PERCLOS (%) — displays shared X-axis timestamps */}
            <div className="vigil-card-elevated p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                <span className="font-semibold text-sm">
                  PERCLOS – Chỉ báo nghiên cứu khép mắt <span className="font-normal text-[var(--vigil-text-muted)]">(đơn vị: %)</span>
                </span>
                <span className="font-mono-tabular text-[var(--vigil-text-muted)]">
                  Bản mẫu: YELLOW {thresholds.yellowPerclosPct}% · RED {thresholds.redPerclosPct}%
                </span>
              </div>
              <div className="h-[130px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart
                    data={telemetryHistory}
                    syncId="vigil-telemetry"
                    margin={{ top: 6, right: 12, left: -12, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis
                      dataKey="timeLabel"
                      tick={{ fontSize: 12, fill: '#94A3B8' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis domain={[0, 60]} ticks={[0, 20, 40, 60]} unit="%" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <Tooltip content={<SynchronizedTooltip unit="%" />} />
                    {gapIntervals.map((g, i) => (
                      <ReferenceArea
                        key={i}
                        x1={g.x1}
                        x2={g.x2}
                        fill="rgba(148,163,184,0.22)"
                        strokeOpacity={0}
                      />
                    ))}
                    <ReferenceLine
                      y={thresholds.yellowPerclosPct}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                    />
                    <ReferenceLine
                      y={thresholds.redPerclosPct}
                      stroke="#EF4444"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="perclos"
                      name="PERCLOS"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        <p className="text-sm text-[var(--vigil-text-muted)]">
          Ghi chú: Vùng tô xám là khoảng mất tín hiệu (GRAY). Mọi ngưỡng đường đứt nét là tham số
          thử nghiệm bản mẫu ED3280, chưa kiểm định an toàn công nghiệp.
        </p>
      </section>
    );
  },
);

TelemetryChartsPanel.displayName = 'TelemetryChartsPanel';
