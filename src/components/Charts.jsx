import { useState } from 'react';

const dayLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/** 30-day grouped bars: new listings vs new users. */
export function DailyBars({ data = [] }) {
  const [hover, setHover] = useState(null);
  const W = 720;
  const H = 220;
  const pad = { l: 34, r: 8, t: 12, b: 26 };
  const max = Math.max(1, ...data.map((d) => Math.max(d.listings, d.users)));
  const step = Math.ceil(max / 4) || 1;
  const top = step * 4;
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const slot = innerW / Math.max(1, data.length);
  const bw = Math.max(2, Math.min(9, slot / 2 - 2));
  const y = (v) => pad.t + innerH - (v / top) * innerH;
  const active = hover !== null ? data[hover] : null;
  return (
    <div style={{ position: 'relative' }}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="New listings and users per day, last 30 days">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(i * step)} y2={y(i * step)} stroke="#eef0f3" />
            <text x={pad.l - 8} y={y(i * step) + 4} textAnchor="end" fontSize="10" fill="#9aa0aa">
              {i * step}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * slot + slot / 2;
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + i * slot} y={pad.t} width={slot} height={innerH} fill={hover === i ? '#f7f8fa' : 'transparent'} />
              <rect x={x - bw - 1} y={y(d.listings)} width={bw} height={Math.max(0, pad.t + innerH - y(d.listings))} rx="2" fill="#e0314b" />
              <rect x={x + 1} y={y(d.users)} width={bw} height={Math.max(0, pad.t + innerH - y(d.users))} rx="2" fill="#1f2430" />
              {i % 5 === 0 || i === data.length - 1 ? (
                <text x={x} y={H - 8} textAnchor="middle" fontSize="10" fill="#9aa0aa">
                  {dayLabel.format(new Date(`${d.day}T00:00:00`))}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {active ? (
        <div className="card" style={{ position: 'absolute', top: 6, right: 6, padding: '8px 12px', fontSize: 12.5 }}>
          <div className="semibold">{dayLabel.format(new Date(`${active.day}T00:00:00`))}</div>
          <div>
            <span style={{ color: '#e0314b' }}>■</span> {active.listings} listings · <span>■</span> {active.users} users
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function HBars({ rows, color = 'var(--brand)' }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="muted small">No data yet.</p>;
  return (
    <div className="stack sm">
      {rows.map((r) => (
        <div className="hbar" key={r.label}>
          <span className="ellipsis" title={r.label}>
            {r.label}
          </span>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
          <b style={{ textAlign: 'right' }}>{r.value}</b>
        </div>
      ))}
    </div>
  );
}
