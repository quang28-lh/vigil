import React, { useState } from 'react';
import { Info } from 'lucide-react';

interface InfoTooltipProps {
  text: string;
  label?: string;
  position?: 'bottom' | 'top';
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  text,
  label = 'Giải thích thông số',
  position = 'bottom',
}) => {
  const [open, setOpen] = useState(false);

  const placementClass =
    position === 'top' ? 'bottom-full right-0 mb-2' : 'top-full right-0 mt-2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={label}
        aria-expanded={open}
        className="vigil-hit inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-500/15 hover:text-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute ${placementClass} z-50 w-64 rounded-lg border border-slate-600/75 bg-slate-900 px-3 py-2 text-left text-xs leading-relaxed text-slate-100 shadow-xl`}
        >
          {text}
        </span>
      )}
    </span>
  );
};
