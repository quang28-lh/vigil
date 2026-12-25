import React from 'react';
import {
  AlertTriangle,
  Eye,
  HelpCircle,
  OctagonAlert,
} from 'lucide-react';
import type { AlertLevel } from '../../types/vigil';

interface StatusBadgeProps {
  level: AlertLevel;
  size?: 'sm' | 'md' | 'lg';
  showCode?: boolean;
  /** Replaces the standard label when the cause is more specific */
  label?: string;
}

// eslint-disable-next-line react-refresh/only-export-components
export const ALERT_META: Record<
  AlertLevel,
  {
    code: string;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    badgeClass: string;
    surfaceClass: string;
    borderAccent: string;
    accentHex: string;
  }
> = {
  GREEN: {
    code: 'GREEN',
    label: 'THEO DÕI',
    shortLabel: 'Theo dõi',
    icon: Eye,
    badgeClass:
      'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/35',
    surfaceClass:
      'bg-emerald-500/6 dark:bg-emerald-500/10 border-emerald-500/30',
    borderAccent: 'border-l-emerald-500',
    accentHex: '#84B99B',
  },
  YELLOW: {
    code: 'YELLOW',
    label: 'NGUY CƠ TĂNG',
    shortLabel: 'Nguy cơ tăng',
    icon: AlertTriangle,
    badgeClass:
      'bg-amber-500/14 text-amber-900 dark:text-amber-300 border-amber-500/40',
    surfaceClass: 'bg-amber-500/8 dark:bg-amber-500/12 border-amber-500/40',
    borderAccent: 'border-l-amber-500',
    accentHex: '#F59E0B',
  },
  RED: {
    code: 'RED',
    label: 'NGUY CƠ CAO',
    shortLabel: 'Nguy cơ cao',
    icon: OctagonAlert,
    badgeClass: 'bg-red-500/14 text-red-800 dark:text-red-300 border-red-500/45',
    surfaceClass: 'bg-red-500/8 dark:bg-red-500/14 border-red-500/50',
    borderAccent: 'border-l-red-500',
    accentHex: '#EF4444',
  },
  GRAY: {
    code: 'GRAY',
    label: 'KHÔNG ĐỦ DỮ LIỆU',
    shortLabel: 'Không đủ dữ liệu',
    icon: HelpCircle,
    badgeClass:
      'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/40',
    surfaceClass:
      'bg-slate-500/8 dark:bg-slate-500/12 border-slate-500/35',
    borderAccent: 'border-l-slate-400',
    accentHex: '#94A3B8',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  level,
  size = 'md',
  showCode = true,
  label,
}) => {
  const meta = ALERT_META[level];
  const Icon = meta.icon;

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs font-semibold gap-1.5'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm font-semibold gap-2'
        : 'px-2.5 py-1 text-xs font-semibold gap-1.5';

  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span
      className={`inline-flex items-center rounded-md border tracking-wide whitespace-nowrap ${meta.badgeClass} ${sizeClass}`}
      aria-label={`Trạng thái ${meta.code}: ${label ?? meta.label}`}
    >
      <Icon className={`${iconSize} shrink-0`} aria-hidden="true" />
      <span>
        {showCode ? `${meta.code} · ` : ''}
        {label ?? meta.label}
      </span>
    </span>
  );
};
