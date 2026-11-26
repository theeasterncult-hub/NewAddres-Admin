import { useEffect, useState } from 'react';
import { Badge, Button, Card, Empty, ErrorState, Input, Loader, Pagination, Person, Select, Tabs, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync } from '../lib/hooks';
import { navigate } from '../lib/router';
import { dateTimeText, timeAgo } from '../lib/format';

const LIMIT = 30;
const STATUSES = ['requested', 'contacted', 'scheduled', 'completed', 'cancelled'];
const TONE = { requested: 'amber', contacted: 'blue', scheduled: 'teal', completed: 'green', cancelled: '' };

function ServiceRow({ r, onSaved }) {
  const toast = useToast();
  const [status, setStatus] = useState(r.status);
  const [note, setNote] = useState(r.admin_note || '');
  const [busy, setBusy] = useState(false);
  const dirty = status !== r.status || note !== (r.admin_note || '');
  const save = async () => {
    setBusy(true);
    try {
      await api.updateService(r.id, status, note, true);
      toast.success(status !== r.status ? 'Updated — the member was notified' : 'Saved');
      onSaved();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <tr>
      <td>
        <div className="semibold">{r.service}</div>
        <div className="tiny muted">
          {r.city} · {dateTimeText(r.created_at)}
        </div>
      </td>
      <td>
        <Person person={r.user} onClick={() => navigate(`/users/${r.user?.id}`)} />
      </td>
      <td style={{ maxWidth: 320 }}>
        <div className="small pre">{r.details}</div>
      </td>
      <td style={{ minWidth: 160 }}>
        <Select value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
      </td>
      <td style={{ minWidth: 200 }}>
        <Input value={note} placeholder="Note / message to member" maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        {r.updated_at ? <div className="tiny muted">Updated {timeAgo(r.updated_at)}</div> : null}
      </td>
      <td>
        <Button size="sm" variant={dirty ? 'primary' : 'outline'} disabled={!dirty} loading={busy} onClick={save}>
          Save
        </Button>
      </td>
    </tr>
  );
}

export default function Services() {
  const { refreshCounts } = useAdmin();
  const [status, setStatus] = useState('requested');
  const [offset, setOffset] = useState(0);
  const { data, error, loading, reload } = useAsync(() => api.services(status, offset, LIMIT), [status, offset]);
  useEffect(() => setOffset(0), [status]);
  const rows = data?.rows || [];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Service requests</h1>
          <p>Packers & movers, rental agreements, cleaning, painting and inspections requested in the app.</p>
        </div>
      </div>
      <Tabs
        value={status}
        onChange={setStatus}
        items={[...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })), { value: '', label: 'All' }]}
      />
      <Card pad={false}>
        {error ? (
          <div className="card-body">
            <ErrorState error={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="tool" title="No requests here" text="Requests from the Services screen in the app appear here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Member</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <ServiceRow
                    key={`${r.id}-${r.updated_at}`}
                    r={r}
                    onSaved={() => {
                      reload();
                      refreshCounts();
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination total={data?.total || 0} limit={LIMIT} offset={offset} onChange={setOffset} />
      </Card>
      <p className="tiny muted">
        <Badge tone={TONE.requested}>requested</Badge> → <Badge tone={TONE.contacted}>contacted</Badge> → <Badge tone={TONE.scheduled}>scheduled</Badge> →{' '}
        <Badge tone={TONE.completed}>completed</Badge>. Changing the status sends the member an in-app update.
      </p>
    </div>
  );
}
