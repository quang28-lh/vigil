import React, { useEffect, useRef } from 'react';

interface TabItem<T extends string> {
  id: T;
  label: string;
}

interface TabsProps<T extends string> {
  label: string;
  idPrefix: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({ label, idPrefix, items, value, onChange }: TabsProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // On narrow screens the row scrolls: keep the selected tab visible.
  useEffect(() => {
    refs.current[value]?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [value]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = items.findIndex((t) => t.id === value);
    const next =
      e.key === 'ArrowRight'
        ? (i + 1) % items.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + items.length) % items.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(items[next].id);
    refs.current[items[next].id]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="vigil-tabs print:hidden">
      {items.map((t) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[t.id] = el;
          }}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${t.id}`}
          aria-selected={t.id === value}
          aria-controls={`${idPrefix}-panel-${t.id}`}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => onChange(t.id)}
          className="vigil-tab"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

interface TabPanelProps {
  idPrefix: string;
  id: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
}

/** Inactive panels stay mounted (form text is kept) and are printed. */
export const TabPanel: React.FC<TabPanelProps> = ({ idPrefix, id, active, children, className = 'space-y-5' }) => (
  <div
    role="tabpanel"
    id={`${idPrefix}-panel-${id}`}
    aria-labelledby={`${idPrefix}-tab-${id}`}
    className={`${className} ${active ? '' : 'hidden print:block'}`}
  >
    {children}
  </div>
);
