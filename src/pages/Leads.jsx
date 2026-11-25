import { useEffect, useState } from 'react';
import { Badge, Card, Empty, ErrorState, Loader, Pagination, Person, Tabs } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { navigate } from '../lib/router';
import { dateTimeText, timeAgo } from '../lib/format';

const LIMIT = 30;
const VISIT_TONE = { requested: 'amber', confirmed: 'green', declined: 'red', cancelled: '', completed: 'blue' };

export default function Leads() {
  const [kind, setKind] = useState('visits');
  const [offset, setOffset] = useState(0);
  const { data, error, loading, reload } = useAsync(() => api.leads(kind, offset, LIMIT), [kind, offset]);
  useEffect(() => setOffset(0), [kind]);
  const rows = data?.rows || [];
  const listing = (r) =>
    r.property ? (
      <span className="link" onClick={() => navigate(`/listings/${r.property.id}`)}>
        {r.property.title}
        <span className="tiny muted"> · {r.property.locality}</span>
      </span>
    ) : (
      <span className="muted">Deleted listing</span>
    );

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Leads</h1>
          <p>How seekers are reaching owners. Chat contents stay private — only reported chats can be opened from Support.</p>
        </div>
      </div>
      <Tabs
        value={kind}
        onChange={setKind}
        items={[
          { value: 'visits', label: 'Visit requests' },
          { value: 'calls', label: 'Call leads' },
          { value: 'chats', label: 'Chats' },
        ]}
      />
      <Card pad={false}>
        {error ? (
          <div className="card-body">
            <ErrorState error={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="trend" title="Nothing yet" text="Leads appear here as seekers contact owners." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Seeker</th>
                  <th>Owner</th>
                  {kind === 'visits' ? <th>Visit time</th> : null}
                  {kind === 'visits' ? <th>Status</th> : null}
                  {kind === 'chats' ? <th>Messages</th> : null}
                  <th>{kind === 'chats' ? 'Last activity' : 'Created'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ maxWidth: 320 }}>{listing(r)}</td>
                    <td>
                      <Person person={r.seeker} onClick={() => navigate(`/users/${r.seeker?.id}`)} />
                    </td>
                    <td>
                      <Person person={r.owner} onClick={() => navigate(`/users/${r.owner?.id}`)} />
                    </td>
                    {kind === 'visits' ? <td className="small">{dateTimeText(r.scheduled_at)}</td> : null}
                    {kind === 'visits' ? (
                      <td>
                        <Badge tone={VISIT_TONE[r.status]}>{r.status}</Badge>
                      </td>
                    ) : null}
                    {kind === 'chats' ? <td className="semibold">{r.messages}</td> : null}
                    <td className="small muted">{timeAgo(kind === 'chats' ? r.last_at || r.created_at : r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination total={data?.total || 0} limit={LIMIT} offset={offset} onChange={setOffset} />
      </Card>
    </div>
  );
}
