import { useState } from 'react';
import Icon from '../components/Icon';
import LocalityInput from '../components/LocalityInput';
import { CardRow } from '../components/Cards';
import { Button, Loader } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { href, navigate } from '../lib/router';
import { BRANCHES, PLAY_URL, POPULAR_LOCALITIES } from '../lib/config';
import { SERVICE_META } from './Services';

const TABS = {
  rent: { label: 'Rent', subs: [['full', 'Full House'], ['pg', 'PG / Hostel'], ['flatmates', 'Flatmates']] },
  buy: { label: 'Buy', subs: [['full', 'Full House'], ['plot', 'Land / Plot']] },
  commercial: { label: 'Commercial', subs: [['rent', 'Rent'], ['buy', 'Buy']] },
};
const COMMERCIAL_TYPES = ['Office', 'Shop', 'Showroom', 'Warehouse', 'Co-working'];

export function HeroSearch() {
  const [tab, setTab] = useState('rent');
  const [sub, setSub] = useState('full');
  const [locality, setLocality] = useState('');
  const [beds, setBeds] = useState(0);
  const [gender, setGender] = useState('');
  const [type, setType] = useState('');

  const go = (loc = locality) => {
    const f = api.emptyFilter();
    f.locality = loc.trim();
    if (tab === 'rent') {
      f.category = 'Residential';
      f.adType = sub === 'pg' ? 'PG/Hostel' : sub === 'flatmates' ? 'Flatmates' : 'Rent';
    } else if (tab === 'buy') {
      f.category = sub === 'plot' ? 'Land/Plot' : 'Residential';
      f.adType = sub === 'plot' ? 'Resale' : 'Sale';
    } else {
      f.category = 'Commercial';
      f.adType = sub === 'buy' ? 'Sale' : 'Rent';
      f.propertyType = type;
    }
    if (sub === 'full') f.beds = beds;
    if (sub === 'pg' || sub === 'flatmates') f.gender = gender;
    navigate('/search', api.filterToQuery(f));
  };
  const switchTab = (t) => {
    setTab(t);
    setSub(TABS[t].subs[0][0]);
    setBeds(0);
    setGender('');
    setType('');
  };

  return (
    <div className="search-card">
      <div className="search-tabs" role="tablist">
        {Object.entries(TABS).map(([key, t]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => switchTab(key)}>
            {t.label}
          </button>
        ))}
      </div>
      <form
        className="search-body"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <div className="radio-row">
          {TABS[tab].subs.map(([key, label]) => (
            <label key={key}>
              <input type="radio" name="sub" checked={sub === key} onChange={() => setSub(key)} />
              {label}
            </label>
          ))}
        </div>
        <div className="search-row">
          <div className="grow">
            <LocalityInput big value={locality} onChange={setLocality} onPick={(l) => go(l)} placeholder="Search a locality in Chennai, e.g. Velachery, OMR" />
          </div>
          <Button type="submit" variant="primary" size="lg" icon="search">
            Search
          </Button>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          {sub === 'full'
            ? [1, 2, 3, 4].map((n) => (
                <button key={n} type="button" className={`pill sm ${beds === n ? 'on' : ''}`} onClick={() => setBeds(beds === n ? 0 : n)}>
                  {n === 4 ? '4+ BHK' : `${n} BHK`}
                </button>
              ))
            : null}
          {sub === 'pg' || sub === 'flatmates'
            ? [['Men', 'Boys'], ['Women', 'Girls'], ['', 'Anyone']].map(([value, label]) => (
                <button key={label} type="button" className={`pill sm ${gender === value ? 'on' : ''}`} onClick={() => setGender(value)}>
                  {label}
                </button>
              ))
            : null}
          {tab === 'commercial'
            ? COMMERCIAL_TYPES.map((t) => (
                <button key={t} type="button" className={`pill sm ${type === t ? 'on' : ''}`} onClick={() => setType(type === t ? '' : t)}>
                  {t}
                </button>
              ))
            : null}
          <span className="spacer" />
          <a className="small link" href="#/post">
            Are you an owner? Post FREE ad →
          </a>
        </div>
      </form>
    </div>
  );
}

