import { useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, Field, Modal, Textarea, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { dateText } from '../lib/format';

export const SERVICE_META = {
  'Packers & movers': { icon: 'truck', tone: 'brand', short: 'Shift safely', text: 'Verified movers for local shifting within Chennai — packing, loading and unpacking.', hint: 'e.g. 2 BHK from Velachery to Porur on 1 Dec, 3rd floor with lift' },
  'Rental agreement': { icon: 'fileText', tone: 'blue', short: 'Ready in a day', text: 'Rental agreement drafting and e-stamping, delivered to your door.', hint: 'e.g. 11-month agreement, rent ₹20,000, deposit ₹1,00,000, Adyar' },
  'Home cleaning': { icon: 'sparkle', tone: 'teal', short: 'Move-in ready', text: 'Deep cleaning for kitchens, bathrooms and full homes before you move in.', hint: 'e.g. Deep clean of empty 2 BHK, Anna Nagar, this Saturday' },
  Painting: { icon: 'brush', tone: 'violet', short: 'Fresh walls', text: 'Interior and exterior painting with clear quotes and quality paints.', hint: 'e.g. Repaint 3 BHK interior, about 1,400 sq.ft, OMR' },
  'Home inspection': { icon: 'clipboard', tone: 'amber', short: 'Buy with confidence', text: 'Check seepage, wiring, plumbing and build quality before you rent or buy.', hint: 'e.g. Inspection of resale flat before purchase, Tambaram' },
};
const TONE = { requested: 'amber', contacted: 'blue', scheduled: 'teal', completed: 'green', cancelled: '' };

export default function Services() {
  const toast = useToast();
  const { uid, requireAuth } = useSession();
  const mine = useAsync(() => (uid ? api.myServiceRequests() : Promise.resolve([])), [uid]);
  const [open, setOpen] = useState(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const start = async (service) => {
    if (!(await requireAuth(`Sign in to book ${service.toLowerCase()}`))) return;
    setDetails('');
    setOpen(service);
  };
  const submit = async () => {
    if (details.trim().length < 10) return toast.error('Please add a few more details (at least 10 characters).');
    setBusy(true);
    try {
      await api.requestService(open, details);
      toast.success('Request sent. Our team will call you shortly.');
      setOpen(null);
      mine.reload();
    } catch (e) {
      toast.error(api.friendly(e));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="page-body">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Home services in Chennai</h1>
            <p>Tell us what you need — our team calls you back with options and prices.</p>
          </div>
        </div>
        <div className="grid g3">
          {Object.entries(SERVICE_META).map(([name, m]) => (
            <Card key={name}>
              <div className="stack">
                <span className={`stat-icon tone-${m.tone}`} style={{ width: 52, height: 52 }}>
                  <Icon name={m.icon} size="lg" />
                </span>
                <div>
                  <h3 style={{ fontSize: 17 }}>{name}</h3>
                  <p className="small muted" style={{ marginTop: 4 }}>{m.text}</p>
                </div>
                <div>
                  <Button variant="primary" onClick={() => start(name)}>Request a call back</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        {uid && (mine.data || []).length ? (
          <>
          <div style={{ height: 20 }} />
          <Card title="Your requests" pad={false}>
            {mine.data.map((r) => (
              <div key={r.id} className="list-row" style={{ cursor: 'default' }}>
                <span className={`stat-icon tone-${SERVICE_META[r.service]?.tone || 'ink'}`} style={{ width: 38, height: 38 }}>
                  <Icon name={SERVICE_META[r.service]?.icon || 'tool'} size="sm" />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="semibold">{r.service}</div>
                  <div className="small muted ellipsis">{r.details}</div>
                  {r.admin_note ? <div className="small" style={{ color: 'var(--info)' }}>DC: {r.admin_note}</div> : null}
                </div>
                <div className="stack sm" style={{ alignItems: 'flex-end' }}>
                  <Badge tone={TONE[r.status]}>{r.status}</Badge>
                  <span className="tiny muted">{dateText(r.created_at)}</span>
                </div>
              </div>
            ))}
          </Card>
          </>
        ) : null}
      </div>
      <Modal
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open || ''}
        footer={
          <>
            <Button onClick={() => setOpen(null)}>Cancel</Button>
            <Button variant="primary" loading={busy} onClick={submit}>Send request</Button>
          </>
        }
      >
        <Field label="What do you need?" hint={`${details.trim().length}/2000`}>
          <Textarea rows={4} maxLength={2000} value={details} placeholder={SERVICE_META[open]?.hint} onChange={(e) => setDetails(e.target.value)} />
        </Field>
        <p className="tiny muted" style={{ marginTop: 8 }}>We’ll call you on your registered mobile number.</p>
      </Modal>
    </div>
  );
}
