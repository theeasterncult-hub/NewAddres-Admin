import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import PropertyCard from '../components/PropertyCard';
import { useListingActions } from '../components/listingActions';
import { Badge, Button, Card, Checkbox, Empty, ErrorState, Loader, Pagination, Person, SearchInput, Select, useConfirm, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { navigate } from '../lib/router';
import {
  STATUS, adBadge, dateText, displayName, inr, isSale, keyFacts, listingHeadline, phoneText, priceText, statusLabel, timeAgo,
} from '../lib/format';
import { detailRowsFor } from '../lib/listingForm';

const TYPE_FILTERS = [
  { value: '', label: 'All types' },
  { value: 'Residential|Rent', label: 'Rent' },
  { value: 'Residential|Sale', label: 'Sale' },
  { value: 'Residential|PG/Hostel', label: 'PG / Hostel' },
  { value: 'Residential|Flatmates', label: 'Flatmates' },
  { value: 'Commercial|Rent', label: 'Commercial rent' },
  { value: 'Commercial|Sale', label: 'Commercial sale' },
  { value: 'Land/Plot|Resale', label: 'Plot / Land' },
];
const STATUS_FILTERS = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Live' },
  { value: 'paused', label: 'Paused' },
  { value: 'closed', label: 'Rented / Sold' },
];
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'price_asc', label: 'Price: low to high' },
];
const LIMIT = 25;

