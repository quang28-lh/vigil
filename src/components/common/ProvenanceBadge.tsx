import React from 'react';
import { FlaskConical, Radio, UserPen } from 'lucide-react';
import type { DataProvenance } from '../../types/vigil';

interface ProvenanceBadgeProps {
  provenance: DataProvenance;
  compact?: boolean;
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({
  provenance,
  compact = false,
}) => {
  if (provenance === 'DEMO') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300 whitespace-nowrap"
        title="Dữ liệu mô phỏng phục vụ trình diễn học thuật — không phải đo đạc sinh lý thật"
      >
        <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />
        {compact ? 'DEMO' : 'MÔ PHỎNG (DEMO)'}
      </span>
    );
  }

  if (provenance === 'LIVE_PROTOTYPE') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap"
        title="Dữ liệu trực tiếp từ webcam cục bộ qua bản mẫu nghiên cứu"
      >
        <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
        {compact ? 'CAMERA' : 'CAMERA TRỰC TIẾP'}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 rounded border border-indigo-500/35 bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-800 dark:text-indigo-300 whitespace-nowrap"
      title="Dữ liệu thực do người dùng hoặc thành viên nhóm trực tiếp nhập"
    >
      <UserPen className="h-3 w-3 shrink-0" aria-hidden="true" />
      {compact ? 'NHẬP THỰC' : 'NGƯỜI DÙNG NHẬP'}
    </span>
  );
};
