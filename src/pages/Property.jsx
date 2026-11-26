import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import Gallery from '../components/Gallery';
import { CardRow, HeartButton } from '../components/Cards';
import { Avatar, Badge, Button, Card, Empty, ErrorState, Loader, Modal, useConfirm, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useSession } from '../lib/session';
import { useAsync } from '../lib/hooks';
import { href, navigate } from '../lib/router';
import { branchOf } from '../lib/config';
import {
  adBadge, availableText, compactInr, dateText, emi, floorLabel, inr, isSale, keyFacts, listingHeadline, phoneText, priceText, pricePerSqft, timeAgo,
} from '../lib/format';
import { detailRowsFor } from '../lib/listingForm';

// Already shown in the overview above or in the visit panel, so not repeated.
const HIDDEN_LABELS = new Set(['Floor', 'Total floors', 'BHK', 'Bathrooms', 'Built-up area (sq.ft)', 'Furnishing', 'Preferred tenants', 'Available for visits', 'Any time of day', 'Visits from', 'Visits until']);
const REASONS = {
  chat_only: 'This owner prefers chat. Send them a message instead.',
  limit: 'You have reached today’s limit for owner numbers. Try tomorrow or use chat.',
  blocked: 'You cannot contact this owner.',
  own: 'This is your own listing.',
  no_phone: 'The owner has not verified a number yet. Please use chat.',
  unavailable: 'This property is no longer available.',
  signin: 'Please sign in first.',
};

