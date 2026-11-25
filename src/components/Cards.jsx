import Icon from './Icon';
import { Badge, useToast } from './ui';
import { useSession } from '../lib/session';
import { href, navigate } from '../lib/router';
import {
  adBadge, availableText, compactInr, floorLabel, inr, isSale, keyFacts, listingHeadline, priceText, pricePerSqft, timeAgo,
} from '../lib/format';

export function HeartButton({ id, className = 'heart-btn' }) {
  const { shortlist, toggleShortlist } = useSession();
  const toast = useToast();
  const on = shortlist.has(id);
  return (
    <button
      type="button"
      className={`${className} ${on ? 'on' : ''}`}
      title={on ? 'Remove from shortlist' : 'Shortlist'}
      aria-pressed={on}
      onClick={async (e) => {
        e.stopPropagation();
        try {
          const now = await toggleShortlist(id);
          if (now !== null) toast.success(now ? 'Added to your shortlist' : 'Removed from shortlist');
        } catch {
          toast.error('Could not update shortlist. Try again.');
        }
      }}
    >
      <Icon name={on ? 'heartFill' : 'heart'} />
    </button>
  );
}

const open = (p) => navigate(`/property/${p.id}`);

/** Vertical card — same layout as the DC app's listing card. */
export function ListingCard({ p }) {
  const images = p.images || [];
  const price = priceText(p);
  const per = pricePerSqft(p);
  const secondary = isSale(p) ? (per ? `${inr(per)}/sq.ft` : '') : p.deposit > 0 ? `Deposit ${compactInr(p.deposit)}` : '';
  return (
    <article className="pcard">
      <div className="pcard-media" onClick={() => open(p)} style={{ cursor: 'pointer' }}>
        {images[0] ? <img src={images[0]} alt={listingHeadline(p)} loading="lazy" /> : <div className="ph"><Icon name="home" size="lg" /></div>}
        <span className="pcard-label" style={{ left: 10, top: 10, background: 'var(--brand)' }}>{adBadge(p)}</span>
        <HeartButton id={p.id} />
        {images.length > 1 ? <span className="pcard-label" style={{ left: 10, bottom: 10, background: 'rgba(0,0,0,.6)' }}><Icon name="image" size="sm" /> {images.length}</span> : null}
        <span className="pcard-label" style={{ right: 10, bottom: 10, background: 'var(--success)' }}>Zero Brokerage</span>
      </div>
      <div className="pcard-body" onClick={() => open(p)} style={{ cursor: 'pointer' }}>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div className="pcard-price">
            {price.main}
            {price.unit ? <small> {price.unit}</small> : null}
          </div>
          {secondary ? <span className="tiny muted">{secondary}</span> : null}
        </div>
        <div className="pcard-title ellipsis">{listingHeadline(p)}</div>
        <div className="pcard-loc">
          <Icon name="pin" size="sm" />
          <span className="ellipsis">{[p.details?.building, p.locality, 'Chennai'].filter(Boolean).join(', ')}</span>
        </div>
        <div className="facts">
          {keyFacts(p).map(([value, label]) => (
            <div key={label}>
              <b title={value}>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <a className="pcard-cta" href={href(`/property/${p.id}`, { contact: '1' })} onClick={(e) => e.stopPropagation()}>
          Get Owner Details
        </a>
      </div>
    </article>
  );
}

/** Horizontal result card, used on the search results page. */
export function ResultCard({ p }) {
  const images = p.images || [];
  const price = priceText(p);
  const sale = isSale(p);
  const per = pricePerSqft(p);
  const d = p.details || {};
  const facts = [
    p.property_type !== 'Plot' && p.furnishing ? ['home', p.furnishing] : null,
    floorLabel(d) ? ['building', String(d.floor).trim() === '0' ? `Ground floor${d.total_floors ? ` of ${d.total_floors}` : ''}` : `Floor ${floorLabel(d)}`] : null,
    d.facing ? ['compass', `${d.facing} facing`] : null,
    !sale && p.tenant && p.purpose !== 'Commercial' ? ['users', `Preferred: ${p.tenant}`] : null,
    sale && d.possession ? ['key', d.possession] : null,
    d.parking && d.parking !== 'None' ? ['tag', `${d.parking} parking`] : null,
    ['calendar', `Available ${availableText(p.available_from)}`],
  ].filter(Boolean);
  return (
    <article className="hcard">
      <div className="hcard-media" onClick={() => open(p)}>
        {images[0] ? <img src={images[0]} alt={listingHeadline(p)} loading="lazy" /> : <div className="ph" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#b6bcc6' }}><Icon name="home" size="lg" /></div>}
        <span className="pcard-label" style={{ left: 10, top: 10, background: 'var(--brand)' }}>{adBadge(p)}</span>
        <HeartButton id={p.id} />
        {images.length ? <span className="pcard-label" style={{ left: 10, bottom: 10, background: 'rgba(0,0,0,.6)' }}><Icon name="image" size="sm" /> {images.length} photo{images.length === 1 ? '' : 's'}</span> : null}
      </div>
      <div className="hcard-body">
        <div>
          <div className="hcard-title" onClick={() => open(p)}>{listingHeadline(p)}</div>
          <div className="hcard-sub">
            <Icon name="pin" size="sm" />
            <span className="ellipsis">{[d.building, d.landmark ? `near ${d.landmark}` : '', p.locality, 'Chennai'].filter(Boolean).join(', ')}</span>
          </div>
        </div>
        <div className="hcard-stats">
          <div>
            <b>{price.main}{price.unit ? <span className="tiny muted"> {price.unit}</span> : null}</b>
            <span>{sale ? 'Price' : p.purpose === 'PG' ? 'Rent per bed' : 'Rent'}</span>
          </div>
          <div>
            <b>{sale ? (per ? `${inr(per)}` : '—') : p.deposit > 0 ? compactInr(p.deposit) : 'None'}</b>
            <span>{sale ? 'Per sq.ft' : 'Deposit'}</span>
          </div>
          <div>
            <b>{p.area_sqft > 0 ? `${p.area_sqft} sq.ft` : keyFacts(p)[0][0]}</b>
            <span>{p.property_type === 'Plot' ? 'Plot area' : p.area_sqft > 0 ? 'Built-up' : keyFacts(p)[0][1]}</span>
          </div>
        </div>
        <div className="hcard-facts">
          {facts.slice(0, 5).map(([icon, text]) => (
            <span key={text}>
              <Icon name={icon} size="sm" /> {text}
            </span>
          ))}
        </div>
        <div className="hcard-foot">
          <a className="btn btn-primary" href={href(`/property/${p.id}`, { contact: '1' })}>
            Get Owner Details
          </a>
          <a className="btn btn-outline" href={`#/property/${p.id}`}>View details</a>
          <span className="spacer" />
          <Badge tone="green">Zero brokerage</Badge>
          <span className="tiny muted">{timeAgo(p.created_at)}</span>
        </div>
      </div>
    </article>
  );
}

export function CardRow({ items, empty }) {
  if (!items?.length) return empty || null;
  return (
    <div className="h-scroll">
      {items.map((p) => (
        <ListingCard key={p.id} p={p} />
      ))}
    </div>
  );
}
