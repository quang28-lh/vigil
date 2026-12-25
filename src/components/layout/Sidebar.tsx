import React, { useEffect, useRef } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BellRing,
  Brain,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileBarChart2,
  FlaskConical,
  Info,
  LayoutDashboard,
  Lightbulb,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import type { PageId } from '../../types/vigil';
import { useVigil } from '../../store/VigilContext';

// eslint-disable-next-line react-refresh/only-export-components
export const NAV_ITEMS: {
  id: PageId;
  label: string;
  pageTitle: string;
  icon: React.FC<{ className?: string }>;
  group: 'OPERATIONS' | 'PSYCHOLOGY' | 'PROJECT';
}[] = [
  {
    id: 'overview',
    label: 'Tổng quan',
    pageTitle: 'Tổng quan trạm trực',
    icon: LayoutDashboard,
    group: 'OPERATIONS',
  },
  {
    id: 'monitoring',
    label: 'Giám sát thông minh',
    pageTitle: 'Giám sát thông minh',
    icon: Activity,
    group: 'OPERATIONS',
  },
  {
    id: 'alerts',
    label: 'Trung tâm cảnh báo',
    pageTitle: 'Trung tâm cảnh báo',
    icon: BellRing,
    group: 'OPERATIONS',
  },
  {
    id: 'rest',
    label: 'Quản lý thời gian nghỉ',
    pageTitle: 'Quản lý thời gian nghỉ',
    icon: Clock,
    group: 'OPERATIONS',
  },
  {
    id: 'handover',
    label: 'Bàn giao ca trực',
    pageTitle: 'Bàn giao ca trực',
    icon: ArrowLeftRight,
    group: 'OPERATIONS',
  },
  {
    id: 'psychology',
    label: 'Cơ sở tâm lý học',
    pageTitle: 'Cơ sở tâm lý học',
    icon: Brain,
    group: 'PSYCHOLOGY',
  },
  {
    id: 'ideation',
    label: 'SCAMPER & TRIZ',
    pageTitle: 'SCAMPER & TRIZ',
    icon: Lightbulb,
    group: 'PSYCHOLOGY',
  },
  {
    id: 'testing',
    label: 'Thử nghiệm sản phẩm',
    pageTitle: 'Thử nghiệm sản phẩm',
    icon: FlaskConical,
    group: 'PSYCHOLOGY',
  },
  {
    id: 'reports',
    label: 'Báo cáo',
    pageTitle: 'Báo cáo tổng hợp',
    icon: FileBarChart2,
    group: 'PROJECT',
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    pageTitle: 'Cài đặt & Quyền riêng tư',
    icon: Settings,
    group: 'PROJECT',
  },
  {
    id: 'about',
    label: 'Giới thiệu dự án',
    pageTitle: 'Giới thiệu dự án',
    icon: Info,
    group: 'PROJECT',
  },
];

