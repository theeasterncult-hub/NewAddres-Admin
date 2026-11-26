import { supabase } from './supabase';

export class ApiError extends Error {
  constructor(message, code = '') {
    super(message);
    this.code = code;
  }
}

const MISSING_BACKEND =
  'The admin backend is not installed yet. Apply supabase/upgrade_admin_panel.sql to your Supabase project.';

function friendly(error) {
  if (!error) return new ApiError('Something went wrong. Please try again.');
  const message = String(error.message || error);
  const code = String(error.code || '');
  if (code === 'PGRST202' || /Could not find the function/i.test(message)) return new ApiError(MISSING_BACKEND, code);
  if (code === '42501') return new ApiError(/permission denied/i.test(message) ? 'You do not have access to this.' : message, code);
  if (code === '23514') {
    return new ApiError(
      'Some listing details are not valid for the Never Commission app. Check the required fields (PIN code, a 30+ character description, area) and try again.',
      code,
    );
  }
  if (code === '23505') return new ApiError('This already exists.', code);
  if (code === '22P02' || code === '22003') return new ApiError('One of the numbers is not valid.', code);
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) return new ApiError('No connection. Check your internet and try again.', 'network');
  if (/JWT expired|invalid JWT|refresh token/i.test(message)) return new ApiError('Your session expired. Please sign in again.', 'auth');
  return new ApiError(message, code);
}

async function rpc(name, args = {}) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw friendly(error);
  return data;
}

async function edge(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke('admin-api', { body: { action, ...payload } });
  if (error) {
    let message = error.message || 'Request failed';
    const response = error.context;
    if (response && typeof response.json === 'function') {
      if (response.status === 404) {
        message = 'The admin-api Edge Function is not deployed yet. Deploy supabase/functions/admin-api first.';
      } else {
        try {
          const body = await response.json();
          if (body?.error) message = body.error;
          else if (body?.message) message = body.message;
        } catch {
          /* keep the generic message */
        }
      }
    } else if (/Failed to send a request/i.test(message)) {
      message = 'Could not reach the admin-api Edge Function. Check that it is deployed and you are online.';
    }
    throw new ApiError(message, 'function');
  }
  if (data?.error) throw new ApiError(data.error, 'function');
  return data;
}

// ── Photos ───────────────────────────────────────────────────────────────────
const BUCKET = 'property-photos';
const MAX_BYTES = 5 * 1024 * 1024;

async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new ApiError('Choose a JPEG, PNG or WebP photo.');
  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    bitmap = null;
  }
  if (!bitmap) {
    if (file.size > MAX_BYTES) throw new ApiError('Photo is larger than 5 MB.');
    return { blob: file, ext: file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg', type: file.type };
  }
  // Same limits as the app picker: max 1600px, ~80% JPEG.
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  if (!blob) {
    if (file.size > MAX_BYTES) throw new ApiError('Photo is larger than 5 MB.');
    return { blob: file, ext: 'jpg', type: file.type };
  }
  if (blob.size > MAX_BYTES) throw new ApiError('Photo is larger than 5 MB even after resizing.');
  return { blob, ext: 'jpg', type: 'image/jpeg' };
}

