import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { DEMO_SCENARIOS } from '../../engine/demoEngine';
import { useExperience } from '../../store/ExperienceContext';
import { useVigil } from '../../store/VigilContext';
import { NAV_ITEMS } from '../layout/Sidebar';
import { useDialogFocus } from './useDialogFocus';

interface Command {
  id: string;
  group: 'Việc cần làm' | 'Mở trang' | 'Kịch bản DEMO';
  label: string;
  keywords?: string;
  run: () => void;
}

/** "bàn giao" also matches "ban giao" */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

const PaletteDialog: React.FC = () => {
  const { setPaletteOpen, setPvtOpen } = useExperience();
  const vigil = useVigil();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const close = useCallback(() => setPaletteOpen(false), [setPaletteOpen]);
  useDialogFocus(dialogRef, true, close);

  useEffect(() => inputRef.current?.focus(), []);

  const incident = vigil.activeRedIncident ?? vigil.activeYellowIncident;
  const needsAck = incident !== null && !incident.acknowledgedAt;

  const commands: Command[] = [
    ...(needsAck
      ? [
          {
            id: 'ack',
            group: 'Việc cần làm' as const,
            label: `Nhận cảnh báo ${incident.level} (chưa phải đã xử lý)`,
            keywords: 'ack xac nhan',
            run: () => vigil.acknowledgeCurrentAlert(),
          },
        ]
      : []),
    {
      id: 'fatigue',
      group: 'Việc cần làm',
      label: 'Tự báo rất buồn ngủ',
      keywords: 'met moi ngu gat',
      run: () => {
        vigil.selfReportFatigue('HIGH', 'Tự báo rất buồn ngủ từ bảng lệnh nhanh.');
        vigil.setActivePage('overview');
      },
    },
    {
      id: 'handover',
      group: 'Việc cần làm',
      label: vigil.activeHandover ? 'Tiếp tục phiếu bàn giao' : 'Tạo yêu cầu bàn giao',
      keywords: 'ho tro thay ca',
      run: () => vigil.setActivePage('handover'),
    },
    {
      id: 'pvt',
      group: 'Việc cần làm',
      label: 'Kiểm tra phản xạ 60 giây',
      keywords: 'pvt reaction',
      run: () => setPvtOpen(true),
    },
    {
      id: 'mute',
      group: 'Việc cần làm',
      label: vigil.audioState.muted ? 'Bỏ tắt tiếng' : 'Tắt tiếng (không xóa cảnh báo)',
      keywords: 'mute am thanh coi',
      run: () => vigil.setAudioMuted(!vigil.audioState.muted),
    },
    {
      id: 'theme',
      group: 'Việc cần làm',
      label: vigil.settings.theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối',
      keywords: 'theme dark light giao dien',
      run: () => vigil.updateSettings({ theme: vigil.settings.theme === 'dark' ? 'light' : 'dark' }),
    },
    {
      id: 'present',
      group: 'Việc cần làm',
      label: vigil.presentationMode ? 'Thoát chế độ trình bày' : 'Bật chế độ trình bày',
      keywords: 'may chieu thuyet trinh',
      run: () => vigil.togglePresentationMode(),
    },
    ...NAV_ITEMS.map((item) => ({
      id: `page-${item.id}`,
      group: 'Mở trang' as const,
      label: item.pageTitle,
      keywords: item.label,
      run: () => vigil.setActivePage(item.id),
    })),
    {
      id: 'demo-auto',
      group: 'Kịch bản DEMO',
      label: 'Chạy trình diễn tự động',
      keywords: 'demo auto',
      run: () => vigil.startAutoDemo(),
    },
    ...DEMO_SCENARIOS.map((sc) => ({
      id: `demo-${sc.id}`,
      group: 'Kịch bản DEMO' as const,
      label: sc.label,
      keywords: `demo mo phong ${sc.expectedLevel}`,
      run: () => {
        vigil.selectDemoScenario(sc.id);
        vigil.setActivePage('overview');
      },
    })),
  ];

  const words = fold(query).split(/\s+/).filter(Boolean);
  const results = commands.filter((c) => {
    const haystack = fold(`${c.label} ${c.keywords ?? ''}`);
    return words.every((w) => haystack.includes(w));
  });
  const active = results[Math.min(cursor, results.length - 1)];

  useEffect(() => {
    if (active) document.getElementById(`cmd-${active.id}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const execute = (command: Command) => {
    close();
    command.run();
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh nhanh"
      className="no-print fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]"
    >
      <div className="fixed inset-0 bg-black/60" onClick={close} aria-hidden="true" />
      <div className="vigil-pop relative w-full max-w-xl overflow-hidden rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface)]">
        <div className="flex items-center gap-3 border-b border-[var(--vigil-border)] px-4">
          <Search className="h-4 w-4 text-[var(--vigil-text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="vigil-command-list"
            aria-activedescendant={active ? `cmd-${active.id}` : undefined}
            aria-label="Tìm trang hoặc lệnh"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'ArrowDown' && results.length) {
                e.preventDefault();
                setCursor((c) => (Math.min(c, results.length - 1) + 1) % results.length);
              } else if (e.key === 'ArrowUp' && results.length) {
                e.preventDefault();
                setCursor((c) => (Math.min(c, results.length - 1) - 1 + results.length) % results.length);
              } else if (e.key === 'Enter' && active) {
                e.preventDefault();
                execute(active);
              }
            }}
            placeholder="Tìm trang hoặc lệnh, ví dụ: ban giao"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-[var(--vigil-text-muted)] focus-visible:outline-none"
          />
        </div>
        <div id="vigil-command-list" role="listbox" aria-label="Kết quả" className="max-h-[52vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <p className="px-3 py-6 text-sm text-[var(--vigil-text-muted)]">
              Không có lệnh nào khớp “{query}”. Thử tên trang, ví dụ “báo cáo”.
            </p>
          )}
          {results.map((command, i) => (
            <React.Fragment key={command.id}>
              {command.group !== results[i - 1]?.group && (
                <div role="presentation" className="px-3 pt-3 pb-1 text-xs text-[var(--vigil-text-muted)]">
                  {command.group}
                </div>
              )}
              <div
                id={`cmd-${command.id}`}
                role="option"
                aria-selected={command === active}
                onMouseMove={() => setCursor(i)}
                onClick={() => execute(command)}
                className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm ${
                  command === active ? 'bg-cyan-500/20 font-semibold' : ''
                }`}
              >
                {command.label}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

/** Ctrl+K / ⌘K: go to any page or run a common action without hunting through the menu. */
export const CommandPalette: React.FC = () => {
  const { paletteOpen, setPaletteOpen } = useExperience();
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setPaletteOpen]);
  return paletteOpen ? <PaletteDialog /> : null;
};
