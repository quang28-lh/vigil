import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { AlertLevel, DataProvenance, EventLogEntry, PageId } from '../../types/vigil';
import { StatusBadge } from '../common/StatusBadge';
import { ProvenanceBadge } from '../common/ProvenanceBadge';

interface EventLogTableProps {
  eventLogs: EventLogEntry[];
  onNavigate: (page: PageId) => void;
}

function getRelatedAction(entry: EventLogEntry): { label: string; page: PageId } {
  switch (entry.category) {
    case 'HANDOVER':
      return { label: 'Mở bàn giao', page: 'handover' };
    case 'REST':
    case 'SELF_REPORT':
      return { label: 'Quản lý nghỉ', page: 'rest' };
    case 'CALIBRATION':
      return { label: 'Giám sát AI', page: 'monitoring' };
    case 'ALERT':
      return { label: 'Trung tâm cảnh báo', page: 'alerts' };
    default:
      return { label: 'Cài đặt / Camera', page: 'monitoring' };
  }
}

/**
 * Structured 6-column Event Log Table (Section III.6):
 * Thời gian | Mức độ | Sự kiện | Mô tả | Nguồn | Thao tác liên quan
 * - Filters by level, provenance, and search query.
 * - Scrolls cleanly inside its own horizontal overflow wrapper (no page overflow on 390px).
 * - Never inserts fake filler rows when empty.
 */
export const EventLogTable: React.FC<EventLogTableProps> = React.memo(
  ({ eventLogs, onNavigate }) => {
    const [levelFilter, setLevelFilter] = useState<'ALL' | AlertLevel | 'INFO'>('ALL');
    const [sourceFilter, setSourceFilter] = useState<'ALL' | DataProvenance>('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredLogs = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return eventLogs.filter((evt) => {
        if (levelFilter !== 'ALL' && evt.level !== levelFilter) return false;
        if (sourceFilter !== 'ALL' && evt.provenance !== sourceFilter) return false;
        if (
          q &&
          !evt.title.toLowerCase().includes(q) &&
          !evt.detail.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [eventLogs, levelFilter, searchQuery, sourceFilter]);

    return (
      <section aria-label="Nhật ký sự kiện trạm trực" className="vigil-card p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold">
              Nhật ký sự kiện ({filteredLogs.length}
              {filteredLogs.length !== eventLogs.length ? ` / ${eventLogs.length}` : ''})
            </h2>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Tách biệt rõ sự kiện trình diễn DEMO, camera trực tiếp bản mẫu và dữ liệu người dùng
              nhập.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative flex-1 min-w-[190px] sm:flex-none">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--vigil-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm kiếm sự kiện trong nhật ký"
                placeholder="Tìm sự kiện hoặc mô tả..."
                className="h-9 w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] pl-8 pr-3 text-sm placeholder:text-[var(--vigil-text-muted)]"
              />
            </div>

            {/* Level filter */}
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'ALL' | AlertLevel | 'INFO')}
              aria-label="Lọc theo mức độ sự kiện"
              className="h-9 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 text-sm"
            >
              <option value="ALL">Mọi mức độ</option>
              <option value="RED">RED · Nguy cơ cao</option>
              <option value="YELLOW">YELLOW · Nguy cơ tăng</option>
              <option value="GREEN">GREEN · Theo dõi</option>
              <option value="GRAY">GRAY · Không đủ dữ liệu</option>
              <option value="INFO">Thông tin hệ thống</option>
            </select>

            {/* Provenance filter */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'ALL' | DataProvenance)}
              aria-label="Lọc theo nguồn dữ liệu"
              className="h-9 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 text-sm"
            >
              <option value="ALL">Mọi nguồn</option>
              <option value="USER_INPUT">Người dùng nhập</option>
              <option value="LIVE_PROTOTYPE">Camera trực tiếp</option>
              <option value="DEMO">Mô phỏng (DEMO)</option>
            </select>
          </div>
        </div>

        {/* Dedicated scrollable table container — prevents page horizontal overflow on 390px */}
        {filteredLogs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-6 text-center text-sm text-[var(--vigil-text-muted)]">
            {eventLogs.length === 0
              ? 'Chưa có sự kiện nào được ghi nhận trong phiên này.'
              : 'Không có sự kiện nào phù hợp với bộ lọc hiện tại.'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[var(--vigil-border)]">
            <table className="w-full min-w-[760px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] text-xs uppercase tracking-wide text-[var(--vigil-text-muted)]">
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Thời gian</th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Mức độ</th>
                  <th className="px-3.5 py-2.5 font-semibold">Sự kiện</th>
                  <th className="px-3.5 py-2.5 font-semibold">Mô tả</th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Nguồn</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">
                    Thao tác liên quan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {filteredLogs.slice(0, 20).map((evt) => {
                  const action = getRelatedAction(evt);
                  return (
                    <tr
                      key={evt.id}
                      className="hover:bg-slate-500/5 transition-colors align-top"
                    >
                      <td className="px-3.5 py-3 font-mono-tabular text-xs whitespace-nowrap text-[var(--vigil-text-muted)]">
                        {new Date(evt.timestamp).toLocaleTimeString('vi-VN', { hour12: false })}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {evt.level === 'INFO' ? (
                          <span className="inline-flex rounded-md border border-slate-500/35 bg-slate-500/10 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            INFO
                          </span>
                        ) : (
                          <StatusBadge level={evt.level} size="sm" showCode={false} />
                        )}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-[var(--vigil-text)]">
                        {evt.title}
                      </td>
                      <td className="px-3.5 py-3 text-xs leading-relaxed text-[var(--vigil-text-muted)] max-w-md">
                        {evt.detail}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <ProvenanceBadge provenance={evt.provenance} compact />
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onNavigate(action.page)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--vigil-border)] px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:border-cyan-500/45 hover:bg-cyan-500/10"
                        >
                          <span>{action.label}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  },
);

EventLogTable.displayName = 'EventLogTable';