/** Uploads into the OWNER's folder so the owner can manage the photo from the app later. */
async function uploadPhoto(ownerId, file) {
  const { blob, ext, type } = await shrink(file);
  const path = `${ownerId}/${Date.now()}${Math.floor(Math.random() * 1000)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false });
  if (error) {
    if (/row-level security|not authorized|403/i.test(error.message)) {
      throw new ApiError('Photo upload is blocked. Apply the admin backend SQL (storage policy) first.');
    }
    throw friendly(error);
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

function photoPath(url) {
  const marker = `/object/public/${BUCKET}/`;
  const at = String(url || '').indexOf(marker);
  return at === -1 ? null : decodeURIComponent(String(url).slice(at + marker.length).split('?')[0]);
}

async function removePhotos(urls) {
  const paths = [...new Set((urls || []).map(photoPath).filter(Boolean))];
  if (paths.length === 0) return;
  try {
    await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    /* orphaned files are harmless; never block the main action */
  }
}

// ── API surface ──────────────────────────────────────────────────────────────
export const api = {
  me: () => rpc('admin_me'),
  dashboard: () => rpc('admin_dashboard'),

  listings: (f = {}) =>
    rpc('admin_listings', {
      p_search: f.search || '',
      p_status: f.status || '',
      p_category: f.category || '',
      p_ad_type: f.adType || '',
      p_locality: f.locality || '',
      p_owner: f.owner || null,
      p_assisted: f.assisted ?? null,
      p_reported: Boolean(f.reported),
      p_sort: f.sort || 'newest',
      p_limit: f.limit || 25,
      p_offset: f.offset || 0,
    }),
  listing: (id) => rpc('admin_listing', { p_id: id }),

  // Who may post, and how much each of them has posted. Counted live from
  // properties.created_by_admin, which is stamped server-side.
  postingStats: () => rpc('admin_posting_stats'),
  postingFeed: ({ createdBy = null, status = '', search = '', limit = 25, offset = 0 } = {}) =>
    rpc('admin_posting_feed', {
      p_created_by: createdBy,
      p_status: status,
      p_search: search,
      p_limit: limit,
      p_offset: offset,
    }),
  saveListing: (id, ownerId, data, note = '') =>
    rpc('admin_save_listing', { p_id: id || null, p_owner: ownerId || null, p_data: data, p_note: note }),
  setStatus: (ids, status, reason = '', notify = true) =>
    rpc('admin_set_listing_status', { p_ids: ids, p_status: status, p_reason: reason, p_notify: notify }),
  deleteListings: async (ids, reason = '') => {
    const result = await rpc('admin_delete_listings', { p_ids: ids, p_reason: reason });
    await removePhotos(result?.images);
    return result;
  },

  ownerLookup: (phone) => rpc('admin_owner_lookup', { p_phone: phone, p_user: null }),
  owner: (id) => rpc('admin_owner_lookup', { p_phone: null, p_user: id }),
  assistedOwners: (search = '', limit = 20) => rpc('admin_assisted_owners', { p_search: search, p_limit: limit }),
  ensureOwner: ({ phone, name, consent, note }) => edge('ensure_owner', { phone, name, consent, note }),

  users: (f = {}) =>
    rpc('admin_list_users', {
      p_search: f.search || '',
      p_filter: f.filter || 'all',
      p_limit: f.limit || 25,
      p_offset: f.offset || 0,
    }),
  user: (id) => rpc('admin_user_detail', { p_user: id }),
  banUser: (id, duration, reason) => edge('ban_user', { user_id: id, duration, reason }),
  unbanUser: (id) => edge('unban_user', { user_id: id }),
  deleteUser: (id, reason) => edge('delete_user', { user_id: id, reason }),

  reports: (status = 'open', offset = 0, limit = 30) =>
    rpc('admin_reports', { p_status: status, p_limit: limit, p_offset: offset }),
  resolveReports: (ids, status, note = '', notify = true) =>
    rpc('admin_resolve_reports', { p_ids: ids, p_status: status, p_note: note, p_notify: notify }),

  tickets: (status = 'open', search = '', offset = 0, limit = 30) =>
    rpc('admin_tickets', { p_status: status, p_search: search, p_limit: limit, p_offset: offset }),
  updateTicket: (id, status, reply, notify = true) =>
    rpc('admin_update_ticket', { p_id: id, p_status: status, p_reply: reply, p_notify: notify }),
  ticketChat: (id) => rpc('admin_ticket_conversation', { p_ticket: id }),

  services: (status = '', offset = 0, limit = 30) =>
    rpc('admin_services', { p_status: status, p_limit: limit, p_offset: offset }),
  updateService: (id, status, note = '', notify = true) =>
    rpc('admin_update_service', { p_id: id, p_status: status, p_note: note, p_notify: notify }),

  leads: (kind = 'visits', offset = 0, limit = 30) => rpc('admin_leads', { p_kind: kind, p_limit: limit, p_offset: offset }),
  broadcast: (title, body, audience, userId = null) =>
    rpc('admin_broadcast', { p_title: title, p_body: body, p_audience: audience, p_user: userId }),

  team: () => rpc('admin_team'),
  setRole: (userId, role) => rpc('admin_team_set_role', { p_user: userId, p_role: role }),
  addTeamMember: async ({ phone, name, role }) => {
    const owner = await edge('ensure_owner', { phone, name, mark_assisted: false });
    await rpc('admin_team_set_role', { p_user: owner.user_id, p_role: role });
    return owner;
  },

  audit: (action = '', offset = 0, limit = 50) => rpc('admin_audit', { p_action: action, p_limit: limit, p_offset: offset }),

  uploadPhoto,
  removePhotos,
};