function VisitModal({ p, open, onClose }) {
  const toast = useToast();
  const d = p.details || {};
  const days = useMemo(() => {
    const out = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const dow = day.getDay();
      if (d.visit_days === 'Weekdays' && (dow === 0 || dow === 6)) continue;
      if (d.visit_days === 'Weekends' && dow !== 0 && dow !== 6) continue;
      out.push(day);
    }
    return out.slice(0, 10);
  }, [d.visit_days]);
  const start = parseInt(String(d.visit_start || '09:00').slice(0, 2), 10) || 9;
  const end = parseInt(String(d.visit_end || '19:00').slice(0, 2), 10) || 19;
  const [day, setDay] = useState(0);
  const [hour, setHour] = useState(null);
  const [busy, setBusy] = useState(false);
  const chosen = days[day];
  const hours = [];
  for (let h = start; h < end; h++) {
    const at = new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), h, 0);
    if (at > new Date(Date.now() + 30 * 60000)) hours.push(h);
  }
  const fmtHour = (h) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'AM' : 'PM'}`;
  const isToday = (x) => x.toDateString() === new Date().toDateString();
  const groups = [
    { key: 'Morning', icon: 'clock', slots: hours.filter((h) => h < 12) },
    { key: 'Afternoon', icon: 'clock', slots: hours.filter((h) => h >= 12 && h < 17) },
    { key: 'Evening', icon: 'clock', slots: hours.filter((h) => h >= 17) },
  ].filter((g) => g.slots.length);
  const submit = async () => {
    setBusy(true);
    try {
      await api.requestVisit(p, new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), hour, 0));
      toast.success('Visit requested. The owner will confirm it — check Visits.');
      onClose();
    } catch (e) {
      toast.error(String(e.code) === '23505' ? 'You already requested this time slot.' : api.friendly(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule a visit"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="calendar" disabled={hour === null} loading={busy} onClick={submit}>
            Request visit — FREE
          </Button>
        </>
      }
    >
      <div className="visit-sheet">
        <div className="visit-head">
          {p.images?.[0] ? <img src={p.images[0]} alt="" /> : <span className="visit-thumb"><Icon name="home" /></span>}
          <div style={{ minWidth: 0 }}>
            <div className="semibold ellipsis">{p.title}</div>
            <div className="tiny muted">{[p.locality, 'Chennai'].filter(Boolean).join(', ')}</div>
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          {d.shown_by ? `${d.shown_by} will show you around. ` : 'Visiting is free. '}
          Pick a day and time that suits you — the owner confirms it.
        </p>

        <div className="visit-label"><Icon name="calendar" size="sm" /> Choose a day</div>
        <div className="day-row">
          {days.map((x, i) => (
            <button key={x.toISOString()} type="button" className={`day-chip ${i === day ? 'on' : ''}`} onClick={() => { setDay(i); setHour(null); }}>
              <span className="day-dow">{isToday(x) ? 'Today' : x.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <span className="day-num">{x.getDate()}</span>
              <span className="day-mon">{x.toLocaleDateString('en-IN', { month: 'short' })}</span>
            </button>
          ))}
        </div>

        <div className="visit-label"><Icon name="clock" size="sm" /> Choose a time</div>
        {groups.length ? (
          <div className="stack" style={{ gap: 12 }}>
            {groups.map((g) => (
              <div key={g.key}>
                <div className="slot-group-title">{g.key}</div>
                <div className="slot-row">
                  {g.slots.map((h) => (
                    <button key={h} type="button" className={`slot ${hour === h ? 'on' : ''}`} onClick={() => setHour(h)}>
                      {fmtHour(h)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted">No slots left on this day — pick another day above.</p>
        )}

        {hour !== null ? (
          <div className="visit-summary">
            <Icon name="check" />
            <span>Visiting <b>{isToday(chosen) ? 'today' : chosen.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</b> at <b>{fmtHour(hour)}</b></span>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function ContactModal({ contact, onClose, onChat }) {
  const toast = useToast();
  if (!contact) return null;
  const pretty = phoneText(contact.phone);
  return (
    <Modal open onClose={onClose} title="Owner details">
      <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Avatar name={contact.name} seed={contact.phone} size="lg" />
        <div>
          <div className="bold" style={{ fontSize: 18 }}>{contact.name}</div>
          <div className="small muted">Property owner · zero brokerage</div>
        </div>
        <div className="card" style={{ padding: '12px 18px', fontSize: 22, fontWeight: 800, letterSpacing: '.5px' }}>{pretty}</div>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          <a className="btn btn-primary" href={`tel:${contact.phone}`}>
            <Icon name="phone" /> Call owner
          </a>
          <Button
            icon="copy"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(contact.phone);
                toast.success('Number copied');
              } catch {
                toast.error('Could not copy — note the number above.');
              }
            }}
          >
            Copy number
          </Button>
          <Button icon="message" onClick={onChat}>Chat</Button>
        </div>
        <div className="notice" style={{ textAlign: 'left' }}>
          <Icon name="shield" />
          <span>Never pay any advance or token amount before visiting the property and checking documents. The owner is notified that you viewed their number.</span>
        </div>
      </div>
    </Modal>
  );
}

export default function Property({ params, query }) {
  const toast = useToast();
  const confirm = useConfirm();
  const { uid, requireAuth } = useSession();
  const { data: p, error, loading, reload } = useAsync(() => api.getListing(params.id), [params.id, uid]);
  const owner = useAsync(() => (p && uid ? api.ownerCard(p.id) : Promise.resolve(null)), [p?.id, uid]);
  const similar = useAsync(() => (p ? api.similarListings(p) : Promise.resolve([])), [p?.id]);
  const [contact, setContact] = useState(null);
  const [visit, setVisit] = useState(false);
  const [busy, setBusy] = useState('');
  const mine = Boolean(p && uid && p.owner_id === uid);

  useEffect(() => {
    if (p) {
      document.title = `${listingHeadline(p)} | DC — Zero Brokerage`;
      if (!mine) api.recordView(p.id);
    }
  }, [p?.id, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const getOwner = async () => {
    if (!(await requireAuth('Sign in to see the owner’s phone number'))) return;
    setBusy('contact');
    try {
      const r = await api.revealContact(p.id);
      if (r?.allowed) setContact({ name: r.name || 'Owner', phone: r.phone });
      else toast.info(REASONS[r?.reason] || 'This listing is not available for calls right now.');
    } catch (e) {
      toast.error(api.friendly(e));
    } finally {
      setBusy('');
    }
  };
  const chat = async () => {
    if (!(await requireAuth('Sign in to chat with the owner'))) return;
    setBusy('chat');
    try {
      const id = await api.openConversation(p);
      navigate(`/chats/${id}`);
    } catch (e) {
      toast.error(api.friendly(e));
    } finally {
      setBusy('');
    }
  };
  const book = async () => {
    if (!(await requireAuth('Sign in to schedule a visit'))) return;
    setVisit(true);
  };
  const report = async () => {
    if (!(await requireAuth('Sign in to report this listing'))) return;
    const answer = await confirm({
      title: 'Report this listing',
      message: 'Tell us what is wrong. Our team reviews every report.',
      input: { label: 'Reason', required: true, multiline: true, placeholder: 'e.g. Broker asking for commission / wrong price / fake photos' },
      confirmText: 'Submit report',
    });
    if (!answer) return;
    if (answer.value.length < 5) return toast.error('Please write a little more detail.');
    try {
      await api.reportListing(p.id, answer.value);
      toast.success('Thanks — our team will review this listing.');
    } catch (e) {
      toast.error(String(e.code) === '23505' ? 'You have already reported this listing.' : api.friendly(e));
    }
    return undefined;
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('?')[0]);
      toast.success('Link copied — share it on WhatsApp or anywhere.');
    } catch {
      toast.info(window.location.href.split('?')[0]);
    }
  };

  useEffect(() => {
    if (p && !mine && query.get('contact') === '1') getOwner();
  }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !p) return <div className="page-body"><Loader label="Loading property…" /></div>;
  if (error) return <div className="page-body"><div className="container"><ErrorState error={{ message: api.friendly(error) }} onRetry={reload} /></div></div>;
  if (!p) {
    return (
      <div className="page-body">
        <div className="container">
          <Card>
            <Empty icon="home" title="This property is no longer available" text="The owner may have rented it out or paused the ad. Browse other zero-brokerage homes in Chennai." action={<Button variant="primary" onClick={() => navigate('/search', { c: 'Residential', a: 'Rent' })}>Browse properties</Button>} />
          </Card>
        </div>
      </div>
    );
  }

  const d = p.details || {};
  const sale = isSale(p);
  const price = priceText(p);
  const per = pricePerSqft(p);
  const branch = branchOf(p.listing_category, p.ad_type);
  const overview = [
    ['Property type', p.property_type],
    p.purpose !== 'Commercial' && p.property_type !== 'Plot' && p.purpose !== 'PG' ? ['BHK', p.bedrooms === 0 ? '1 RK' : `${p.bedrooms} BHK`] : null,
    p.property_type !== 'Plot' ? ['Bathrooms', String(p.bathrooms)] : null,
    p.area_sqft ? [p.property_type === 'Plot' ? 'Plot area' : 'Built-up area', `${p.area_sqft} sq.ft`] : null,
    floorLabel(d) ? ['Floor', floorLabel(d)] : null,
    p.property_type !== 'Plot' ? ['Furnishing', p.furnishing] : null,
    !sale && p.purpose !== 'Commercial' && p.property_type !== 'Plot' ? ['Preferred tenants', p.tenant] : null,
    [sale ? 'Possession date' : 'Available from', availableText(p.available_from)],
    ...detailRowsFor(p).filter(([label]) => !HIDDEN_LABELS.has(label)),
  ].filter(Boolean);
  const facts = [...keyFacts(p), [availableText(p.available_from), sale ? 'Possession' : 'Available']];
  const factIcons = ['maximize', 'home', 'users', 'calendar'];
  const monthly = sale ? emi(p.price * 0.8, 8.5, 20) : 0;
  const mapUrl = typeof d.latitude === 'number' ? `https://www.google.com/maps?q=${d.latitude},${d.longitude}` : `https://www.google.com/maps/search/${encodeURIComponent(`${p.locality}, Chennai`)}`;

  const actions = (
    <div className="stack sm">
      <Button variant="primary" size="lg" block icon="phone" loading={busy === 'contact'} onClick={getOwner}>
        Get Owner Details
      </Button>
      <div className="row">
        <Button block icon="message" loading={busy === 'chat'} onClick={chat}>
          Chat
        </Button>
        <Button block icon="calendar" onClick={book}>
          Visit
        </Button>
      </div>
    </div>
  );

  return (
    <div className="page-body white">
      <div className="container">
        <div className="crumbs">
          <a href="#/">Home</a> ›<a href={href('/search', { c: p.listing_category, a: p.ad_type })}>{branch.label}</a> ›
          <a href={href('/search', { c: p.listing_category, a: p.ad_type, loc: p.locality })}>{p.locality}</a> ›<span>{listingHeadline(p)}</span>
        </div>
        {mine ? (
          <div className="callout" style={{ marginBottom: 16, alignItems: 'center' }}>
            <Icon name="info" />
            <span style={{ flex: 1 }}>
              This is your listing{p.status !== 'active' ? ` (${p.status === 'paused' ? 'paused — hidden from seekers' : 'rented / sold'})` : ''}. Seekers see the contact buttons here.
            </span>
            <Button size="sm" icon="edit" onClick={() => navigate(`/post/${p.id}`)}>Edit</Button>
            <Button size="sm" onClick={() => navigate('/my-listings')}>My listings</Button>
          </div>
        ) : null}

        <div className="detail-head">
          <div style={{ minWidth: 0 }}>
            <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}>
              <Badge tone="red">{adBadge(p)}</Badge>
              <Badge tone="green"><Icon name="checkCircle" size="sm" /> Zero brokerage</Badge>
              <span className="tiny muted">Posted {timeAgo(p.created_at)}</span>
            </div>
            <h1>{listingHeadline(p)}</h1>
            <div className="hcard-sub" style={{ marginTop: 6, fontSize: 14 }}>
              <Icon name="pin" size="sm" />
              {[d.building, p.locality, 'Chennai', d.pincode].filter(Boolean).join(', ')}
            </div>
          </div>
          <div className="price-box">
            <div className="big">
              {price.main}
              {price.unit ? <span className="small muted"> {price.unit}</span> : null}
            </div>
            <div className="small muted">
              {sale ? (per ? `${inr(per)} per sq.ft` : 'Expected price') : p.deposit > 0 ? `Deposit ${inr(p.deposit)}` : 'No deposit mentioned'}
              {d.negotiable === 'Yes' ? ' · Negotiable' : ''}
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8, gap: 6 }}>
              <HeartButton id={p.id} className="btn btn-outline icon-btn" />
              <button type="button" className="btn btn-outline icon-btn" title="Share" aria-label="Share" onClick={share}>
                <Icon name="share" />
              </button>
            </div>
          </div>
        </div>

        <div className="detail-grid">
          <div className="stack" style={{ gap: 18 }}>
            <Gallery images={p.images || []} title={listingHeadline(p)} />
            <div className="facts-strip">
              {facts.map(([value, label], i) => (
                <div key={label}>
                  <span className="stat-icon tone-ink" style={{ width: 36, height: 36 }}>
                    <Icon name={factIcons[i] || 'info'} size="sm" />
                  </span>
                  <div className="fact-text">
                    <b title={value}>{value}</b>
                    <span>{label}</span>
                  </div>
                </div>
              ))}
            </div>

            <Card title="Overview">
              <div className="overview">
                {overview.map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
            </Card>

            {Array.isArray(d.room_rates) && d.room_rates.length ? (
              <Card title="Room options" pad={false}>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Sharing</th>
                        <th>Rent / bed</th>
                        <th>Deposit</th>
                        <th>Beds free</th>
                        <th>Includes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.room_rates.map((r) => (
                        <tr key={r.type}>
                          <td className="semibold">{r.type}</td>
                          <td>{inr(r.rent)}</td>
                          <td>{inr(r.deposit)}</td>
                          <td>{r.beds}</td>
                          <td className="small">{(r.amenities || []).join(', ') || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : null}

            {(p.amenities || []).length ? (
              <Card title="Amenities">
                <div className="amenity-grid">
                  {p.amenities.map((a) => (
                    <div className="amenity" key={a}>
                      <Icon name="check" size="sm" /> {a}
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            <Card title="About this property">
              <p className="pre" style={{ lineHeight: 1.7 }}>{p.description}</p>
            </Card>

            <Card title="Location">
              <div className="stack sm">
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <Icon name="pin" />
                  <div>
                    <div className="semibold">{[d.building, p.locality, 'Chennai'].filter(Boolean).join(', ')}{d.pincode ? ` – ${d.pincode}` : ''}</div>
                    {d.landmark ? <div className="small muted">Near {d.landmark}</div> : null}
                  </div>
                </div>
                <div>
                  <a className="btn btn-outline btn-sm" href={mapUrl} target="_blank" rel="noreferrer">
                    <Icon name="map" size="sm" /> Open in Google Maps
                  </a>
                </div>
                <p className="tiny muted">The owner shares the exact door number when you arrange a visit.</p>
              </div>
            </Card>

            {d.shown_by || d.visit_days ? (
              <Card title="Visiting">
                <div className="overview">
                  {d.shown_by ? <div><span>Shown by</span><b>{d.shown_by}</b></div> : null}
                  {d.visit_days ? <div><span>Visit days</span><b>{d.visit_days}</b></div> : null}
                  {d.visit_start && d.visit_end ? <div><span>Visit hours</span><b>{d.visit_start} – {d.visit_end}</b></div> : null}
                </div>
              </Card>
            ) : null}

            {!mine ? (
              <div className="row small muted" style={{ gap: 6 }}>
                <Icon name="flag" size="sm" />
                <span>Something wrong with this ad?</span>
                <button type="button" className="link" style={{ border: 0, background: 'none', padding: 0 }} onClick={report}>
                  Report listing
                </button>
              </div>
            ) : null}
          </div>

          <aside className="detail-side">
            <Card pad={false}>
              <div className="contact-card">
                <div className="owner">
                  <Avatar name={owner.data?.name || 'Owner'} seed={p.owner_id} />
                  <div style={{ minWidth: 0 }}>
                    <div className="semibold">{owner.data?.name || 'Property owner'}</div>
                    <div className="tiny muted">
                      {owner.data ? `On DC since ${dateText(owner.data.member_since)} · ${owner.data.active_listings} active listing${owner.data.active_listings === 1 ? '' : 's'}` : 'Sign in to see owner details'}
                    </div>
                  </div>
                </div>
                {mine ? (
                  <Button block icon="edit" onClick={() => navigate(`/post/${p.id}`)}>Edit your listing</Button>
                ) : (
                  actions
                )}
                <div className="zero-strip" style={{ marginTop: 12 }}>
                  <Icon name="checkCircle" />
                  <span>₹0 brokerage — you deal directly with the owner.</span>
                </div>
                {!mine ? (
                  <p className="tiny muted" style={{ marginTop: 10 }}>
                    {d.allow_calls === 'Yes' ? 'The owner accepts calls from signed-in members.' : 'The owner prefers chat. Their number stays private.'}
                  </p>
                ) : null}
              </div>
            </Card>
            {sale ? (
              <Card title="Home loan estimate">
                <div className="bold" style={{ fontSize: 20 }}>{inr(Math.round(monthly))}<span className="small muted"> /month</span></div>
                <p className="tiny muted" style={{ marginTop: 4 }}>80% loan of {compactInr(Math.round(p.price * 0.8))} at 8.5% for 20 years.</p>
                <a className="link small" href={href('/tools', { amount: Math.round(p.price * 0.8) })}>Calculate your EMI →</a>
              </Card>
            ) : null}
            <Card title="Stay safe">
              <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                <li>Visit the property before paying anything.</li>
                <li>Check ownership documents and ID.</li>
                <li>DC never asks you to pay brokerage.</li>
              </ul>
            </Card>
          </aside>
        </div>

        {(similar.data || []).length ? (
          <section className="section">
            <div className="section-head">
              <div>
                <h2>Similar properties</h2>
                <p>More {branch.label.toLowerCase()} options in Chennai</p>
              </div>
              <a className="see-all" href={href('/search', { c: p.listing_category, a: p.ad_type })}>See all <Icon name="right" size="sm" /></a>
            </div>
            <CardRow items={similar.data} />
          </section>
        ) : null}
      </div>

      {!mine ? (
        <div className="sticky-cta">
          <Button icon="message" onClick={chat}>Chat</Button>
          <Button variant="primary" icon="phone" loading={busy === 'contact'} onClick={getOwner}>Get Owner Details</Button>
        </div>
      ) : null}
      <ContactModal contact={contact} onClose={() => setContact(null)} onChat={() => { setContact(null); chat(); }} />
      {visit ? <VisitModal p={p} open={visit} onClose={() => setVisit(false)} /> : null}
    </div>
  );
}
