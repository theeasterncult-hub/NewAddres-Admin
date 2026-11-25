// Formatting helpers — same wording and rules as the DC app (lib/data.dart).

const inrFormat = new Intl.NumberFormat('en-IN');
export const inr = (n) => `₹${inrFormat.format(Number(n) || 0)}`;

const trim = (v) => v.toFixed(2).replace(/\.?0+$/, '');
/** ₹85 L, ₹1.25 Cr; smaller amounts stay in full. */
export function compactInr(n) {
  const v = Number(n) || 0;
  if (v >= 10000000) return `₹${trim(v / 10000000)} Cr`;
  if (v >= 100000) return `₹${trim(v / 100000)} L`;
  return inr(v);
}

export const isSale = (p) => p?.purpose === 'Buy' || p?.ad_type === 'Sale' || p?.ad_type === 'Resale';

export function priceText(p) {
  if (isSale(p)) return { main: compactInr(p.price), unit: '' };
  return { main: inr(p.price), unit: p.purpose === 'PG' ? '/bed/month' : '/month' };
}

export function pricePerSqft(p) {
  if (!isSale(p) || !(p.area_sqft > 0) || !(p.price > 0)) return null;
  return Math.round(p.price / p.area_sqft);
}

export function categoryOf(p) {
  if (p.listing_category) return p.listing_category;
  if (p.property_type === 'Plot') return 'Land/Plot';
  return p.purpose === 'Commercial' ? 'Commercial' : 'Residential';
}

export function adBadge(p) {
  const base = { Sale: 'For sale', Resale: 'For sale', 'PG/Hostel': 'PG / Hostel', Flatmates: 'Flatmates' }[p.ad_type] || 'For rent';
  const category = categoryOf(p);
  if (category === 'Commercial') return `Commercial · ${base}`;
  if (category === 'Land/Plot') return `Plot · ${base}`;
  return base;
}

/** "Rent", "Sale", "PG / Hostel" ... short branch label for tables & charts. */
export function branchLabel(category, adType) {
  if (category === 'Land/Plot') return 'Plot / Land';
  if (category === 'Commercial') return `Commercial ${adType === 'Sale' ? 'sale' : 'rent'}`;
  return { Rent: 'Rent', Sale: 'Sale', 'PG/Hostel': 'PG / Hostel', Flatmates: 'Flatmates' }[adType] || adType;
}

const typeNoun = (t) =>
  ({
    Apartment: 'Flat',
    'Independent house': 'Independent House',
    'Shared room': 'Room',
    'Industrial shed': 'Industrial Shed',
    'Industrial building': 'Industrial Building',
    'Other business': 'Commercial Space',
  })[t] || t || 'Home';

/** "2 BHK Flat for Rent in Adyar" */
export function listingHeadline(p) {
  const where = p.locality ? ` in ${p.locality}` : '';
  const d = p.details || {};
  if (p.purpose === 'PG') {
    const forWhom = d.pg_for || '';
    return !forWhom || forWhom === 'Anyone' ? `PG / Hostel${where}` : `PG for ${forWhom}${where}`;
  }
  if (p.purpose === 'Flatmate') {
    const forWhom = d.flatmate_for || '';
    return !forWhom || forWhom === 'Anyone' ? `Flatmate Wanted${where}` : `Flatmate Wanted (${forWhom})${where}`;
  }
  if (p.property_type === 'Plot') return `Plot for Sale${where}`;
  const deal = isSale(p) ? 'Sale' : 'Rent';
  let bhk = '';
  if (p.purpose !== 'Commercial' && typeof p.bedrooms === 'number') bhk = p.bedrooms === 0 ? '1 RK ' : `${p.bedrooms} BHK `;
  return `${bhk}${typeNoun(p.property_type)} for ${deal}${where}`;
}

function floorText(d) {
  const floor = String(d.floor ?? '').trim();
  if (!floor) return '—';
  const label = floor === '0' ? 'Ground' : floor;
  const total = String(d.total_floors ?? '').trim();
  return total ? `${label} of ${total}` : label;
}

