import { useState } from 'react';
import { Card, Field, Input, Select } from '../components/ui';
import { AREA_UNITS, compactInr, convertArea, emi, inr } from '../lib/format';

function Emi({ initial }) {
  const [amount, setAmount] = useState(String(initial || 5000000));
  const [rate, setRate] = useState('8.5');
  const [years, setYears] = useState('20');
  const p = Number(amount) || 0;
  const r = Number(rate) || 0;
  const y = Number(years) || 0;
  const monthly = emi(p, r, y);
  const total = monthly * y * 12;
  const interest = Math.max(0, total - p);
  const share = total > 0 ? (p / total) * 100 : 100;
  return (
    <Card title="Home loan EMI calculator">
      <div className="form-grid">
        <Field label="Loan amount (₹)" hint={p ? compactInr(p) : ''}>
          <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
        </Field>
        <Field label="Interest rate (% per year)">
          <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))} />
        </Field>
        <Field label="Tenure (years)">
          <Input inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value.replace(/\D/g, ''))} />
        </Field>
      </div>
      <div className="divider" />
      <div className="grid g3">
        <div>
          <div className="small muted">Monthly EMI</div>
          <div className="bold" style={{ fontSize: 26, color: 'var(--brand)' }}>{inr(Math.round(monthly))}</div>
        </div>
        <div>
          <div className="small muted">Total interest</div>
          <div className="bold" style={{ fontSize: 20 }}>{compactInr(Math.round(interest))}</div>
        </div>
        <div>
          <div className="small muted">Total payable</div>
          <div className="bold" style={{ fontSize: 20 }}>{compactInr(Math.round(total))}</div>
        </div>
      </div>
      <div className="hbar-track" style={{ height: 14, marginTop: 16, background: '#fbd5dc' }}>
        <div className="hbar-fill" style={{ width: `${share}%`, background: 'var(--ink)' }} />
      </div>
      <div className="legend" style={{ marginTop: 8 }}>
        <span><i style={{ background: 'var(--ink)' }} /> Principal</span>
        <span><i style={{ background: '#fbd5dc' }} /> Interest</span>
      </div>
    </Card>
  );
}

function Area() {
  const [value, setValue] = useState('1');
  const [from, setFrom] = useState('Ground');
  const v = Number(value) || 0;
  return (
    <Card title="Area converter" subtitle="Chennai land is often measured in grounds and cents.">
      <div className="form-grid">
        <Field label="Value">
          <Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))} />
        </Field>
        <Field label="Unit">
          <Select value={from} onChange={setFrom} options={Object.keys(AREA_UNITS)} />
        </Field>
      </div>
      <div className="divider" />
      <div className="grid g4" style={{ gap: 10 }}>
        {Object.keys(AREA_UNITS)
          .filter((u) => u !== from)
          .map((u) => {
            const out = convertArea(v, from, u);
            return (
              <div key={u} className="card" style={{ padding: '10px 12px' }}>
                <div className="bold">{out >= 100 ? Math.round(out).toLocaleString('en-IN') : Number(out.toFixed(4)).toLocaleString('en-IN')}</div>
                <div className="tiny muted">{u}</div>
              </div>
            );
          })}
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>1 ground = 2,400 sq.ft · 1 cent = 435.6 sq.ft · 1 acre = 100 cents</p>
    </Card>
  );
}

export default function Tools({ query }) {
  return (
    <div className="page-body">
      <div className="container" style={{ maxWidth: 980 }}>
        <div className="page-head">
          <div>
            <h1>Property tools</h1>
            <p>Plan your budget before you buy or rent.</p>
          </div>
        </div>
        <div className="stack">
          <Emi initial={Number(query.get('amount')) || 0} />
          <Area />
        </div>
      </div>
    </div>
  );
}
