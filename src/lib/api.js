// Every DC data operation the website needs. Same tables, rules and RPCs as the
// DC Android app, so a listing, chat or visit made on the web shows in the app.
import { auth, db } from './supabase';
import { purposeFor } from './listingSchema';

export const PAGE_SIZE = 20;
const uid = () => auth.uid;

/** Turn a backend error into a short sentence for people. */
export function friendly(e) {
  const msg = String(e?.message || e || '');
  const code = String(e?.code || '');
  if (code === 'network') return msg;
  if (/invalid.*(otp|token)|token has expired|otp.*expired/i.test(msg)) return 'That OTP is wrong or has expired. Request a new one.';
  if (/rate limit|too many|security purposes/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.';
  if (/JWT expired|refresh token/i.test(msg) || e?.status === 401) return 'Your session expired. Please sign in again.';
  if (code === '23505') return 'You have already done this.';
  if (code === '23514') return 'Some details are not valid. Please check the form and try again.';
  if (code === '42501' || /row-level security/i.test(msg)) return 'You are not allowed to do this.';
  if (/Phone signups are disabled|sms/i.test(msg) && /provider|disabled|unsupported/i.test(msg)) return 'OTP login is temporarily unavailable. Please try again later.';
  return msg || 'Something went wrong. Please try again.';
}

// ── Search filter (same JSON keys as the app's SearchFilter, for saved alerts) ─
export const SORTS = [
  { value: 'newest', label: 'Newest first', app: 'Newest', order: [['created_at', false]] },
  { value: 'price_asc', label: 'Price: low to high', app: 'Price: low to high', order: [['price', true]] },
  { value: 'price_desc', label: 'Price: high to low', app: 'Price: high to low', order: [['price', false]] },
  { value: 'area_desc', label: 'Largest area', app: 'Largest area', order: [['area_sqft', false]] },
];
const genderKey = (adType) => ({ 'PG/Hostel': 'pg_for', Flatmates: 'flatmate_for' })[adType] || null;

export function emptyFilter() {
  return {
    category: 'Residential', adType: 'Rent', locality: '', query: '', propertyType: '', beds: 0,
    minPrice: 0, maxPrice: 0, minArea: 0, maxArea: 0, furnishing: '', tenant: '', gender: '',
    readyToMove: false, withPhotos: false, amenities: [], sort: 'newest',
  };
}

/** URL query <-> filter */
export function filterFromQuery(q) {
  const f = emptyFilter();
  const num = (k) => Math.max(0, parseInt(q.get(k) || '0', 10) || 0);
  if (q.get('c')) f.category = q.get('c');
  if (q.get('a')) f.adType = q.get('a');
  f.locality = q.get('loc') || '';
  f.query = q.get('q') || '';
  f.propertyType = q.get('type') || '';
  f.beds = num('bhk');
  f.minPrice = num('min');
  f.maxPrice = num('max');
  f.minArea = num('amin');
  f.maxArea = num('amax');
  f.furnishing = q.get('furn') || '';
  f.tenant = q.get('ten') || '';
  f.gender = q.get('g') || '';
  f.readyToMove = q.get('ready') === '1';
  f.withPhotos = q.get('photos') === '1';
  f.amenities = (q.get('am') || '').split(',').filter(Boolean);
  f.sort = SORTS.some((s) => s.value === q.get('sort')) ? q.get('sort') : 'newest';
  return f;
}
export function filterToQuery(f) {
  const out = {};
  const put = (k, v) => {
    if (v !== '' && v !== 0 && v !== false && v != null && !(Array.isArray(v) && v.length === 0)) out[k] = Array.isArray(v) ? v.join(',') : v === true ? '1' : String(v);
  };
  put('c', f.category);
  put('a', f.adType);
  put('loc', f.locality.trim());
  put('q', f.query.trim());
  put('type', f.propertyType);
  put('bhk', f.beds);
  put('min', f.minPrice);
  put('max', f.maxPrice);
  put('amin', f.minArea);
  put('amax', f.maxArea);
  put('furn', f.furnishing);
  put('ten', f.tenant);
  put('g', f.gender);
  put('ready', f.readyToMove);
  put('photos', f.withPhotos);
  put('am', f.amenities);
  if (f.sort !== 'newest') put('sort', f.sort);
  return out;
}
/** App-compatible JSON for saved searches (alerts). */
export function filterToAppJson(f) {
  return {
    purpose: purposeFor(f.category, f.adType), city: 'Chennai', query: f.query.trim(), furnishing: f.furnishing, tenant: f.tenant,
    sort: SORTS.find((s) => s.value === f.sort)?.app || 'Newest', minPrice: f.minPrice, maxPrice: f.maxPrice, beds: f.beds,
    minArea: f.minArea, maxArea: f.maxArea, propertyType: f.propertyType, category: f.category, adType: f.adType,
    gender: f.gender, locality: f.locality.trim(), readyToMove: f.readyToMove, withPhotos: f.withPhotos, requiredAmenities: f.amenities,
  };
}
export function filterFromAppJson(j = {}) {
  const f = emptyFilter();
  Object.assign(f, {
    category: j.category || 'Residential', adType: j.adType || 'Rent', locality: j.locality || '', query: j.query || '',
    propertyType: j.propertyType || '', beds: j.beds || 0, minPrice: j.minPrice || 0, maxPrice: j.maxPrice || 0,
    minArea: j.minArea || 0, maxArea: j.maxArea || 0, furnishing: j.furnishing || '', tenant: j.tenant || '', gender: j.gender || '',
    readyToMove: j.readyToMove === true, withPhotos: j.withPhotos === true, amenities: j.requiredAmenities || [],
    sort: SORTS.find((s) => s.app === j.sort)?.value || 'newest',
  });
  return f;
}

function baseFilters() {
  const filters = [['status', 'eq', 'active']];
  if (uid()) filters.push(['owner_id', 'neq', uid()]); // own posts only in My Listings
  return filters;
}

// ── Listings ─────────────────────────────────────────────────────────────────
export async function searchListings(f, page = 0) {
  const filters = baseFilters();
  filters.push(['listing_category', 'eq', f.category]);
  if (f.adType) filters.push(['ad_type', 'eq', f.adType]);
  filters.push(['city', 'ilike', 'Chennai']);
  if (f.locality.trim()) filters.push(['locality', 'ilike', `%${f.locality.trim()}%`]);
  if (f.query.trim()) filters.push(['search_document', 'wfts', f.query.trim()]);
  if (f.minPrice > 0) filters.push(['price', 'gte', f.minPrice]);
  if (f.maxPrice > 0) filters.push(['price', 'lte', f.maxPrice]);
  if (f.minArea > 0) filters.push(['area_sqft', 'gte', f.minArea]);
  if (f.maxArea > 0) filters.push(['area_sqft', 'lte', f.maxArea]);
  if (f.propertyType) filters.push(['property_type', 'eq', f.propertyType]);
  if (f.amenities.length) filters.push(['amenities', 'cs', f.amenities]);
  if (f.beds > 0) filters.push(['bedrooms', 'gte', f.beds]);
  if (f.furnishing) filters.push(['furnishing', 'eq', f.furnishing]);
  if (f.tenant) filters.push(['tenant', 'eq', f.tenant]);
  const key = genderKey(f.adType);
  if (key && f.gender && f.gender !== 'Anyone') filters.push([`details->>${key}`, 'in', [f.gender, 'Anyone']]);
  if (f.readyToMove) filters.push(['details->>possession', 'eq', 'Ready to move']);
  if (f.withPhotos) filters.push(['images', 'neq', '{}']);
  const sort = SORTS.find((s) => s.value === f.sort) || SORTS[0];
  return db.select('properties', {
    filters,
    order: [...sort.order, ['id', true]],
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    count: true,
  });
}

export async function freshListings({ category, adType, limit = 8 } = {}) {
  const filters = baseFilters();
  filters.push(['city', 'ilike', 'Chennai']);
  if (category) filters.push(['listing_category', 'eq', category]);
  if (adType) filters.push(['ad_type', 'eq', adType]);
  return db.select('properties', { filters, order: [['created_at', false]], limit });
}

export async function listingStats() {
  const [rent, sale, pg, commercial] = await Promise.all([
    db.select('properties', { select: 'id', filters: [['status', 'eq', 'active'], ['ad_type', 'eq', 'Rent'], ['listing_category', 'eq', 'Residential']], limit: 1, count: true }),
    db.select('properties', { select: 'id', filters: [['status', 'eq', 'active'], ['ad_type', 'in', ['Sale', 'Resale']]], limit: 1, count: true }),
    db.select('properties', { select: 'id', filters: [['status', 'eq', 'active'], ['ad_type', 'in', ['PG/Hostel', 'Flatmates']]], limit: 1, count: true }),
    db.select('properties', { select: 'id', filters: [['status', 'eq', 'active'], ['listing_category', 'eq', 'Commercial']], limit: 1, count: true }),
  ]);
  return { rent: rent.total, sale: sale.total, shared: pg.total, commercial: commercial.total };
}

export const getListing = (id) => db.one('properties', { filters: [['id', 'eq', id]] });

export async function similarListings(p, limit = 8) {
  const filters = baseFilters();
  filters.push(['id', 'neq', p.id]);
  if (p.listing_category) filters.push(['listing_category', 'eq', p.listing_category]);
  if (p.ad_type) filters.push(['ad_type', 'eq', p.ad_type]);
  return db.select('properties', { filters, order: [['created_at', false]], limit });
}

export async function listingsByIds(ids) {
  if (!ids.length) return [];
  const rows = await db.select('properties', { filters: [['status', 'eq', 'active'], ['id', 'in', ids]] });
  const byId = new Map(rows.filter((r) => r.owner_id !== uid()).map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export async function ownerCard(propertyId) {
  if (!uid()) return null; // the owner card RPC is for signed-in members
  try {
    const r = await db.rpc('owner_public_card', { p_property: propertyId });
    return r && typeof r === 'object' ? r : null;
  } catch {
    return null;
  }
}
export const revealContact = (propertyId) => db.rpc('reveal_owner_contact', { p_property: propertyId });
export async function recordView(propertyId) {
  if (!uid()) return;
  try {
    await db.rpc('record_property_view', { p_property: propertyId });
  } catch {
    /* views are best effort */
  }
}
export const reportListing = (propertyId, reason) => db.insert('reports', { user_id: uid(), property_id: propertyId, reason: reason.trim() });

// ── Shortlist ────────────────────────────────────────────────────────────────
export async function shortlistIds() {
  if (!uid()) return [];
  const rows = await db.select('favourites', { select: 'property_id,created_at', filters: [['user_id', 'eq', uid()]], order: [['created_at', false]] });
  return rows.map((r) => r.property_id);
}
export async function setShortlisted(propertyId, on) {
  if (on) {
    try {
      await db.insert('favourites', { user_id: uid(), property_id: propertyId });
    } catch (e) {
      if (String(e.code) !== '23505') throw e;
    }
  } else {
    await db.remove('favourites', [['user_id', 'eq', uid()], ['property_id', 'eq', propertyId]]);
  }
}

// ── Chats ────────────────────────────────────────────────────────────────────
export async function openConversation(p) {
  const find = () => db.one('conversations', { select: 'id', filters: [['property_id', 'eq', p.id], ['seeker_id', 'eq', uid()]] });
  const old = await find();
  if (old) return old.id;
  try {
    const rows = await db.insert('conversations', { property_id: p.id, owner_id: p.owner_id, seeker_id: uid() }, { returning: true, select: 'id' });
    return (Array.isArray(rows) ? rows[0] : rows).id;
  } catch (e) {
    if (String(e.code) !== '23505') throw e;
    return (await find()).id;
  }
}
export async function inbox() {
  const rows = await db.rpc('my_inbox');
  return Array.isArray(rows) ? rows : [];
}
export async function conversation(id) {
  const c = await db.one('conversations', { filters: [['id', 'eq', id]] });
  if (!c) return null;
  const property = await db.one('properties', { filters: [['id', 'eq', c.property_id]] }).catch(() => null);
  return { ...c, property };
}
export async function messages(conversationId) {
  const rows = await db.select('messages', { filters: [['conversation_id', 'eq', conversationId]], order: [['created_at', false]], limit: 200 });
  return rows.reverse();
}
export const sendMessage = (conversationId, body) => db.insert('messages', { conversation_id: conversationId, sender_id: uid(), body: body.trim() });
export async function markRead(conversationId) {
  try {
    await db.rpc('mark_conversation_read', { p_conversation: conversationId });
  } catch {
    /* best effort */
  }
}
export const reportChat = (conversationId, reason) =>
  db.insert('support_tickets', { user_id: uid(), subject: 'Conversation safety report', body: `Conversation: ${conversationId}\n${reason.trim()}` });

// ── Visits ───────────────────────────────────────────────────────────────────
export const requestVisit = (p, when) =>
  db.insert('visits', { property_id: p.id, owner_id: p.owner_id, seeker_id: uid(), scheduled_at: when.toISOString() });

export async function myVisits() {
  const rows = await db.select('visits', { order: [['scheduled_at', false]], limit: 100 });
  const ids = [...new Set(rows.map((r) => r.property_id))];
  const props = ids.length ? await db.select('properties', { select: 'id,title,locality,images,purpose,ad_type,listing_category,property_type,bedrooms,price', filters: [['id', 'in', ids]] }) : [];
  const byId = new Map(props.map((p) => [p.id, p]));
  return rows.map((r) => ({ ...r, property: byId.get(r.property_id) || null }));
}
export const setVisitStatus = (id, status) => db.update('visits', { status }, [['id', 'eq', id]]);

// ── Owner: my listings ───────────────────────────────────────────────────────
export async function myListings() {
  if (!uid()) return [];
  return db.select('properties', { filters: [['owner_id', 'eq', uid()]], order: [['created_at', false]] });
}
export async function myListingStats() {
  try {
    const rows = await db.rpc('owner_listing_stats');
    return Object.fromEntries((rows || []).map((r) => [r.property_id, r]));
  } catch {
    return {};
  }
}
export async function getMyListing(id) {
  const p = await db.one('properties', { filters: [['id', 'eq', id], ['owner_id', 'eq', uid()]] });
  return p;
}
export async function saveListing(id, payload) {
  if (id) {
    await db.update('properties', payload, [['id', 'eq', id], ['owner_id', 'eq', uid()]]);
    return id;
  }
  const rows = await db.insert('properties', { ...payload, owner_id: uid() }, { returning: true, select: 'id' });
  return (Array.isArray(rows) ? rows[0] : rows).id;
}
export const setListingStatus = (id, status) => db.update('properties', { status }, [['id', 'eq', id], ['owner_id', 'eq', uid()]]);

async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error('Choose a JPEG, PNG or WebP photo.');
  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    bitmap = null;
  }
  if (!bitmap) {
    if (file.size > 5 * 1024 * 1024) throw new Error('Photo is larger than 5 MB.');
    return { blob: file, ext: file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg', type: file.type };
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  if (!blob) return { blob: file, ext: 'jpg', type: file.type };
  if (blob.size > 5 * 1024 * 1024) throw new Error('Photo is too large.');
  return { blob, ext: 'jpg', type: 'image/jpeg' };
}
/** Same folder rule as the app: property-photos/<your id>/<time>.jpg */
export async function uploadPhoto(file) {
  const { blob, ext, type } = await shrink(file);
  return db.upload(`${uid()}/${Date.now()}${Math.floor(Math.random() * 1000)}.${ext}`, blob, type);
}

// ── Profile ──────────────────────────────────────────────────────────────────
export async function myProfile() {
  if (!uid()) return null;
  return db.one('profiles', { select: 'id,name,city,phone,created_at', filters: [['id', 'eq', uid()]] });
}
export const saveProfile = (name) => db.insert('profiles', { id: uid(), name: name.trim(), city: 'Chennai' }, { upsert: true });

// ── Notifications ────────────────────────────────────────────────────────────
export const notifications = () => db.select('notifications', { filters: [['user_id', 'eq', uid()]], order: [['created_at', false]], limit: 100 });
export const unreadNotifications = () => db.count('notifications', [['user_id', 'eq', uid()], ['is_read', 'eq', false]]);
export const markNotificationRead = (id) => db.update('notifications', { is_read: true }, [['id', 'eq', id]]);
export const markAllNotificationsRead = () => db.update('notifications', { is_read: true }, [['user_id', 'eq', uid()], ['is_read', 'eq', false]]);
export const deleteNotification = (id) => db.remove('notifications', [['id', 'eq', id]]);

// ── Alerts (saved searches) ──────────────────────────────────────────────────
export const savedSearches = () => db.select('saved_searches', { filters: [['user_id', 'eq', uid()]], order: [['created_at', false]] });
export const saveSearch = (f, label) => db.insert('saved_searches', { user_id: uid(), label, filters: filterToAppJson(f) });
export const deleteSavedSearch = (id) => db.remove('saved_searches', [['id', 'eq', id]]);

// ── Services & support ───────────────────────────────────────────────────────
export const SERVICES = ['Packers & movers', 'Rental agreement', 'Home cleaning', 'Painting', 'Home inspection'];
export const myServiceRequests = () => db.select('service_requests', { filters: [['user_id', 'eq', uid()]], order: [['created_at', false]] });
export const requestService = (service, details) => db.insert('service_requests', { user_id: uid(), service, city: 'Chennai', details: details.trim() });
export const myTickets = () => db.select('support_tickets', { filters: [['user_id', 'eq', uid()]], order: [['created_at', false]] });
export const createTicket = (subject, body) => db.insert('support_tickets', { user_id: uid(), subject: subject.trim(), body: body.trim() });
export const requestAccountDeletion = () =>
  createTicket(
    'Account deletion request',
    'Please delete my DC account and associated profile, properties/photos, drafts, saved items, messages and linked requests. Contact me to verify ownership and confirm completion.',
  );