const SidebarNavContent: React.FC<{
  collapsed: boolean;
  onSelect: (page: PageId) => void;
}> = ({ collapsed, onSelect }) => {
  const { activePage, alertEvaluation, activeHandover } = useVigil();

  const renderGroup = (group: 'OPERATIONS' | 'PSYCHOLOGY' | 'PROJECT', title: string) => {
    const items = NAV_ITEMS.filter((i) => i.group === group);
    return (
      <div className="space-y-0.5">
        {!collapsed && (
          <div className="px-3 pt-3 pb-1 text-xs font-semibold text-[var(--vigil-text-muted)]">
            {title}
          </div>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const showAlertBadge =
            item.id === 'alerts' &&
            (alertEvaluation.level === 'YELLOW' || alertEvaluation.level === 'RED');
          const showHandoverBadge = item.id === 'handover' && activeHandover !== null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                  : 'text-[var(--vigil-text-muted)] hover:bg-slate-500/10 hover:text-[var(--vigil-text)] border border-transparent'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-cyan-600 dark:text-cyan-400' : ''
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate flex-1">{item.label}</span>}
              {!collapsed && showAlertBadge && (
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                    alertEvaluation.level === 'RED'
                      ? 'bg-red-600 text-white'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  <span aria-hidden="true">!</span>
                  <span className="sr-only">{alertEvaluation.level}</span>
                </span>
              )}
              {!collapsed && showHandoverBadge && (
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  Mở
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2" aria-label="Điều hướng chính">
      {renderGroup('OPERATIONS', 'Vận hành trạm trực')}
      {renderGroup('PSYCHOLOGY', 'Nghiên cứu & Sáng tạo')}
      {renderGroup('PROJECT', 'Hồ sơ & Hệ thống')}
    </nav>
  );
};

export const Sidebar: React.FC = () => {
  const {
    setActivePage,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = useVigil();

  const closeDrawerBtnRef = useRef<HTMLButtonElement | null>(null);

  // Manage focus & Escape key for mobile/tablet drawer sheet
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    closeDrawerBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen, setMobileDrawerOpen]);

  return (
    <>
      {/* Desktop Sticky Collapsible Sidebar (240px / 68px) — hidden on <1024px */}
      <aside
        className={`no-print hidden lg:flex sticky top-0 h-screen shrink-0 flex-col border-r border-[var(--vigil-border)] bg-[var(--vigil-surface)] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--vigil-border)] px-3.5 py-3.5">
          <div
            className={`flex items-center gap-2.5 overflow-hidden ${
              sidebarCollapsed ? 'justify-center w-full' : ''
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BD1933] text-white">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-bold tracking-tight">VIGIL</span>
                  <span className="rounded bg-[#BD1933]/15 px-1.5 py-0.5 text-xs font-bold text-[#BD1933] dark:bg-[#BD1933]/30 dark:text-rose-200">
                    HUST
                  </span>
                </div>
                <p className="truncate text-sm text-[var(--vigil-text-muted)]">
                  ED3280 · Nhóm 07
                </p>
              </div>
            )}
          </div>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Thu gọn thanh điều hướng"
              title="Thu gọn sidebar (Alt+S)"
              className="rounded-md p-1.5 text-[var(--vigil-text-muted)] hover:bg-slate-500/10 hover:text-[var(--vigil-text)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Mở rộng thanh điều hướng"
            title="Mở rộng sidebar (Alt+S)"
            className="mx-auto mt-2 rounded-md p-1.5 text-[var(--vigil-text-muted)] hover:bg-slate-500/10 hover:text-[var(--vigil-text)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <SidebarNavContent collapsed={sidebarCollapsed} onSelect={setActivePage} />

        {!sidebarCollapsed && (
          <div className="border-t border-[var(--vigil-border)] px-3.5 py-3">
            <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2.5">
              <p className="text-sm font-semibold text-cyan-700 dark:text-cyan-400">
                Detect Early. Rest on Time. Stay Safe.
              </p>
              <p className="mt-1 text-sm leading-snug text-[var(--vigil-text-muted)]">
                Bản mẫu nghiên cứu học thuật — không thay thế hệ thống an toàn đã kiểm định.
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile & Tablet Accessible Slide-over Navigation Sheet (<1024px) */}
      {mobileDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng VIGIL"
        >
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[var(--vigil-border)] bg-[var(--vigil-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--vigil-border)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BD1933] text-white">
                  <Shield className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-bold">VIGIL</span>
                    <span className="rounded bg-[#BD1933]/15 px-1.5 py-0.5 text-xs font-bold text-[#BD1933] dark:text-rose-200">
                      HUST
                    </span>
                  </div>
                  <p className="text-sm text-[var(--vigil-text-muted)]">ED3280 · Nhóm 07</p>
                </div>
              </div>
              <button
                ref={closeDrawerBtnRef}
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Đóng menu điều hướng"
                className="rounded-md p-1.5 text-[var(--vigil-text-muted)] hover:bg-slate-500/10 hover:text-[var(--vigil-text)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <SidebarNavContent collapsed={false} onSelect={setActivePage} />

            <div className="border-t border-[var(--vigil-border)] px-4 py-3 text-xs text-[var(--vigil-text-muted)]">
              Detect Early. Rest on Time. Stay Safe.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
