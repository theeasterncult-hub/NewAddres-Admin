import { useState } from 'react';
import Icon from '../components/Icon';
import {
  Avatar, Badge, Button, Card, Empty, ErrorState, Loader, Pagination,
  SearchInput, Select,
} from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { inr, phoneText, timeAgo } from '../lib/format';

const PAGE = 25;

/**
 * Admin posting.
 *
 * Who is allowed to post, how much each of them has posted, and which of them
 * published any given listing. Every number here is counted live from
 * properties.created_by_admin, which the database stamps from the signed-in
 * session — so these totals cannot be inflated by a crafted request.
 */
export default function Posting() {
  const [who, setWho] = useState('');        // '' = everyone
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  const stats = useAsync(() => api.postingStats(), []);
  const feed = useAsync(
    () => api.postingFeed({ createdBy: who || null, status, search, limit: PAGE, offset: page * PAGE }),
    [who, status, search, page],
  );

  const admins = stats.data || [];
  const grand = admins.reduce((n, a) => n + (a.total || 0), 0);
  const rows = feed.data?.rows || [];
  const total = feed.data?.total || 0;

  const pick = (id) => {
    setWho((cur) => (cur === id ? '' : id));
    setPage(0);
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div>
        <h1 style={{ margin: 0 }}>Admin posting</h1>
        <p className="muted small" style={{ margin: '4px 0 0 0' }}>
          Only these three numbers can publish. Each listing records the admin who created it.
        </p>
      </div>

      {/* Per-admin totals. Click a card to filter the list below. */}
      {stats.loading ? (
        <Loader />
      ) : stats.error ? (
        <ErrorState error={stats.error} onRetry={stats.reload} />
      ) : (
        <div className="grid-3">
          {admins.map((a) => {
            const on = who === a.user_id;
            return (
              <Card key={a.phone} className={on ? 'section-card selected' : 'section-card'}>
                <button
                  type="button"
                  disabled={!a.user_id}
                  onClick={() => a.user_id && pick(a.user_id)}
                  style={{
                    width: '100%', background: 'none', border: 0, padding: 0,
                    textAlign: 'left', cursor: a.user_id ? 'pointer' : 'default',
                  }}
                >
                  <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                    <Avatar name={a.name || a.label} seed={a.phone} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="semibold ellipsis">{a.name || a.label}</div>
                      <div className="small muted">{phoneText(a.phone)}</div>
                    </div>
                    {a.is_me ? <Badge tone="violet">You</Badge> : null}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 14 }}>
                    <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1, color: 'var(--ink)' }}>
                      {a.total}
                    </span>
                    <span className="small muted">{a.total === 1 ? 'post' : 'posts'}</span>
                    {a.last_7 > 0 ? <Badge tone="green">+{a.last_7} this week</Badge> : null}
                  </div>

                  <div className="row" style={{ gap: 14, marginTop: 10 }}>
                    <span className="tiny muted">Live <b style={{ color: 'var(--success)' }}>{a.active}</b></span>
                    <span className="tiny muted">Paused <b>{a.paused}</b></span>
                    <span className="tiny muted">Closed <b>{a.closed}</b></span>
                  </div>

                  <div className="tiny muted" style={{ marginTop: 10 }}>
                    {!a.has_account
                      ? 'No account yet — becomes an admin automatically on first sign-in'
                      : a.last_at
                        ? `Last posted ${timeAgo(a.last_at)}`
                        : 'Has not posted yet'}
                  </div>
                </button>
              </Card>
            );
          })}
        </div>
      )}

      <Card
        title={who ? `Posts by ${admins.find((a) => a.user_id === who)?.name || 'this admin'}` : 'All posts'}
        subtitle={`${total} of ${grand} total${who ? ' · showing one admin' : ''}`}
        actions={
          who ? (
            <Button size="sm" icon="close" onClick={() => { setWho(''); setPage(0); }}>
              Clear filter
            </Button>
          ) : null
        }
      >
        <div className="row wrap" style={{ gap: 10, marginBottom: 14 }}>
          <SearchInput
            value={search}
            onChange={(v) => { setSearch(v); setPage(0); }}
            placeholder="Search title or locality"
          />
          <Select
            value={who}
            onChange={(v) => { setWho(v); setPage(0); }}
            options={[
              { value: '', label: 'All admins' },
              ...admins.filter((a) => a.user_id).map((a) => ({
                value: a.user_id,
                label: `${a.name || a.label} (${a.total})`,
              })),
            ]}
          />
          <Select
            value={status}
            onChange={(v) => { setStatus(v); setPage(0); }}
            options={[
              { value: '', label: 'Any status' },
              { value: 'active', label: 'Live' },
              { value: 'paused', label: 'Paused' },
              { value: 'closed', label: 'Closed' },
            ]}
          />
        </div>

        {feed.loading ? (
          <Loader />
        ) : feed.error ? (
          <ErrorState error={feed.error} onRetry={feed.reload} />
        ) : !rows.length ? (
          <Empty
            icon="home"
            title="No posts here yet"
            text={who ? 'This admin has not posted anything matching the filters.' : 'No listings match the filters.'}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Posted by</th>
                    <th>Owner</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <a className="link semibold" href={`#/listings?open=${r.id}`}>{r.title}</a>
                        <div className="tiny muted">
                          {r.locality} · {r.listing_category} · {r.ad_type}
                        </div>
                      </td>
                      <td>
                        {r.created_by ? (
                          <div className="row" style={{ gap: 7, alignItems: 'center' }}>
                            <Avatar name={r.created_by.name || r.created_by_label} seed={r.created_by_admin} size="sm" />
                            <div style={{ minWidth: 0 }}>
                              <div className="small semibold ellipsis">
                                {r.created_by.name || r.created_by_label}
                              </div>
                              <div className="tiny muted">{phoneText(r.created_by.phone)}</div>
                            </div>
                          </div>
                        ) : (
                          // Posted before the creator column existed, or by the
                          // owner back when self-posting was open.
                          <Badge tone="grey">Owner posted</Badge>
                        )}
                      </td>
                      <td className="small">{r.owner?.name || '—'}</td>
                      <td className="small semibold">{inr(r.price)}</td>
                      <td>
                        <Badge tone={r.status === 'active' ? 'green' : r.status === 'paused' ? 'amber' : 'grey'}>
                          {r.status === 'active' ? 'Live' : r.status === 'paused' ? 'Paused' : 'Closed'}
                        </Badge>
                      </td>
                      <td className="small muted">{timeAgo(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              total={total}
              limit={PAGE}
              offset={page * PAGE}
              onChange={(off) => setPage(Math.floor(off / PAGE))}
            />
          </>
        )}
      </Card>

      <div className="callout">
        <Icon name="shield" />
        <span className="small">
          Posting is limited to these three numbers in the database itself, not just in this panel.
          The creator is taken from the signed-in session, so it cannot be set or changed from a request.
        </span>
      </div>
    </div>
  );
}
