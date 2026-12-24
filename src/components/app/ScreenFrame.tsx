'use client';

import type { ReactNode } from 'react';

/** Common frame for every non-match screen: header with back navigation, scrollable body, safe areas. */
export function ScreenFrame({
  title,
  subtitle,
  onBack,
  actions,
  children,
  wide,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="screen">
      <header className="screen-head">
        {onBack ? (
          <button className="btn btn-ghost screen-back" onClick={onBack} aria-label="Back">
            ‹ Back
          </button>
        ) : (
          <span />
        )}
        <div className="screen-title">
          <div className="display">{title}</div>
          {subtitle ? <div className="screen-sub">{subtitle}</div> : null}
        </div>
        <div className="screen-actions">{actions}</div>
      </header>
      <main className={['screen-body', wide ? 'screen-wide' : ''].join(' ')}>{children}</main>
    </div>
  );
}

/** Touch-sized segmented control. */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          className={['seg', o.value === value ? 'seg-on' : ''].join(' ')}
          onClick={() => onChange(o.value)}
          title={o.hint}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
