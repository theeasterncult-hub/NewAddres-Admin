// A small, dependency-free Supabase client for the DC website:
// phone-OTP auth, PostgREST queries, RPCs and Storage uploads over fetch.
// Queries are declarative ({ filters, order, limit }) so the same calls run
// against the real backend here and against the in-memory preview backend.

const env = import.meta.env || {};
export const SUPABASE_URL = String(env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const KEY = env.VITE_SUPABASE_ANON_KEY || '';
const STORE = 'dc-web-session';
const BUCKET = 'property-photos';

export const configured = Boolean(SUPABASE_URL && KEY);
export const IS_PREVIEW = false;

export class DbError extends Error {
  constructor(message, code = '', status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// ── Session ──────────────────────────────────────────────────────────────────
function loadSession() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    return s && s.access_token ? s : null;
  } catch {
    return null;
  }
}
let session = loadSession();
const listeners = new Set();

function saveSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(STORE, JSON.stringify(next));
    else localStorage.removeItem(STORE);
  } catch {
    /* private mode: session lives in memory only */
  }
  listeners.forEach((fn) => fn(next));
}

const withExpiry = (s) => ({ ...s, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) });

// ── HTTP ─────────────────────────────────────────────────────────────────────
async function raw(path, { method = 'GET', body, rawBody, headers = {}, token } = {}) {
  const h = { apikey: KEY, Authorization: `Bearer ${token || KEY}`, ...headers };
  let payload;
  if (rawBody !== undefined) payload = rawBody;
  else if (body !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(SUPABASE_URL + path, { method, headers: h, body: payload });
  } catch {
    throw new DbError('No internet connection. Please check your network and try again.', 'network');
  }
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const message = (data && (data.msg || data.message || data.error_description || data.error)) || `Request failed (${res.status})`;
    throw new DbError(String(message), String((data && (data.code || data.error_code)) || res.status), res.status);
  }
  return { data, res };
}

let refreshing = null;
async function accessToken(force = false) {
  if (!session) return null;
  const now = Math.floor(Date.now() / 1000);
  if (!force && session.expires_at - now > 60) return session.access_token;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const { data } = await raw('/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          body: { refresh_token: session.refresh_token },
        });
        saveSession(withExpiry(data));
      } catch (e) {
        // A rejected refresh token means the session is over; a network error does not.
        if (e.status === 400 || e.status === 401 || e.status === 403) saveSession(null);
      } finally {
        refreshing = null;
      }
    })();
  }
  await refreshing;
  return session?.access_token || null;
}

async function request(path, options = {}) {
  const token = await accessToken();
  try {
    return await raw(path, { ...options, token: token || undefined });
  } catch (e) {
    if (e.status === 401 && token) {
      const again = await accessToken(true);
      if (again) return raw(path, { ...options, token: again });
    }
    throw e;
  }
}

// ── Auth (phone OTP — same login as the DC app) ──────────────────────────────
export const auth = {
  get session() {
    return session;
  },
  get user() {
    return session?.user || null;
  },
  get uid() {
    return session?.user?.id || null;
  },
  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  async sendOtp(phone) {
    await raw('/auth/v1/otp', { method: 'POST', body: { phone, create_user: true, channel: 'sms' } });
  },
  async verifyOtp(phone, token) {
    const { data } = await raw('/auth/v1/verify', { method: 'POST', body: { type: 'sms', phone, token } });
    if (!data?.access_token) throw new DbError('Could not sign in. Please request a new OTP.');
    saveSession(withExpiry(data));
    return data.user;
  },
  async signOut() {
    try {
      if (session) await raw('/auth/v1/logout', { method: 'POST', token: session.access_token });
    } catch {
      /* ignore */
    }
    saveSession(null);
  },
};

// ── PostgREST ────────────────────────────────────────────────────────────────
const enc = encodeURIComponent;
const quote = (v) => {
  const s = String(v);
  return /[,(){}"\s]/.test(s) ? `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : s;
};

/** [column, op, value] -> PostgREST query parameter. */
function filterParam([column, op, value]) {
  const col = enc(column);
  switch (op) {
    case 'in':
      return `${col}=in.(${value.map((v) => enc(quote(v))).join(',')})`;
    case 'cs':
      return `${col}=cs.${enc(`{${value.map(quote).join(',')}}`)}`;
    case 'wfts':
      return `${col}=wfts(simple).${enc(value)}`;
    case 'ilike':
    case 'like':
      return `${col}=${op}.${enc(String(value).replace(/%/g, '*'))}`;
    case 'is':
      return `${col}=is.${value}`;
    default:
      return `${col}=${op}.${enc(String(value))}`;
  }
}

function queryString({ select = '*', filters = [], order = [], limit, offset } = {}) {
  const parts = [`select=${enc(select)}`, ...filters.map(filterParam)];
  if (order.length) parts.push(`order=${order.map(([c, asc]) => `${enc(c)}.${asc ? 'asc' : 'desc'}`).join(',')}`);
  if (limit != null) parts.push(`limit=${limit}`);
  if (offset) parts.push(`offset=${offset}`);
  return parts.join('&');
}

export const db = {
  /** Rows, or { rows, total } when count is true. */
  async select(table, options = {}) {
    const headers = options.count ? { Prefer: 'count=exact' } : {};
    const { data, res } = await request(`/rest/v1/${table}?${queryString(options)}`, { headers });
    if (!options.count) return data || [];
    const range = res.headers.get('content-range') || '';
    const total = Number(range.split('/')[1]);
    return { rows: data || [], total: Number.isFinite(total) ? total : (data || []).length };
  },
  async one(table, options = {}) {
    const rows = await db.select(table, { ...options, limit: 1 });
    return rows[0] || null;
  },
  async count(table, filters = []) {
    const { total } = await db.select(table, { select: 'id', filters, limit: 1, count: true });
    return total;
  },
  async insert(table, rows, { returning = false, select = '*', upsert = false } = {}) {
    const prefer = [returning ? 'return=representation' : 'return=minimal'];
    if (upsert) prefer.push('resolution=merge-duplicates');
    const qs = returning ? `?select=${enc(select)}` : '';
    const { data } = await request(`/rest/v1/${table}${qs}`, { method: 'POST', body: rows, headers: { Prefer: prefer.join(',') } });
    return data;
  },
  async update(table, patch, filters, { returning = false } = {}) {
    const qs = filters.map(filterParam).join('&');
    const { data } = await request(`/rest/v1/${table}?${qs}${returning ? '&select=*' : ''}`, {
      method: 'PATCH',
      body: patch,
      headers: { Prefer: returning ? 'return=representation' : 'return=minimal' },
    });
    return data;
  },
  async remove(table, filters) {
    await request(`/rest/v1/${table}?${filters.map(filterParam).join('&')}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  },
  async rpc(name, args = {}) {
    const { data } = await request(`/rest/v1/rpc/${name}`, { method: 'POST', body: args });
    return data;
  },
  async upload(path, blob, contentType) {
    await request(`/storage/v1/object/${BUCKET}/${path.split('/').map(enc).join('/')}`, {
      method: 'POST',
      rawBody: blob,
      headers: { 'Content-Type': contentType, 'x-upsert': 'false', 'cache-control': '3600' },
    });
    return db.publicUrl(path);
  },
  publicUrl: (path) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`,
};

// Call a Supabase Edge Function (e.g. the Google Places proxy). Sends the
// session token when signed in, otherwise the anon key — same as PostgREST.
export async function invoke(name, body) {
  const { data } = await request(`/functions/v1/${name}`, { method: 'POST', body });
  return data;
}

export const _internal = { filterParam, queryString };
