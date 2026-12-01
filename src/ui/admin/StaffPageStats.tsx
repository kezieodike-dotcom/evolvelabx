import type { LucideIcon } from 'lucide-react';

export type StaffStat = {
  label: string;
  value: number | string | null;
  icon: LucideIcon;
  tone: 'blue' | 'mint' | 'butter' | 'lavender' | 'peach' | 'aqua';
  detail?: string;
  onClick?: () => void;
  selected?: boolean;
  controls?: string;
  disabled?: boolean;
};

export function StaffPageStats({ label, stats, busy = false }: {
  label: string;
  stats: StaffStat[];
  busy?: boolean;
}) {
  return <div className="staff-page-stats" role="group" aria-label={label} aria-busy={busy}>
    <div className="staff-page-stats-grid">
      {stats.map(({ label: name, value, icon: Icon, tone, detail, onClick, selected, controls, disabled }) => {
        const displayValue = value === null ? '—' : value.toLocaleString();
        const content = <>
          <span className="staff-metric-top"><strong>{name}</strong><Icon size={17} aria-hidden="true" /></span>
          <span className="staff-metric-value">{displayValue}</span>
          {detail && <small className="staff-metric-detail">{detail}</small>}
        </>;
        return onClick
          ? <button type="button" key={name} className="staff-card staff-metric staff-page-stat" data-tone={tone}
            aria-pressed={selected}
            aria-controls={controls} disabled={disabled} onClick={onClick}>{content}</button>
          : <div key={name} className="staff-card staff-metric staff-page-stat" data-tone={tone}>{content}</div>;
      })}
    </div>
  </div>;
}