function Section({ title, subtitle, more, children }) {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {more ? (
            <a className="see-all" href={more}>
              See all <Icon name="right" size="sm" />
            </a>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function Home() {
  const feeds = useAsync(async () => {
    const pick = async (fn) => {
      try {
        return await fn();
      } catch {
        return [];
      }
    };
    const [fresh, rent, sale, shared, commercial, stats] = await Promise.all([
      pick(() => api.freshListings({ limit: 10 })),
      pick(() => api.freshListings({ category: 'Residential', adType: 'Rent' })),
      pick(() => api.freshListings({ category: 'Residential', adType: 'Sale' })),
      pick(() => api.freshListings({ category: 'Residential', adType: 'PG/Hostel' })),
      pick(() => api.freshListings({ category: 'Commercial' })),
      pick(() => api.listingStats()),
    ]);
    return { fresh, rent, sale, shared, commercial, stats };
  }, []);
  const d = feeds.data;
  const countFor = (key) => {
    const s = d?.stats || {};
    return { rent: s.rent, buy: s.sale, pg: s.shared, flatmates: undefined, commercial: s.commercial, plots: undefined }[key];
  };

  return (
    <>
      <div className="hero-band">
        <div className="container">
          <h1>Zero-brokerage homes in Chennai.</h1>
          <p>Deal directly with owners — flats, houses, PGs, flatmates, offices and plots across 90+ localities.</p>
          <div className="hero-pills">
            <span><Icon name="checkCircle" size="sm" /> ₹0 brokerage</span>
            <span><Icon name="shield" size="sm" /> OTP-verified members</span>
            <span><Icon name="message" size="sm" /> Chat & call owners</span>
          </div>
        </div>
      </div>
      <div className="container search-wrap">
        <HeroSearch />
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head"><div><h2>Browse by category</h2></div></div>
          <div className="cat-grid">
            {BRANCHES.map((b) => (
              <a key={b.key} className="cat" href={href('/search', { c: b.c, a: b.a })}>
                <span className={`stat-icon tone-${b.tone}`}>
                  <Icon name={b.icon} />
                </span>
                {b.label}
                <small>{countFor(b.key) ? `${countFor(b.key)} listings` : b.blurb}</small>
              </a>
            ))}
          </div>
        </div>
      </section>

      {feeds.loading && !d ? <Loader label="Loading fresh listings…" /> : null}
      {d?.fresh?.length ? (
        <Section title="Fresh in Chennai" subtitle="Newest properties posted by owners" more={href('/search', { c: 'Residential', a: 'Rent' })}>
          <CardRow items={d.fresh} />
        </Section>
      ) : null}
      {d?.rent?.length ? (
        <Section title="Homes for rent" subtitle="Flats and independent houses, zero brokerage" more={href('/search', { c: 'Residential', a: 'Rent' })}>
          <CardRow items={d.rent} />
        </Section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="trust">
            <div className="item">
              <span className="stat-icon tone-green"><Icon name="rupee" /></span>
              <div>
                <b>Save brokerage</b>
                <span>Brokers in Chennai charge a month’s rent or 1–2% of the price. On DC it’s ₹0.</span>
              </div>
            </div>
            <div className="item">
              <span className="stat-icon tone-blue"><Icon name="shield" /></span>
              <div>
                <b>Verified mobile numbers</b>
                <span>Every member signs in with an OTP. Report fake listings in one tap.</span>
              </div>
            </div>
            <div className="item">
              <span className="stat-icon tone-brand"><Icon name="message" /></span>
              <div>
                <b>Talk to owners</b>
                <span>Chat, call (when the owner allows) and book visits right from the listing.</span>
              </div>
            </div>
            <div className="item">
              <span className="stat-icon tone-violet"><Icon name="pin" /></span>
              <div>
                <b>Only Chennai</b>
                <span>90+ localities, from Velachery and OMR to Anna Nagar and Tambaram.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {d?.sale?.length ? (
        <Section title="Homes for sale" subtitle="Buy directly from owners" more={href('/search', { c: 'Residential', a: 'Sale' })}>
          <CardRow items={d.sale} />
        </Section>
      ) : null}
      {d?.shared?.length ? (
        <Section title="PGs & hostels" subtitle="Beds and rooms with food and amenities" more={href('/search', { c: 'Residential', a: 'PG/Hostel' })}>
          <CardRow items={d.shared} />
        </Section>
      ) : null}
      {d?.commercial?.length ? (
        <Section title="Offices, shops & warehouses" subtitle="Commercial spaces for rent and sale" more={href('/search', { c: 'Commercial', a: 'Rent' })}>
          <CardRow items={d.commercial} />
        </Section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="owner-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <span className="badge red">For owners</span>
              <h2 style={{ marginTop: 10 }}>Rent or sell your property faster — for free</h2>
              <p>Post in 3 minutes. Get calls and chats from genuine tenants and buyers. No brokers will disturb you.</p>
              <ul>
                <li><Icon name="checkCircle" size="sm" /> Free listing for rent, sale, PG, flatmates, commercial and plots</li>
                <li><Icon name="checkCircle" size="sm" /> Choose chat-only or allow calls</li>
                <li><Icon name="checkCircle" size="sm" /> Track views, shortlists, chats and visits</li>
              </ul>
              <div style={{ marginTop: 20 }}>
                <Button variant="primary" size="lg" icon="plus" onClick={() => navigate('/post')}>
                  Post Free Property Ad
                </Button>
              </div>
            </div>
            <div className="steps" style={{ position: 'relative', zIndex: 1 }}>
              {[
                ['Sign in with your mobile', 'OTP login — takes 30 seconds.'],
                ['Add details & photos', 'Same simple form as the DC app.'],
                ['Get direct enquiries', 'Tenants and buyers reach you on DC.'],
              ].map(([t, s], i) => (
                <div className="step" key={t}>
                  <span className="section-num" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }}>{i + 1}</span>
                  <div>
                    <b style={{ color: '#fff' }}>{t}</b>
                    <span style={{ color: '#aeb4c0' }}>{s}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Section title="Popular localities in Chennai" subtitle="Tap to see homes for rent">
        <div className="loc-grid">
          {POPULAR_LOCALITIES.map((l) => (
            <a key={l} className="loc" href={href('/search', { c: 'Residential', a: 'Rent', loc: l })}>
              {l}
              <Icon name="right" size="sm" />
            </a>
          ))}
        </div>
      </Section>

      <Section title="How DC works" subtitle="Simple for tenants, buyers and owners">
        <div className="steps3">
          {[
            ['search', 'Search', 'Pick a locality and filters — BHK, budget, furnishing, PG for boys or girls and more.'],
            ['phone', 'Contact the owner', 'Get the owner’s number, chat on DC or request a visit. No broker in between.'],
            ['key', 'Move in', 'Agree directly with the owner. Need help? Book packers, agreements and cleaning on DC.'],
          ].map(([icon, t, s], i) => (
            <div className="card" key={t}>
              <div className="num">{i + 1}</div>
              <div className="row" style={{ gap: 8 }}>
                <Icon name={icon} />
                <b style={{ fontSize: 16 }}>{t}</b>
              </div>
              <p className="muted small" style={{ marginTop: 6 }}>{s}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Home services" subtitle="Trusted help for your move" more="#/services">
        <div className="cat-grid">
          {Object.entries(SERVICE_META).map(([name, m]) => (
            <a key={name} className="cat" href="#/services">
              <span className={`stat-icon tone-${m.tone}`}>
                <Icon name={m.icon} />
              </span>
              {name}
              <small>{m.short}</small>
            </a>
          ))}
          <a className="cat" href="#/tools">
            <span className="stat-icon tone-ink">
              <Icon name="calculator" />
            </span>
            EMI & area tools
            <small>Plan your budget</small>
          </a>
        </div>
      </Section>

      <section className="section" style={{ paddingBottom: 48 }}>
        <div className="container">
          <div className="card card-pad row wrap" style={{ gap: 18, justifyContent: 'space-between' }}>
            <div className="row" style={{ gap: 14 }}>
              <span className="stat-icon tone-brand" style={{ width: 54, height: 54 }}>
                <Icon name="smartphone" size="lg" />
              </span>
              <div>
                <b style={{ fontSize: 17 }}>DC on your phone</b>
                <div className="muted small">Same account on the app and the website — chats, shortlists and listings stay in sync.</div>
              </div>
            </div>
            {PLAY_URL ? (
              <a className="btn btn-dark btn-lg" href={PLAY_URL} target="_blank" rel="noreferrer">
                <Icon name="smartphone" /> Get it on Google Play
              </a>
            ) : (
              <span className="badge dark" style={{ padding: '8px 14px' }}>Android app coming to Google Play</span>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
