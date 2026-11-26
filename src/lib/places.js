// Google Places Autocomplete (Places API New) for the DC website.
//
// The Google key is NOT in the browser — it lives in Supabase Secrets and is
// used only by the `places` Edge Function. The site calls that function, so the
// key is never exposed. When the function is unreachable (e.g. local preview),
// the caller falls back to the built-in Chennai locality list.

import { invoke, configured, IS_PREVIEW } from './supabase';

export const placesEnabled = configured && !IS_PREVIEW;

let sessionToken = null; // one token per "type → select" session (for billing)
const newToken = () =>
  (globalThis.crypto && crypto.randomUUID && crypto.randomUUID()) ||
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** Live suggestions for `input`. Returns `[{ placeId, primary, secondary }]`. */
export async function placeSuggestions(input) {
  if (!sessionToken) sessionToken = newToken();
  const data = await invoke('places', { action: 'autocomplete', input, sessionToken });
  return (data?.suggestions || []).map((s) => ({
    placeId: s.placeId,
    primary: s.primary || '',
    secondary: s.secondary || '',
  }));
}

/** Resolve a chosen suggestion to `{ name, address, lat, lng }`. Ends the session. */
export async function placeDetails(item) {
  const data = await invoke('places', { action: 'details', placeId: item.placeId, sessionToken });
  sessionToken = null;
  return {
    name: data?.name || item.primary,
    address: data?.address || '',
    lat: data?.lat ?? null,
    lng: data?.lng ?? null,
  };
}
