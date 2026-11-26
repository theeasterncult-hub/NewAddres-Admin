import { DailyBars, HBars } from '../components/Charts';
import Icon from '../components/Icon';
import { Badge, Button, Card, Empty, ErrorState, Loader, Stat } from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync } from '../lib/hooks';
import { navigate } from '../lib/router';
import { branchLabel, displayName, listingHeadline, phoneText, priceText, STATUS, statusLabel, timeAgo } from '../lib/format';

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { me, can } = useAdmin();
  const { data: d, error, loading, reload } = useAsync(() => api.dashboard(), []);
  const full = can('admin');

  if (loading && !d) return <Loader label="Loading dashboard…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!d) return null;

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <div>
          <h1>
            {greeting()}, {displayName(me).split(' ')[0]} 👋
          </h1>
          <p>Here’s what is happening on Never Commission today.</p>
        </div>
        <div className="row wrap">
          <Button icon="refresh" onClick={reload} loading={loading}>
            Refresh
          </Button>
          {full && d.open_reports > 0 ? (
            <Button variant="soft" icon="flag" onClick={() => navigate('/reports')}>
              Review {d.open_reports} report{d.open_reports === 1 ? '' : 's'}
            </Button>
          ) : null}
          <Button variant="primary" icon="plusCircle" onClick={() => navigate('/owners')}>
            Post for an owner
          </Button>
        </div>
      </div>

      <div className="grid g4">
        <Stat icon="home" tone="green" label="Live listings" value={d.listings_live} sub={`+${d.listings_today} today · +${d.listings_7d} this week`} onClick={full ? () => navigate('/listings') : undefined} />
        <Stat icon="users" tone="blue" label="Members" value={d.users_total} sub={`+${d.users_today} today · +${d.users_7d} this week`} onClick={full ? () => navigate('/users') : undefined} />
        <Stat icon="shield" tone="violet" label="Posted by Never Commission team" value={d.assisted_listings} sub={`${d.assisted_owners} owners onboarded`} subTone="var(--violet)" onClick={() => navigate('/owners')} />
        <Stat
          icon="flag"
          tone={d.open_reports ? 'brand' : 'ink'}
          label="Open reports"
          value={d.open_reports}
          sub={d.open_reports ? 'Needs review' : 'All clear'}
          subTone={d.open_reports ? 'var(--brand)' : undefined}
          onClick={full ? () => navigate('/reports') : undefined}
        />
      </div>

      {full ? (
        <div className="grid g4">
          <Stat icon="support" tone="amber" label="Open support tickets" value={d.open_tickets} onClick={() => navigate('/support')} />
          <Stat icon="calendar" tone="teal" label="Upcoming visits" value={d.upcoming_visits} onClick={() => navigate('/leads')} />
          <Stat icon="message" tone="blue" label="Chats started" value={d.chats_total} sub={`${d.messages_7d} messages this week`} />
          <Stat icon="phone" tone="green" label="Call leads (7 days)" value={d.calls_7d} sub={`${d.views_7d} listing views this week`} />
        </div>
      ) : null}

      <div className="grid g3">
        <Card
          className="span2"
          title="Last 30 days"
          subtitle="New listings and new members per day"
          actions={
            <div className="legend">
              <span>
                <i style={{ background: '#e0314b' }} /> Listings
              </span>
              <span>
                <i style={{ background: '#14171A' }} /> Members
              </span>
            </div>
          }
        >
          <DailyBars data={d.daily || []} />
        </Card>
        <Card title="Live listings by type">
          <HBars rows={(d.by_branch || []).map((b) => ({ label: branchLabel(b.category, b.ad_type), value: b.count }))} />
          <div className="divider" />
          <div className="row between small">
            <span className="muted">Paused</span>
            <b>{d.listings_paused}</b>
          </div>
          <div className="row between small" style={{ marginTop: 6 }}>
            <span className="muted">Rented / sold</span>
            <b>{d.listings_closed}</b>
          </div>
        </Card>
      </div>

      <div className="grid g3">
        <Card title="Top localities" subtitle="Live listings">
          <HBars rows={(d.top_localities || []).map((l) => ({ label: l.locality, value: l.count }))} color="var(--ink)" />
        </Card>
        {full ? (
          <Card className="span2" title="Newest listings" actions={<Button size="sm" onClick={() => navigate('/listings')}>View all</Button>} pad={false}>
            {(d.recent_listings || []).length === 0 ? (
              <Empty icon="home" title="No listings yet" text="Post the first property for an owner." />
            ) : (
              (d.recent_listings || []).map((p) => (
                <div key={p.id} className="list-row" onClick={() => navigate(`/listings/${p.id}`)}>
                  {p.images?.[0] ? <img className="thumb" src={p.images[0]} alt="" /> : <div className="thumb-ph"><Icon name="home" /></div>}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="semibold ellipsis">{listingHeadline(p)}</div>
                    <div className="small muted ellipsis">
                      {priceText(p).main}
                      {priceText(p).unit} · {displayName(p.owner)} · {phoneText(p.owner?.phone)}
                    </div>
                  </div>
                  <div className="stack sm" style={{ alignItems: 'flex-end' }}>
                    <Badge tone={STATUS[p.status]?.tone} dot>
                      {statusLabel(p)}
                    </Badge>
                    <span className="tiny muted">{timeAgo(p.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </Card>
        ) : (
          <Card className="span2" title="Your job">
            <div className="steps">
              <div className="step">
                <span className="section-num">1</span>
                <div>
                  <b>Collect the owner’s number and consent</b>
                  <span>Explain Never Commission is free and zero brokerage.</span>
                </div>
              </div>
              <div className="step">
                <span className="section-num">2</span>
                <div>
                  <b>Post the property with clear photos</b>
                  <span>Use “Post for owner”. No OTP is needed from the owner.</span>
                </div>
              </div>
              <div className="step">
                <span className="section-num">3</span>
                <div>
                  <b>Tell them to log in with the same number</b>
                  <span>Their listings appear in My Listings in the Never Commission app.</span>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
