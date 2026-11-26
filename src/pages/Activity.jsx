import { useEffect, useState } from 'react';
import { Badge, Card, Empty, ErrorState, Loader, Pagination, Person, Select } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { navigate } from '../lib/router';
import { dateTimeText } from '../lib/format';

const LIMIT = 50;
const FILTERS = [
  { value: '', label: 'All activity' },
  { value: 'listing.', label: 'Listings' },
  { value: 'owner.', label: 'Owners created / opened' },
  { value: 'user.', label: 'Blocks & deletions' },
  { value: 'report.', label: 'Reports' },
  { value: 'ticket.', label: 'Support' },
  { value: 'chat.', label: 'Reported chats viewed' },
  { value: 'service.', label: 'Service requests' },
  { value: 'broadcast', label: 'Broadcasts' },
  { value: 'team.', label: 'Team changes' },
];

const LABELS = {
  'listing.create': ['Posted a listing for an owner', 'green'],
  'listing.update': ['Edited a listing', 'blue'],
  'listing.active': ['Made a listing live', 'green'],
  'listing.paused': ['Paused a listing', 'amber'],
  'listing.closed': ['Marked rented / sold', ''],
  'listing.delete': ['Deleted a listing', 'red'],
  'owner.create': ['Created an owner account', 'violet'],
  'owner.open': ['Opened an existing owner', ''],
  'user.ban': ['Blocked an account', 'red'],
  'user.unban': ['Unblocked an account', 'green'],
  'user.delete': ['Deleted an account', 'red'],
  'report.actioned': ['Actioned a report', 'green'],
  'report.dismissed': ['Dismissed a report', ''],
  'report.open': ['Reopened a report', 'amber'],
  'ticket.open': ['Updated a ticket', ''],
  'ticket.in_progress': ['Working on a ticket', 'blue'],
  'ticket.resolved': ['Resolved a ticket', 'green'],
  'chat.view_reported': ['Viewed a reported chat', 'violet'],
  broadcast: ['Sent a notification', 'teal'],
  'team.role': ['Changed team access', 'dark'],
};

function describe(l) {
  const d = l.detail || {};
  if (l.action.startsWith('listing.')) return [d.title, d.reason].filter(Boolean).join(' — ');
  if (l.action === 'broadcast') return `${d.title || ''} (${d.sent ?? 0} sent)`;
  if (l.action === 'team.role') return `${d.from || 'none'} → ${d.to}`;
  if (l.action.startsWith('report.')) return [d.listing, d.note].filter(Boolean).join(' — ');
  if (l.action.startsWith('ticket.')) return d.subject || '';
  if (l.action.startsWith('service.')) return d.service || '';
  if (l.action.startsWith('user.')) return [d.duration, d.reason, d.name].filter(Boolean).join(' · ');
  if (l.action.startsWith('owner.')) return d.phone_last4 ? `Mobile ending ${d.phone_last4}` : '';
  return '';
}

function target(l) {
  if (l.target_type === 'property' && l.action !== 'listing.delete') return () => navigate(`/listings/${l.target_id}`);
  if ((l.target_type === 'user' && l.action !== 'user.delete') || l.action.startsWith('owner.')) return () => navigate(`/users/${l.target_id}`);
  return null;
}

export default function Activity() {
  const [filter, setFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const { data, error, loading, reload } = useAsync(() => api.audit(filter, offset, LIMIT), [filter, offset]);
  useEffect(() => setOffset(0), [filter]);
  const rows = data?.rows || [];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Activity log</h1>
          <p>Every change made from this panel — who did it and when. It cannot be edited.</p>
        </div>
        <Select value={filter} onChange={setFilter} options={FILTERS} style={{ width: 240 }} />
      </div>
      <Card pad={false}>
        {error ? (
          <div className="card-body">
            <ErrorState error={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="activity" title="No activity yet" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => {
                  const [label, tone] = LABELS[l.action] || [l.action, ''];
                  const open = target(l);
                  return (
                    <tr key={l.id} className={open ? 'clickable' : ''} onClick={open || undefined}>
                      <td className="small" style={{ whiteSpace: 'nowrap' }}>
                        {dateTimeText(l.created_at)}
                      </td>
                      <td>{l.admin ? <Person person={l.admin} /> : <span className="muted">System</span>}</td>
                      <td>
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                      <td className="small" style={{ maxWidth: 420 }}>
                        {describe(l) || <span className="muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination total={data?.total || 0} limit={LIMIT} offset={offset} onChange={setOffset} />
      </Card>
    </div>
  );
}
