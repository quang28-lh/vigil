import React from 'react';
import { Activity, ArrowLeftRight, BellRing, Clock, LayoutDashboard } from 'lucide-react';
import type { PageId } from '../../types/vigil';
import { useVigil } from '../../store/VigilContext';

const TABS: { id: PageId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Trực', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Giám sát', icon: Activity },
  { id: 'alerts', label: 'Cảnh báo', icon: BellRing },
  { id: 'rest', label: 'Nghỉ', icon: Clock },
  { id: 'handover', label: 'Bàn giao', icon: ArrowLeftRight },
];

/** Thumb-reach access to the five station pages on phones; the drawer still lists all 11. */
export const MobileTabBar: React.FC = () => {
  const { activePage, setActivePage, activeRedIncident, activeHandover } = useVigil();
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--vigil-border)] bg-[var(--vigil-surface)] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = activePage === id;
        const flagged =
          (id === 'alerts' && activeRedIncident !== null) ||
          (id === 'handover' && activeHandover !== null);
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActivePage(id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex h-15 flex-col items-center justify-center gap-1 text-xs ${
              active ? 'font-semibold text-[var(--vigil-text)]' : 'text-[var(--vigil-text-muted)]'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
            {active && (
              <span className="absolute inset-x-5 top-0 h-0.5 bg-[var(--vigil-text)]" aria-hidden="true" />
            )}
            {flagged && (
              <span
                className={`absolute right-[calc(50%-1.25rem)] top-2 h-2.5 w-2.5 rounded-full ${
                  id === 'alerts' ? 'bg-red-500' : 'bg-cyan-500'
                }`}
              >
                <span className="sr-only">{id === 'alerts' ? ', có RED' : ', phiếu đang mở'}</span>
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