/** Three headline facts for a card: [value, label]. */
export function keyFacts(p) {
  const d = p.details || {};
  const dv = (k) => (String(d[k] ?? '').trim() || '—');
  const area = p.area_sqft > 0 ? `${p.area_sqft} sq.ft` : '—';
  const furnishing = p.furnishing || '—';
  if (p.purpose === 'PG') return [[dv('room_type'), 'Sharing'], [dv('meals'), 'Food'], [furnishing, 'Furnishing']];
  if (p.purpose === 'Flatmate') return [[dv('room_type'), 'Room'], [d.flatmate_for ? dv('flatmate_for') : 'Anyone', 'Flatmate'], [furnishing, 'Furnishing']];
  if (p.property_type === 'Plot') {
    const road = dv('road_width');
    return [[area, 'Plot area'], [dv('facing'), 'Facing'], [road === '—' ? road : `${road} ft`, 'Road width']];
  }
  if (p.purpose === 'Commercial') return [[area, 'Area'], [furnishing, 'Furnishing'], [floorText(d), 'Floor']];
  if (isSale(p)) {
    const per = pricePerSqft(p);
    return [[area, 'Built-up'], [dv('possession'), 'Possession'], per ? [`${inr(per)}/sq.ft`, 'Price'] : [furnishing, 'Furnishing']];
  }
  return [[area, 'Built-up'], [furnishing, 'Furnishing'], [p.tenant || 'Anyone', 'Preferred']];
}

export const STATUS = {
  active: { label: 'Live', tone: 'green' },
  paused: { label: 'Paused', tone: 'amber' },
  closed: { label: 'Rented / Sold', tone: '' },
};
export function statusLabel(p) {
  if (p.status === 'closed') return isSale(p) ? 'Sold' : 'Rented out';
  return STATUS[p.status]?.label || p.status;
}

// ── People & time ────────────────────────────────────────────────────────────
/** '919876543210' -> '+91 98765 43210' */
export function phoneText(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  return raw ? `+${d}` : '—';
}
/** Any input -> 10-digit local number or null. */
export function localPhone(input) {
  let d = String(input || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export const displayName = (person) => (person?.name || '').trim() || 'No name yet';

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DC';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}
const AVATAR_COLORS = ['#e0314b', '#00897b', '#2563eb', '#7c3aed', '#c2410c', '#0f766e', '#be185d', '#4338ca'];
export function avatarColor(seed) {
  let h = 0;
  for (const c of String(seed || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function timeAgo(iso) {
  if (!iso) return '';
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return '';
  const s = (Date.now() - t.getTime()) / 1000;
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const days = Math.floor(s / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} y ago`;
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
});
export const dateText = (iso) => (iso ? dateFmt.format(new Date(iso)) : '—');
export const dateTimeText = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');
export const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export const ROLE_LABEL = { super_admin: 'Super admin', admin: 'Admin', agent: 'Field agent' };
export const isBanned = (u) => Boolean(u?.banned_until && new Date(u.banned_until) > new Date());

// ── Web helpers ──────────────────────────────────────────────────────────────
export const AREA_UNITS = { 'Sq. ft': 1, 'Sq. m': 10.7639, 'Sq. yard': 9, Cent: 435.6, Ground: 2400, Guntha: 1089, Acre: 43560, Hectare: 107639.104 };
export const convertArea = (value, from, to) => (value * (AREA_UNITS[from] || 1)) / (AREA_UNITS[to] || 1);

/** Monthly EMI for a loan. rate = annual % */
export function emi(principal, rate, years) {
  const n = Math.round(years * 12);
  const r = rate / 12 / 100;
  if (!(principal > 0) || !(n > 0)) return 0;
  if (r === 0) return principal / n;
  return (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
}

export function availableText(iso) {
  if (!iso) return 'Immediately';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime()) || d <= new Date()) return 'Immediately';
  return dateText(d.toISOString());
}

export function floorLabel(d = {}) {
  const floor = String(d.floor ?? '').trim();
  if (!floor) return '';
  const label = floor === '0' ? 'Ground' : floor;
  const total = String(d.total_floors ?? '').trim();
  return total ? `${label} of ${total}` : label;
}
