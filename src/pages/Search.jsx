import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import LocalityInput from '../components/LocalityInput';
import { ResultCard } from '../components/Cards';
import { Button, Card, Checkbox, Chips, ErrorState, Input, Loader, Pills, Select, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { BRANCHES, branchOf } from '../lib/config';
import { compactInr } from '../lib/format';
import { OPTIONS, apartmentTypesFor } from '../lib/listingForm';

const BUDGETS = {
  rent: [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000, 200000],
  sale: [2000000, 3000000, 4000000, 6000000, 8000000, 10000000, 15000000, 20000000, 30000000, 50000000],
  pg: [3000, 5000, 7000, 10000, 12000, 15000, 20000],
  commercial: [10000, 25000, 50000, 100000, 200000, 500000],
};
const budgetKind = (f) => (f.adType === 'Sale' || f.adType === 'Resale' ? 'sale' : f.adType === 'PG/Hostel' || f.adType === 'Flatmates' ? 'pg' : f.category === 'Commercial' ? 'commercial' : 'rent');
const QUICK_AMENITIES = ['Parking', 'Lift', 'Power backup', 'Security', 'Gated community', 'Gym', 'Swimming pool', 'Pet friendly', 'Wi-Fi', 'Food included'];
const BRANCH_OPTIONS = [
  ...BRANCHES.filter((b) => b.key !== 'commercial').map((b) => ({ value: `${b.c}|${b.a}`, label: b.label })),
  { value: 'Commercial|Rent', label: 'Commercial rent' },
  { value: 'Commercial|Sale', label: 'Commercial buy' },
];

export function branchTitle(f, n) {
  const one = n === 1;
  if (f.category === 'Land/Plot') return one ? 'Plot for sale' : 'Plots for sale';
  if (f.category === 'Commercial') {
    const what = one ? 'Commercial property' : 'Commercial properties';
    return f.adType === 'Sale' ? `${what} for sale` : `${what} for rent`;
  }
  if (one) return { Rent: 'Home for rent', Sale: 'Home for sale', 'PG/Hostel': 'PG / hostel', Flatmates: 'Flatmate room' }[f.adType] || 'Property';
  return { Rent: 'Homes for rent', Sale: 'Homes for sale', 'PG/Hostel': 'PGs & hostels', Flatmates: 'Flatmate rooms' }[f.adType] || 'Properties';
}

function FilterPanel({ f, set }) {
  const kind = budgetKind(f);
  const budgets = BUDGETS[kind];
  const types = apartmentTypesFor(f.category, f.adType);
  const sale = f.adType === 'Sale' || f.adType === 'Resale';
  const homes = f.category === 'Residential' && (f.adType === 'Rent' || f.adType === 'Sale');
  const shared = f.adType === 'PG/Hostel' || f.adType === 'Flatmates';
  return (
    <>
      <div className="filter-group">
        <h4>Looking for</h4>
        <Select
          value={`${f.category}|${f.adType}`}
          onChange={(v) => {
            const [c, a] = v.split('|');
            set({ category: c, adType: a, propertyType: '', minPrice: 0, maxPrice: 0, gender: '', tenant: '', readyToMove: false, beds: 0 });
          }}
          options={BRANCH_OPTIONS}
        />
      </div>
      {types.length > 1 ? (
        <div className="filter-group">
          <h4>Property type</h4>
          <Pills size="sm" value={f.propertyType} onChange={(v) => set({ propertyType: v })} options={[{ value: '', label: 'Any' }, ...types]} />
        </div>
      ) : null}
      {homes ? (
        <div className="filter-group">
          <h4>BHK</h4>
          <Pills size="sm" value={f.beds} onChange={(v) => set({ beds: v })} options={[{ value: 0, label: 'Any' }, { value: 1, label: '1+' }, { value: 2, label: '2+' }, { value: 3, label: '3+' }, { value: 4, label: '4+' }]} />
        </div>
      ) : null}
      {shared ? (
        <div className="filter-group">
          <h4>{f.adType === 'PG/Hostel' ? 'PG for' : 'Flatmate wanted'}</h4>
          <Pills size="sm" value={f.gender} onChange={(v) => set({ gender: v })} options={[{ value: '', label: 'Anyone' }, { value: 'Men', label: 'Boys / Men' }, { value: 'Women', label: 'Girls / Women' }]} />
        </div>
      ) : null}
      <div className="filter-group">
        <h4>Budget</h4>
        <div className="row">
          <Select value={String(f.minPrice)} onChange={(v) => set({ minPrice: Number(v) })} options={[{ value: '0', label: 'No min' }, ...budgets.map((b) => ({ value: String(b), label: compactInr(b) }))]} />
          <span className="muted">to</span>
          <Select value={String(f.maxPrice)} onChange={(v) => set({ maxPrice: Number(v) })} options={[{ value: '0', label: 'No max' }, ...budgets.map((b) => ({ value: String(b), label: compactInr(b) }))]} />
        </div>
      </div>
      {f.category !== 'Land/Plot' ? (
        <div className="filter-group">
          <h4>Furnishing</h4>
          <Pills size="sm" value={f.furnishing} onChange={(v) => set({ furnishing: v })} options={[{ value: '', label: 'Any' }, ...OPTIONS.furnishing]} />
        </div>
      ) : null}
      {f.category === 'Residential' && f.adType === 'Rent' ? (
        <div className="filter-group">
          <h4>Preferred tenants</h4>
          <Pills size="sm" value={f.tenant} onChange={(v) => set({ tenant: v })} options={[{ value: '', label: 'Any' }, ...OPTIONS.tenant.filter((t) => t !== 'Anyone')]} />
        </div>
      ) : null}
      <div className="filter-group">
        <h4>{f.category === 'Land/Plot' ? 'Plot area (sq.ft)' : 'Built-up area (sq.ft)'}</h4>
        <div className="row">
          <Input inputMode="numeric" placeholder="Min" value={f.minArea || ''} onChange={(e) => set({ minArea: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          <span className="muted">to</span>
          <Input inputMode="numeric" placeholder="Max" value={f.maxArea || ''} onChange={(e) => set({ maxArea: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
        </div>
      </div>
      <div className="filter-group">
        <h4>Amenities</h4>
        <Chips options={QUICK_AMENITIES} value={f.amenities} onChange={(v) => set({ amenities: v })} />
      </div>
      <div className="filter-group stack sm">
        {sale && f.category !== 'Land/Plot' ? (
          <Checkbox checked={f.readyToMove} onChange={(v) => set({ readyToMove: v })}>
            Ready to move
          </Checkbox>
        ) : null}
        <Checkbox checked={f.withPhotos} onChange={(v) => set({ withPhotos: v })}>
          With photos only
        </Checkbox>
      </div>
    </>
  );
}

function activeChips(f) {
  const out = [];
  if (f.propertyType) out.push(['propertyType', f.propertyType, '']);
  if (f.beds) out.push(['beds', `${f.beds}+ BHK`, 0]);
  if (f.gender) out.push(['gender', f.gender === 'Men' ? 'Boys / Men' : 'Girls / Women', '']);
  if (f.minPrice || f.maxPrice) out.push(['budget', `${f.minPrice ? compactInr(f.minPrice) : '₹0'} – ${f.maxPrice ? compactInr(f.maxPrice) : 'any'}`, null]);
  if (f.furnishing) out.push(['furnishing', f.furnishing, '']);
  if (f.tenant) out.push(['tenant', `For ${f.tenant}`, '']);
  if (f.minArea || f.maxArea) out.push(['area', `${f.minArea || 0}–${f.maxArea || 'any'} sq.ft`, null]);
  f.amenities.forEach((a) => out.push(['amenity', a, a]));
  if (f.readyToMove) out.push(['readyToMove', 'Ready to move', false]);
  if (f.withPhotos) out.push(['withPhotos', 'With photos', false]);
  if (f.query) out.push(['query', `“${f.query}”`, '']);
  return out;
}

export default function Search({ query }) {
  const toast = useToast();
  const { requireAuth, uid } = useSession();
  const key = query.toString();
  const f = useMemo(() => api.filterFromQuery(query), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [locality, setLocality] = useState(f.locality);
  const [sheet, setSheet] = useState(false);
  const [state, setState] = useState({ rows: [], total: 0, page: 0, loading: true, more: false, error: null });

  useEffect(() => setLocality(f.locality), [f.locality]);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .searchListings(f, 0)
      .then((r) => live && setState({ rows: r.rows, total: r.total, page: 0, loading: false, more: false, error: null }))
      .catch((e) => live && setState((s) => ({ ...s, loading: false, error: e })));
    return () => {
      live = false;
    };
  }, [key, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => navigate('/search', api.filterToQuery({ ...f, ...patch }), { replace: true });
  const loadMore = async () => {
    setState((s) => ({ ...s, more: true }));
    try {
      const r = await api.searchListings(f, state.page + 1);
      setState((s) => ({ ...s, rows: [...s.rows, ...r.rows], total: r.total, page: s.page + 1, more: false }));
    } catch (e) {
      toast.error(api.friendly(e));
      setState((s) => ({ ...s, more: false }));
    }
  };
  const saveAlert = async () => {
    if (!(await requireAuth('Sign in to get alerts for new matching properties'))) return;
    const label = `${branchOf(f.category, f.adType).label} · ${f.locality ? `${f.locality}, ` : ''}Chennai`;
    try {
      await api.saveSearch(f, label);
      toast.success('Alert saved. We’ll notify you when new matching properties are posted.');
    } catch (e) {
      toast.error(api.friendly(e));
    }
  };
  const removeChip = ([k, , reset]) => {
    if (k === 'budget') set({ minPrice: 0, maxPrice: 0 });
    else if (k === 'area') set({ minArea: 0, maxArea: 0 });
    else if (k === 'amenity') set({ amenities: f.amenities.filter((a) => a !== reset) });
    else set({ [k]: reset });
  };
  const chips = activeChips(f);
  const place = f.locality ? `${f.locality}, Chennai` : 'Chennai';

  return (
    <div className="page-body">
      <div className="container">
        <form
          className="searchbar"
          onSubmit={(e) => {
            e.preventDefault();
            set({ locality });
          }}
        >
          <LocalityInput value={locality} onChange={setLocality} onPick={(l) => set({ locality: l })} />
          <Button type="submit" variant="primary" icon="search">
            Search
          </Button>
          <Button className="hide-desktop-filter" icon="sliders" onClick={() => setSheet(true)}>
            Filters{chips.length ? ` (${chips.length})` : ''}
          </Button>
          <Select value={f.sort} onChange={(v) => set({ sort: v })} options={api.SORTS.map((s) => ({ value: s.value, label: s.label }))} style={{ width: 'auto' }} />
        </form>

        <div className="chipbar">
          {BRANCH_OPTIONS.map((b) => (
            <button
              key={b.value}
              type="button"
              className={`pill sm ${`${f.category}|${f.adType}` === b.value ? 'on' : ''}`}
              onClick={() => {
                const [c, a] = b.value.split('|');
                navigate('/search', api.filterToQuery({ ...api.emptyFilter(), category: c, adType: a, locality: f.locality }));
              }}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="search-layout">
          <Card className="filter-panel" pad={false}>
            <div className="card-head">
              <h3>Filters</h3>
              <button type="button" className="link small" style={{ border: 0, background: 'none' }} onClick={() => navigate('/search', api.filterToQuery({ ...api.emptyFilter(), category: f.category, adType: f.adType, locality: f.locality }), { replace: true })}>
                Reset
              </button>
            </div>
            <FilterPanel f={f} set={set} />
          </Card>

          <div className="stack">
            <div className="result-head">
              <div>
                <h1>
                  {state.loading ? 'Searching…' : `${state.total} ${branchTitle(f, state.total).toLowerCase().replace('pg / hostel', 'PG / hostel').replace('pgs', 'PGs')}`} in {place}
                </h1>
                <div className="small muted">Zero brokerage · posted directly by owners</div>
              </div>
              <Button variant="soft" icon="bell" onClick={saveAlert}>
                Get alerts
              </Button>
            </div>
            {chips.length ? (
              <div className="row wrap" style={{ gap: 6 }}>
                {chips.map((c) => (
                  <button key={c[0] + c[1]} type="button" className="chip on" onClick={() => removeChip(c)}>
                    {c[1]} <Icon name="x" size="sm" />
                  </button>
                ))}
              </div>
            ) : null}

            {state.error ? (
              <ErrorState error={{ message: api.friendly(state.error) }} onRetry={() => set({})} />
            ) : state.loading ? (
              <Loader label="Finding properties…" />
            ) : state.rows.length === 0 ? (
              <Card>
                <div className="result-empty stack" style={{ alignItems: 'center' }}>
                  <div className="empty-icon"><Icon name="search" size="lg" /></div>
                  <h3>No properties match yet</h3>
                  <p className="muted" style={{ maxWidth: 420 }}>
                    Try another locality or remove a filter. Save an alert and we’ll tell you as soon as an owner posts a match.
                  </p>
                  <div className="row wrap" style={{ justifyContent: 'center' }}>
                    {chips.length ? <Button onClick={() => navigate('/search', api.filterToQuery({ ...api.emptyFilter(), category: f.category, adType: f.adType }))}>Clear filters</Button> : null}
                    <Button variant="primary" icon="bell" onClick={saveAlert}>Get alerts</Button>
                  </div>
                </div>
              </Card>
            ) : (
              <>
                {state.rows.map((p) => (
                  <ResultCard key={p.id} p={p} />
                ))}
                {state.rows.length < state.total ? (
                  <div style={{ textAlign: 'center' }}>
                    <Button loading={state.more} onClick={loadMore}>
                      Show more properties ({state.total - state.rows.length} more)
                    </Button>
                  </div>
                ) : (
                  <p className="small muted" style={{ textAlign: 'center' }}>{state.total === 1 ? 'That’s the only match so far.' : `You’ve seen all ${state.total} properties.`} Save an alert to hear about new ones.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {sheet ? (
        <div className="sheet-scrim" onClick={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div className="sheet" role="dialog" aria-label="Filters">
            <div className="sheet-head">
              <h3>Filters</h3>
              <button type="button" className="btn btn-ghost icon-btn" aria-label="Close" onClick={() => setSheet(false)}>
                <Icon name="x" />
              </button>
            </div>
            <div className="sheet-body">
              <FilterPanel f={f} set={set} />
            </div>
            <div className="sheet-foot">
              <Button block onClick={() => navigate('/search', api.filterToQuery({ ...api.emptyFilter(), category: f.category, adType: f.adType, locality: f.locality }), { replace: true })}>
                Reset
              </Button>
              <Button block variant="primary" onClick={() => setSheet(false)}>
                Show {state.total} results
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
