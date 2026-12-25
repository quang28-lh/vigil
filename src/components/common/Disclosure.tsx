import React, { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

interface DisclosureProps {
  title: string;
  /** Short value shown on the closed row, so people know whether to open it */
  hint?: string;
  children: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
}

/** Reference material: closed by default, always opened when the page is printed. */
export const Disclosure: React.FC<DisclosureProps> = ({
  title,
  hint,
  children,
  className = 'vigil-card',
  defaultOpen = false,
}) => {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    let wasOpen = false;
    const open = () => {
      if (!ref.current) return;
      wasOpen = ref.current.open;
      ref.current.open = true;
    };
    const restore = () => {
      if (ref.current) ref.current.open = wasOpen;
    };
    window.addEventListener('beforeprint', open);
    window.addEventListener('afterprint', restore);
    return () => {
      window.removeEventListener('beforeprint', open);
      window.removeEventListener('afterprint', restore);
    };
  }, []);

  return (
    <details ref={ref} open={defaultOpen || undefined} className={`vigil-disclosure ${className}`}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[inherit] px-5 py-3 text-sm font-semibold hover:bg-slate-500/5">
        <span>{title}</span>
        <span className="flex items-center gap-2 font-normal text-[var(--vigil-text-muted)]">
          {hint && <span className="text-right">{hint}</span>}
          <ChevronDown className="vigil-chevron h-4 w-4 shrink-0" aria-hidden="true" />
        </span>
      </summary>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </details>
  );
};