export default function Listings() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');
  const [locality, setLocality] = useState('');
  const [assisted, setAssisted] = useState(false);
  const [reported, setReported] = useState(false);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState([]);
  const q = useDebounced(search);
  const loc = useDebounced(locality);
  const [category, adType] = type ? type.split('|') : ['', ''];
  const { data, error, loading, reload } = useAsync(
    () => api.listings({ search: q, status, category, adType, locality: loc, assisted: assisted ? true : null, reported, sort, offset, limit: LIMIT }),
    [q, status, category, adType, loc, assisted, reported, sort, offset],
  );
  useEffect(() => {
    setOffset(0);
  }, [q, status, type, loc, assisted, reported, sort]);
  useEffect(() => setSelected([]), [data]);
  const actions = useListingActions(reload);
  const rows = data?.rows || [];
  const picked = rows.filter((r) => selected.includes(r.id));
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>All listings</h1>
          <p>Every property on Never Commission — search by title, locality, owner name, mobile number or listing ID.</p>
        </div>
        <Button variant="primary" icon="plusCircle" onClick={() => navigate('/owners')}>
          Post for owner
        </Button>
      </div>
      <Card pad={false}>
        <div className="filters">
          <SearchInput value={search} onChange={setSearch} placeholder="Search title, locality, owner, phone…" />
          <Select value={type} onChange={setType} options={TYPE_FILTERS} />
          <Select value={status} onChange={setStatus} options={STATUS_FILTERS} />
          <input className="input" style={{ width: 160 }} placeholder="Locality" value={locality} onChange={(e) => setLocality(e.target.value)} />
          <Select value={sort} onChange={setSort} options={SORTS} />
          <Checkbox checked={assisted} onChange={setAssisted}>
            <span className="small">Posted by Never Commission</span>
          </Checkbox>
          <Checkbox checked={reported} onChange={setReported}>
            <span className="small">Reported</span>
          </Checkbox>
        </div>
        {error ? (
          <div className="card-body">
            <ErrorState error={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="search" title="No listings match" text="Try clearing a filter." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={picked.length === rows.length}
                      onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
                    />
                  </th>
                  <th>Property</th>
                  <th>Price</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Activity</th>
                  <th>Posted</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const price = priceText(p);
                  return (
                    <tr key={p.id} className={`clickable ${selected.includes(p.id) ? 'selected' : ''}`} onClick={() => navigate(`/listings/${p.id}`)}>
                      <td onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" aria-label="Select" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
                      </td>
                      <td>
                        <div className="row" style={{ minWidth: 280 }}>
                          {p.images?.[0] ? <img className="thumb" src={p.images[0]} alt="" loading="lazy" /> : <div className="thumb-ph"><Icon name="home" /></div>}
                          <div style={{ minWidth: 0 }}>
                            <div className="semibold ellipsis" style={{ maxWidth: 300 }}>
                              {listingHeadline(p)}
                            </div>
                            <div className="tiny muted ellipsis" style={{ maxWidth: 300 }}>
                              {adBadge(p)} · {p.title}
                            </div>
                            <div className="row" style={{ gap: 4, marginTop: 2 }}>
                              {p.assisted ? <Badge tone="violet">Never Commission posted</Badge> : null}
                              {p.open_reports > 0 ? <Badge tone="red">{p.open_reports} report{p.open_reports === 1 ? '' : 's'}</Badge> : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="semibold" style={{ whiteSpace: 'nowrap' }}>
                        {price.main}
                        <span className="tiny muted"> {price.unit}</span>
                      </td>
                      <td>
                        <Person person={p.owner} />
                      </td>
                      <td>
                        <Badge tone={STATUS[p.status]?.tone} dot>
                          {statusLabel(p)}
                        </Badge>
                      </td>
                      <td className="small muted" style={{ whiteSpace: 'nowrap' }}>
                        <span title="Views">
                          <Icon name="eye" size="sm" /> {p.views}
                        </span>{' '}
                        <span title="Chats">
                          <Icon name="message" size="sm" /> {p.chats}
                        </span>{' '}
                        <span title="Calls">
                          <Icon name="phone" size="sm" /> {p.calls}
                        </span>
                      </td>
                      <td className="small muted" style={{ whiteSpace: 'nowrap' }}>
                        {timeAgo(p.created_at)}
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

      {picked.length ? (
        <div className="bulkbar">
          <b>{picked.length} selected</b>
          <span className="spacer" />
          <Button size="sm" variant="outline" icon="play" onClick={() => actions.setStatus(picked, 'active')}>
            Make live
          </Button>
          <Button size="sm" variant="outline" icon="pause" onClick={() => actions.setStatus(picked, 'paused')}>
            Pause
          </Button>
          <Button size="sm" variant="outline" icon="check" onClick={() => actions.setStatus(picked, 'closed')}>
            Rented / sold
          </Button>
          <Button size="sm" variant="danger-solid" icon="trash" onClick={() => actions.remove(picked)}>
            Delete
          </Button>
          <Button size="sm" variant="outline" icon="x" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ListingDetail({ params }) {
  const confirm = useConfirm();
  const toast = useToast();
  const { data: p, error, loading, reload } = useAsync(() => api.listing(params.id), [params.id]);
  const actions = useListingActions(reload);
  const [deleted, setDeleted] = useState(false);

  if (deleted) {
    return <Empty icon="trash" title="Listing deleted" text="The owner has been notified." action={<Button onClick={() => navigate('/listings')}>Back to listings</Button>} />;
  }
  if (loading && !p) return <Loader label="Loading listing…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!p) return null;

  const d = p.details || {};
  const facts = detailRowsFor(p);
  const price = priceText(p);
  const images = p.images || [];
  const openReports = (p.reports || []).filter((r) => r.status === 'open');

  const resolveReports = async (status) => {
    const answer = await confirm({
      title: status === 'actioned' ? 'Mark reports as actioned?' : 'Dismiss reports?',
      message: 'Reporters get an in-app update.',
      confirmText: status === 'actioned' ? 'Mark actioned' : 'Dismiss',
      input: { label: 'Internal note (optional)' },
    });
    if (!answer) return;
    try {
      await api.resolveReports(openReports.map((r) => r.id), status, answer.value);
      toast.success('Reports updated');
      reload();
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <span className="back-link" onClick={() => navigate('/listings')}>
        <Icon name="arrowLeft" size="sm" /> All listings
      </span>
      <div className="page-head">
        <div>
          <div className="row wrap" style={{ gap: 8, marginBottom: 6 }}>
            <Badge tone={STATUS[p.status]?.tone} dot>
              {statusLabel(p)}
            </Badge>
            <Badge tone="red">{adBadge(p)}</Badge>
            {p.assisted ? <Badge tone="violet">Posted by Never Commission{p.assisted_by ? ` · ${displayName(p.assisted_by)}` : ''}</Badge> : null}
            {openReports.length ? <Badge tone="red">{openReports.length} open report{openReports.length === 1 ? '' : 's'}</Badge> : null}
          </div>
          <h1>{listingHeadline(p)}</h1>
          <p>
            {p.title} · Posted {dateText(p.created_at)} · ID <span className="mono">{p.id}</span>
          </p>
        </div>
        <div className="row wrap">
          <Button icon="edit" onClick={() => navigate(`/owners/${p.owner_id}/edit/${p.id}`)}>
            Edit
          </Button>
          {p.status === 'active' ? (
            <Button icon="pause" onClick={() => actions.setStatus(p, 'paused')}>
              Pause
            </Button>
          ) : (
            <Button variant="soft" icon="play" onClick={() => actions.setStatus(p, 'active')}>
              Make live
            </Button>
          )}
          {p.status !== 'closed' ? (
            <Button icon="check" onClick={() => actions.setStatus(p, 'closed')}>
              {isSale(p) ? 'Mark sold' : 'Mark rented'}
            </Button>
          ) : null}
          <Button variant="danger" icon="trash" onClick={async () => (await actions.remove(p)) && setDeleted(true)}>
            Delete
          </Button>
        </div>
      </div>

      <div className="editor">
        <div className="stack" style={{ gap: 16 }}>
          <div className="gallery">
            {images[0] ? <img className="main-img" src={images[0]} alt="" /> : <div className="ph main-img" style={{ display: 'grid', placeItems: 'center' }}><Icon name="image" size="lg" /></div>}
            {images.slice(1, 3).map((u) => (
              <img key={u} src={u} alt="" style={{ height: 156 }} />
            ))}
          </div>
          {images.length > 3 ? (
            <div className="photos">
              {images.slice(3).map((u) => (
                <div className="photo" key={u}>
                  <img src={u} alt="" />
                </div>
              ))}
            </div>
          ) : null}
          <Card title="Overview">
            <div className="row wrap" style={{ gap: 28, marginBottom: 16 }}>
              <div>
                <div className="stat-value">
                  {price.main}
                  <span className="small muted"> {price.unit}</span>
                </div>
                <div className="small muted">{isSale(p) ? 'Expected price' : p.deposit > 0 ? `Deposit ${inr(p.deposit)}` : 'No deposit'}</div>
              </div>
              {keyFacts(p).map(([v, l]) => (
                <div key={l}>
                  <div className="bold">{v}</div>
                  <div className="small muted">{l}</div>
                </div>
              ))}
            </div>
            <p className="pre">{p.description}</p>
          </Card>
          <Card title="Details">
            <dl className="kv">
              <dt>Locality</dt>
              <dd>{[d.building, p.locality, 'Chennai', d.pincode].filter(Boolean).join(', ')}</dd>
              {d.landmark ? (
                <>
                  <dt>Landmark</dt>
                  <dd>{d.landmark}</dd>
                </>
              ) : null}
              <dt>Property type</dt>
              <dd>{p.property_type}</dd>
              <dt>Available from</dt>
              <dd>{dateText(p.available_from)}</dd>
              {p.purpose !== 'Commercial' && p.property_type !== 'Plot' ? (
                <>
                  <dt>Preferred tenants</dt>
                  <dd>{p.tenant}</dd>
                </>
              ) : null}
              {facts
                .filter(([label]) => !['Building / society name', 'Nearby landmark', 'PIN code'].includes(label))
                .map(([label, value]) => (
                  <FragmentRow key={label} label={label} value={value} />
                ))}
              {Array.isArray(d.room_rates) && d.room_rates.length ? (
                <>
                  <dt>Room options</dt>
                  <dd>
                    {d.room_rates.map((r) => (
                      <div key={r.type}>
                        {r.type}: {inr(r.rent)}/bed · deposit {inr(r.deposit)} · {r.beds} bed{r.beds === 1 ? '' : 's'}
                      </div>
                    ))}
                  </dd>
                </>
              ) : null}
              {(p.amenities || []).length ? (
                <>
                  <dt>Amenities</dt>
                  <dd>{p.amenities.join(', ')}</dd>
                </>
              ) : null}
              {typeof d.latitude === 'number' ? (
                <>
                  <dt>Map pin</dt>
                  <dd>
                    <a className="link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${d.latitude},${d.longitude}`}>
                      {d.latitude.toFixed(4)}, {d.longitude.toFixed(4)} <Icon name="external" size="sm" />
                    </a>
                  </dd>
                </>
              ) : null}
            </dl>
          </Card>
          <Card title={`Reports (${(p.reports || []).length})`} actions={openReports.length ? (
            <>
              <Button size="sm" onClick={() => resolveReports('dismissed')}>Dismiss</Button>
              <Button size="sm" variant="soft" onClick={() => resolveReports('actioned')}>Mark actioned</Button>
            </>
          ) : null} pad={false}>
            {(p.reports || []).length === 0 ? (
              <div className="card-body muted small">No one has reported this listing.</div>
            ) : (
              p.reports.map((r) => (
                <div key={r.id} className="list-row" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                  <Icon name="flag" />
                  <div style={{ flex: 1 }}>
                    <div className="pre">{r.reason}</div>
                    <div className="tiny muted">
                      {displayName(r.reporter)} · {phoneText(r.reporter?.phone)} · {timeAgo(r.created_at)}
                      {r.admin_note ? ` · Note: ${r.admin_note}` : ''}
                    </div>
                  </div>
                  <Badge tone={r.status === 'open' ? 'red' : r.status === 'actioned' ? 'green' : ''}>{r.status}</Badge>
                </div>
              ))
            )}
          </Card>
        </div>

        <aside className="editor-side">
          <Card title="Owner">
            <div className="stack">
              <Person person={p.owner} onClick={() => navigate(`/users/${p.owner_id}`)} />
              <div className="row wrap">
                <Button size="sm" icon="home" onClick={() => navigate(`/owners/${p.owner_id}`)}>
                  Owner’s listings
                </Button>
                <Button size="sm" icon="user" onClick={() => navigate(`/users/${p.owner_id}`)}>
                  Profile
                </Button>
              </div>
              <div className="small muted">{d.allow_calls === 'Yes' ? 'Seekers can call the owner (calls on).' : 'Chat only — number hidden from seekers.'}</div>
            </div>
          </Card>
          <Card title="Performance">
            <div className="grid g2" style={{ gap: 10 }}>
              {[
                ['eye', 'Views', p.views],
                ['heart', 'Shortlisted', p.saves],
                ['message', 'Chats', p.chats],
                ['phone', 'Calls', p.calls],
                ['calendar', 'Visits', p.visits],
              ].map(([icon, label, value]) => (
                <div key={label} className="row">
                  <span className="stat-icon tone-ink" style={{ width: 34, height: 34 }}>
                    <Icon name={icon} size="sm" />
                  </span>
                  <div>
                    <div className="bold">{value}</div>
                    <div className="tiny muted">{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <div>
            <div className="semibold small" style={{ marginBottom: 8 }}>
              How it looks in the app
            </div>
            <PropertyCard p={p} />
          </div>
        </aside>
      </div>
    </div>
  );
}

function FragmentRow({ label, value }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}
