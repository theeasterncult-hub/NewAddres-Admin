import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import ListingForm from '../components/ListingForm';
import PropertyCard from '../components/PropertyCard';
import { ListingCardActions, useListingActions } from '../components/listingActions';
import {
  Avatar, Badge, Button, Card, Checkbox, CopyButton, Empty, ErrorState, Field, Input, Loader, PhoneInput, SearchInput, Tabs, useToast,
} from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync, useDebounced } from '../lib/hooks';
import { navigate } from '../lib/router';
import { ROLE_LABEL, dateText, displayName, isBanned, localPhone, phoneText, timeAgo } from '../lib/format';

function HowItWorks() {
  return (
    <Card title="How it works">
      <div className="steps">
        <div className="step">
          <span className="section-num">1</span>
          <div>
            <b>Enter the owner’s mobile & name</b>
            <span>No OTP is needed from them. Never Commission creates their account if it is new.</span>
          </div>
        </div>
        <div className="step">
          <span className="section-num">2</span>
          <div>
            <b>Post the property — same form as the app</b>
            <span>Rent, sale, PG, flatmates, commercial or plot, with photos.</span>
          </div>
        </div>
        <div className="step">
          <span className="section-num">3</span>
          <div>
            <b>Owner logs in to the Never Commission app with OTP</b>
            <span>They see only their own posts in My Listings and can edit, pause or mark rented.</span>
          </div>
        </div>
        <div className="step">
          <span className="section-num">4</span>
          <div>
            <b>Manage any time from here</b>
            <span>Enter the number again to edit or remove their posts.</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function LookupResult({ result, checking }) {
  if (checking) {
    return (
      <div className="callout">
        <span className="spinner" /> Checking this number…
      </div>
    );
  }
  if (!result) return null;
  if (result.error) {
    return (
      <div className="callout amber">
        <Icon name="alert" />
        <span>{result.error}</span>
      </div>
    );
  }
  if (!result.exists) {
    return (
      <div className="callout green">
        <Icon name="userPlus" />
        <span>
          <b>New number.</b> A Never Commission account will be created for {phoneText(result.phone)} — no OTP needed. When they log in to the app with this
          number, they will see the properties you post.
        </span>
      </div>
    );
  }
  const u = result.user;
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="row">
        <Avatar name={displayName(u)} seed={u.id} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <b>{displayName(u)}</b>
            <Badge tone="blue">Existing Never Commission member</Badge>
            {result.assisted ? <Badge tone="violet">Onboarded by Never Commission</Badge> : null}
            {result.team_role ? <Badge tone="dark">{ROLE_LABEL[result.team_role]}</Badge> : null}
            {isBanned(u) ? <Badge tone="red">Blocked</Badge> : null}
          </div>
          <div className="small muted">
            {phoneText(u.phone)} · Member since {dateText(u.created_at)} · {result.listings_total} listing{result.listings_total === 1 ? '' : 's'} (
            {result.listings_live} live)
          </div>
        </div>
      </div>
    </div>
  );
}

export function OwnerHome() {
  const toast = useToast();
  const { can } = useAdmin();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [lookup, setLookup] = useState(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const query = useDebounced(search);
  const recent = useAsync(() => api.assistedOwners(query, 12), [query]);
  const local = localPhone(phone);

  useEffect(() => {
    if (!local) {
      setLookup(null);
      return undefined;
    }
    let live = true;
    setChecking(true);
    api
      .ownerLookup(local)
      .then((r) => {
        if (!live) return;
        setLookup(r);
        if (r?.exists && r.user?.name) setName((n) => n || r.user.name);
      })
      .catch((e) => live && setLookup({ error: e.message }))
      .finally(() => live && setChecking(false));
    return () => {
      live = false;
    };
  }, [local]);

  const exists = Boolean(lookup?.exists);
  const proceed = async (e) => {
    e.preventDefault();
    if (!local) return toast.error('Enter a valid 10-digit mobile number.');
    if (checking) return undefined;
    if (exists) {
      navigate(`/owners/${lookup.user.id}`);
      return undefined;
    }
    if (name.trim().length < 2) return toast.error('Enter the owner’s name.');
    if (!consent) return toast.error('Confirm that the owner agreed to list on Never Commission.');
    setBusy(true);
    try {
      const r = await api.ensureOwner({ phone: local, name: name.trim(), consent: true, note: note.trim() });
      toast.success(r.created ? `Never Commission account created for ${name.trim()}` : 'Owner found');
      navigate(`/owners/${r.user_id}/new`);
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Badge tone="red">Owner assist</Badge>
          <h2 style={{ marginTop: 10 }}>Post a property for any owner</h2>
          <p>
            Enter their mobile number and name, then post exactly like the app. No OTP from the owner. When they log in to Never Commission with the same number,
            the posts are waiting in their My Listings — and only theirs.
          </p>
        </div>
      </div>

      <div className="grid g3">
        <Card className="span2" title="Owner details" subtitle="Enter a number to open an existing owner or create a new one.">
          <form className="stack" onSubmit={proceed}>
            <div className="form-grid">
              <Field label="Owner’s mobile number" required>
                <PhoneInput value={phone} onChange={setPhone} autoFocus />
              </Field>
              <Field label="Owner’s name" required={!exists} hint={exists ? 'Their own name in Never Commission is kept as it is.' : 'Shown to seekers as the owner’s first name.'}>
                <Input value={name} maxLength={80} placeholder="e.g. Lakshmi Narayanan" onChange={(e) => setName(e.target.value)} />
              </Field>
            </div>
            <LookupResult result={lookup} checking={checking} />
            {!exists ? (
              <>
                <Field label="Note for the team (optional)" hint="e.g. “Met at site, Velachery, 13 Nov”">
                  <Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <Checkbox checked={consent} onChange={setConsent}>
                  <span className="small">
                    The owner agreed to list on Never Commission (zero brokerage) and to receive enquiries on this number. They can log in any time with OTP to manage or
                    delete their listings.
                  </span>
                </Checkbox>
              </>
            ) : null}
            <div className="row wrap">
              <Button type="submit" variant="primary" size="lg" icon={exists ? 'right' : 'plusCircle'} loading={busy} disabled={!local || checking}>
                {exists ? 'Open owner & listings' : 'Create owner & post property'}
              </Button>
              {exists ? (
                <Button size="lg" icon="plus" onClick={() => navigate(`/owners/${lookup.user.id}/new`)}>
                  Post new property
                </Button>
              ) : null}
            </div>
          </form>
        </Card>
        <HowItWorks />
      </div>

      <Card
        title={can('admin') ? 'Owners onboarded by Never Commission' : 'Owners you onboarded'}
        subtitle="Newest first"
        pad={false}
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Name or number" />}
      >
        {recent.error ? (
          <div className="card-body">
            <ErrorState error={recent.error} onRetry={recent.reload} />
          </div>
        ) : recent.loading && !recent.data ? (
          <Loader />
        ) : (recent.data || []).length === 0 ? (
          <Empty icon="userPlus" title="No owners yet" text="Owners you post for will appear here for quick access." />
        ) : (
          (recent.data || []).map((o) => (
            <div key={o.user.id} className="list-row" onClick={() => navigate(`/owners/${o.user.id}`)}>
              <Avatar name={displayName(o.user)} seed={o.user.id} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="semibold ellipsis">{displayName(o.user)}</div>
                <div className="small muted">
                  {phoneText(o.user.phone)} · added {timeAgo(o.created_at)}
                  {o.onboarded_by ? ` by ${displayName(o.onboarded_by)}` : ''}
                </div>
              </div>
              <div className="stack sm hide-sm" style={{ alignItems: 'flex-end' }}>
                <Badge tone={o.listings_live ? 'green' : ''}>
                  {o.listings_live}/{o.listings_total} live
                </Badge>
                <span className="tiny muted">{o.last_sign_in_at ? `App login ${timeAgo(o.last_sign_in_at)}` : 'Not logged in yet'}</span>
              </div>
              <Icon name="right" />
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

export function OwnerPage({ params }) {
  const { can } = useAdmin();
  const owner = useAsync(() => api.owner(params.id), [params.id]);
  const listings = useAsync(() => api.listings({ owner: params.id, limit: 100 }), [params.id]);
  const [tab, setTab] = useState('all');
  const actions = useListingActions(() => {
    listings.reload();
    owner.reload();
  });
  const rows = useMemo(() => listings.data?.rows || [], [listings.data]);
  const shown = rows.filter((p) => tab === 'all' || p.status === tab);

  if (owner.loading && !owner.data) return <Loader label="Opening owner…" />;
  if (owner.error) return <ErrorState error={owner.error} onRetry={owner.reload} />;
  if (!owner.data) return <ErrorState error={{ message: 'Owner not found.' }} />;
  const o = owner.data;
  const u = o.user;
  const count = (s) => rows.filter((p) => p.status === s).length;

  return (
    <div className="stack" style={{ gap: 18 }}>
      <span className="back-link" onClick={() => navigate('/owners')}>
        <Icon name="arrowLeft" size="sm" /> Post for owner
      </span>
      <Card>
        <div className="owner-head">
          <Avatar name={displayName(u)} seed={u.id} size="lg" />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 21 }}>{displayName(u)}</h2>
              {o.assisted ? <Badge tone="violet">Onboarded by Never Commission</Badge> : <Badge tone="blue">Self-registered</Badge>}
              {isBanned(u) ? <Badge tone="red">Blocked</Badge> : null}
              {o.team_role ? <Badge tone="dark">{ROLE_LABEL[o.team_role]}</Badge> : null}
            </div>
            <div className="owner-meta">
              <span>
                <Icon name="phone" size="sm" /> {phoneText(u.phone)} <CopyButton text={`+${u.phone}`} label="Copy number" />
              </span>
              <span>
                <Icon name="calendar" size="sm" /> Never Commission account since {dateText(u.created_at)}
              </span>
              <span>
                <Icon name="user" size="sm" /> {u.last_sign_in_at ? `Last app login ${timeAgo(u.last_sign_in_at)}` : 'Has not logged in to the app yet'}
              </span>
              {o.onboarded_by ? (
                <span>
                  <Icon name="shield" size="sm" /> Onboarded by {displayName(o.onboarded_by)}
                </span>
              ) : null}
            </div>
          </div>
          <div className="row wrap">
            {can('admin') ? (
              <Button icon="user" onClick={() => navigate(`/users/${u.id}`)}>
                User profile
              </Button>
            ) : null}
            <Button variant="primary" icon="plus" onClick={() => navigate(`/owners/${u.id}/new`)}>
              Post new property
            </Button>
          </div>
        </div>
        {!u.last_sign_in_at ? (
          <div className="callout" style={{ marginTop: 16 }}>
            <Icon name="info" />
            <span>
              Ask {displayName(u).split(' ')[0]} to install the Never Commission app and log in with <b>{phoneText(u.phone)}</b> using OTP. Every property below will be in
              their <b>My Listings</b>, and they will not see their own posts in the search feed.
            </span>
          </div>
        ) : null}
      </Card>

      <div>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'all', label: 'All', count: rows.length },
            { value: 'active', label: 'Live', count: count('active') },
            { value: 'paused', label: 'Paused', count: count('paused') },
            { value: 'closed', label: 'Rented / Sold', count: count('closed') },
          ]}
        />
        {listings.error ? (
          <ErrorState error={listings.error} onRetry={listings.reload} />
        ) : listings.loading && !listings.data ? (
          <Loader />
        ) : shown.length === 0 ? (
          <Card>
            <Empty
              icon="home"
              title={rows.length ? 'Nothing in this tab' : 'No properties yet'}
              text={rows.length ? 'Try another tab.' : `Post the first property for ${displayName(u).split(' ')[0]}.`}
              action={
                !rows.length ? (
                  <Button variant="primary" icon="plus" onClick={() => navigate(`/owners/${u.id}/new`)}>
                    Post new property
                  </Button>
                ) : null
              }
            />
          </Card>
        ) : (
          <div className="cards">
            {shown.map((p) => (
              <PropertyCard
                key={p.id}
                p={p}
                onOpen={can('admin') ? () => navigate(`/listings/${p.id}`) : () => navigate(`/owners/${u.id}/edit/${p.id}`)}
                actions={<ListingCardActions p={p} ownerId={u.id} actions={actions} />}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function OwnerListingEditor({ params }) {
  const toast = useToast();
  const { refreshCounts } = useAdmin();
  const owner = useAsync(() => api.owner(params.id), [params.id]);
  const listing = useAsync(() => (params.pid ? api.listing(params.pid) : Promise.resolve(null)), [params.pid]);

  if ((owner.loading && !owner.data) || (listing.loading && listing.data === undefined)) return <Loader label="Loading…" />;
  if (owner.error) return <ErrorState error={owner.error} onRetry={owner.reload} />;
  if (listing.error) return <ErrorState error={listing.error} onRetry={listing.reload} />;
  if (!owner.data) return <ErrorState error={{ message: 'Owner not found.' }} />;
  const u = owner.data.user;
  const editing = Boolean(params.pid);
  const first = displayName(u).split(' ')[0];

  return (
    <div className="stack" style={{ gap: 16 }}>
      <span className="back-link" onClick={() => navigate(`/owners/${u.id}`)}>
        <Icon name="arrowLeft" size="sm" /> {displayName(u)}’s listings
      </span>
      <div className="page-head">
        <div>
          <h1>{editing ? 'Edit listing' : `Post a property for ${first}`}</h1>
          <p>
            {editing
              ? 'Changes show in the app immediately. The owner can also edit this listing from My Listings.'
              : `It will appear in ${first}’s My Listings when they log in with ${phoneText(u.phone)}.`}
          </p>
        </div>
      </div>
      <ListingForm
        key={params.pid || 'new'}
        owner={u}
        editing={editing}
        initial={listing.data || null}
        onCancel={() => navigate(`/owners/${u.id}`)}
        onSubmit={async (payload, note) => {
          await api.saveListing(params.pid, u.id, payload, note);
          toast.success(editing ? 'Listing updated' : `Posted for ${first}. They have been notified in the app.`);
          refreshCounts();
          navigate(`/owners/${u.id}`);
        }}
      />
    </div>
  );
}
