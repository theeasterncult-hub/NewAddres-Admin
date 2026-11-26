import Icon from './Icon';
import { Badge } from './ui';
import { adBadge, compactInr, isSale, keyFacts, listingHeadline, priceText, pricePerSqft, inr, STATUS, statusLabel, timeAgo } from '../lib/format';

/** The listing card exactly as seekers see it in the Never Commission app, plus optional admin actions. */
export default function PropertyCard({ p, actions, onOpen, showStatus = true, compact = false }) {
  const images = p.images || [];
  const price = priceText(p);
  const per = pricePerSqft(p);
  const secondary = isSale(p) ? (per ? `${inr(per)}/sq.ft` : '') : p.deposit > 0 ? `Deposit ${compactInr(p.deposit)}` : 'No deposit info';
  const facts = keyFacts(p);
  const status = STATUS[p.status];
  return (
    <article className="pcard">
      <div className="pcard-media" onClick={onOpen} style={{ cursor: onOpen ? 'pointer' : undefined, height: compact ? 150 : undefined }}>
        {images[0] ? (
          <img src={images[0]} alt="" loading="lazy" />
        ) : (
          <div className="ph">
            <Icon name="home" size="lg" />
          </div>
        )}
        <span className="pcard-label" style={{ left: 10, top: 10, background: 'var(--brand)' }}>
          {adBadge(p)}
        </span>
        {images.length > 1 ? (
          <span className="pcard-label" style={{ left: 10, bottom: 10, background: 'rgba(0,0,0,.6)' }}>
            {images.length} photos
          </span>
        ) : null}
        <span className="pcard-label" style={{ right: 10, bottom: 10, background: 'var(--success)' }}>
          Zero Brokerage
        </span>
        {showStatus && status ? (
          <span style={{ position: 'absolute', right: 10, top: 10 }}>
            <Badge tone={status.tone || 'dark'} dot>
              {statusLabel(p)}
            </Badge>
          </span>
        ) : null}
      </div>
      <div className="pcard-body" onClick={onOpen} style={{ cursor: onOpen ? 'pointer' : undefined }}>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div className="pcard-price">
            {price.main}
            {price.unit ? <small> {price.unit}</small> : null}
          </div>
          {secondary ? <span className="tiny muted">{secondary}</span> : null}
        </div>
        <div className="pcard-title">{listingHeadline(p)}</div>
        <div className="pcard-loc">
          <Icon name="pin" size="sm" />
          <span className="ellipsis">{[p.details?.building, p.locality, 'Chennai'].filter(Boolean).join(', ')}</span>
        </div>
        <div className="facts">
          {facts.map(([value, label]) => (
            <div key={label}>
              <b title={value}>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {!compact ? (
          <div className="row between tiny muted" style={{ marginTop: 2 }}>
            <span>{p.created_at ? `Posted ${timeAgo(p.created_at)}` : 'Not posted yet'}</span>
            {p.assisted ? (
              <Badge tone="violet">
                <Icon name="shield" size="sm" /> Posted by Never Commission
              </Badge>
            ) : null}
          </div>
        ) : null}
        {!actions ? <div className="pcard-cta">Contact Owner</div> : null}
      </div>
      {actions ? <div className="pcard-actions">{actions}</div> : null}
    </article>
  );
}
