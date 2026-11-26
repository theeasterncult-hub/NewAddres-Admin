/**
 * Form state layer shared by the website and the admin panel.
 *
 * `listingSchema.js` says WHICH fields exist for a flow and what a valid value
 * is — it is the single copy of the mobile app's posting flow. This file holds
 * the bits a *form* needs on top of that: an empty state, what to keep when the
 * category changes, a title suggestion, and one validate/submit pair.
 *
 * Both apps import this file unchanged, so the website, the admin panel and the
 * Flutter app ask for exactly the same information — no more, no less.
 */

import {
  AD_LABEL, CATEGORIES, OPTIONS, SCHEMA_VERSION, STEP_TITLES,
  adTypes, amenitiesFor, buildRow, fieldsFor, flowFor, purposeFor, saleBranch,
} from './listingSchema';

export {
  AD_LABEL, CATEGORIES, OPTIONS, SCHEMA_VERSION, STEP_TITLES,
  adTypes, amenitiesFor, buildRow, fieldsFor, flowFor, purposeFor, saleBranch,
};

export const CITY = 'Chennai';

export const LOCALITIES = [
  'Adambakkam', 'Adyar', 'Alandur', 'Alapakkam', 'Alwarpet', 'Ambattur', 'Aminjikarai', 'Anakaputhur', 'Anna Nagar', 'Anna Nagar West',
  'Annanur', 'Arumbakkam', 'Ashok Nagar', 'Avadi', 'Ayanavaram', 'Ayappakkam', 'Besant Nagar', 'Chetpet', 'Chitlapakkam', 'Choolai',
  'Choolaimedu', 'Chromepet', 'Egmore', 'Ekkatuthangal', 'Ennore', 'Gerugambakkam', 'Gopalapuram', 'Guduvanchery', 'Guindy',
  'Injambakkam', 'Iyyappanthangal', 'Jafferkhanpet', 'Kaladipet', 'Kallikuppam', 'Kandanchavadi', 'Karapakkam', 'Kasturba Nagar',
  'Kattupakkam', 'Kazhipattur', 'Keelkattalai', 'Kelambakkam', 'Kilpauk', 'Kodambakkam', 'Kodungaiyur', 'Kolapakkam', 'Kolathur',
  'Korattur', 'Kottivakkam', 'Kotturpuram', 'Kovilambakkam', 'Koyambedu', 'Kundrathur', 'Madambakkam', 'Madhavaram', 'Madipakkam',
  'Maduravoyal', 'Mahalingapuram', 'Manali', 'Manapakkam', 'Mandaveli', 'Mangadu', 'Mannivakkam', 'Medavakkam', 'Meenambakkam',
  'Mogappair', 'Moolakadai', 'Moulivakkam', 'Mudichur', 'Mugalivakkam', 'Mylapore', 'Nandambakkam', 'Nandanam', 'Nanganallur',
  'Nanmangalam', 'Navalur', 'Neelankarai', 'Nesapakkam', 'Nolambur', 'Nungambakkam', 'Okkiyam Thoraipakkam', 'Okkiyampet', 'OMR',
  'Otteri', 'Padi', 'Padur', 'Palavakkam', 'Pallavaram', 'Pallikaranai', 'Pammal', 'Pazhavanthangal', 'Peerkankaranai', 'Perambur',
  'Perungalathur', 'Perungudi', 'Poonamallee', 'Porur', 'Pozhichalur', 'Pudupakkam', 'Pulianthope', 'Purasaiwakkam', 'Puzhal',
  'Puzhuthivakkam', 'Raja Annamalai Puram', 'Ramapuram', 'Red Hills', 'Royapettah', 'Royapuram', 'Saidapet', 'Saligramam',
  'Sanatorium', 'Santhome', 'Selaiyur', 'Sembakkam', 'Semmancheri', 'Sholinganallur', 'Siruseri', 'Sithalapakkam', 'St Thomas Mount',
  'T Nagar', 'Tambaram', 'Tambaram East', 'Tambaram West', 'Taramani', 'Teynampet', 'Thalambur', 'Thirumangalam', 'Thirumullaivoyal',
  'Thiruneermalai', 'Thiruninravur', 'Thiruvanmiyur', 'Thiruverkadu', 'Thoraipakkam', 'Thousand Lights', 'Tirusulam', 'Tiruvottiyur',
  'Tondiarpet', 'Triplicane', 'Urapakkam', 'Vadapalani', 'Vadaperumbakkam', 'Valasaravakkam', 'Vanagaram', 'Vandalur', 'Velachery',
  'Vengaivasal', 'Villivakkam', 'Virugambakkam', 'Vyasarpadi', 'Washermanpet', 'West Mambalam', 'West Tambaram',
];

export const CATEGORY_META = {
  Residential: { icon: 'home', label: 'Residential' },
  Commercial: { icon: 'briefcase', label: 'Commercial' },
  'Land/Plot': { icon: 'layers', label: 'Plot / Land' },
};

export const TITLE_MIN = 5;
export const TITLE_MAX = 140;
export const DESC_MIN = 30;
export const DESC_MAX = 6000;
export const MAX_PHOTOS = 12;

/** Sections of the form, in order. 0 and 6 wrap the schema's steps 1–5. */
export const SECTIONS = [
  { id: 'basics', step: 0, title: 'What are you posting?' },
  { id: 'step1', step: 1, title: STEP_TITLES[1] },
  { id: 'step2', step: 2, title: STEP_TITLES[2] },
  { id: 'step3', step: 3, title: STEP_TITLES[3] },
  { id: 'step4', step: 4, title: STEP_TITLES[4] },
  { id: 'step5', step: 5, title: STEP_TITLES[5] },
  { id: 'photos', step: 6, title: 'Photos' },
];

export const sectionIdFor = (step) => SECTIONS.find((s) => s.step === step)?.id || 'basics';

/* ── State ──────────────────────────────────────────────────────────── */

/** Values that survive a change of category or ad type. */
const KEEP_ON_BRANCH_CHANGE = [
  'title', 'description', 'locality', 'street_address', 'directions_tip',
  'pincode', 'latitude', 'longitude', 'images', 'shown_by', 'secondary_phone',
  'visit_availability', 'available_all_day', 'visit_start_time', 'visit_end_time',
];

export function emptyState(category = 'Residential', ad = 'Rent') {
  return {
    category,
    adType: ad,
    status: 'active',
    values: {
      title: '',
      description: '',
      locality: '',
      street_address: '',
      amenities: [],
      images: [],
      latitude: '',
      longitude: '',
      available_all_day: false,
    },
  };
}

/** Switch category / ad type, dropping values that do not exist in the new flow. */
export function withBranch(state, category, ad) {
  const nextAd = adTypes(category).includes(ad) ? ad : adTypes(category)[0];
  const nextFlow = flowFor(category, nextAd);
  const allowed = new Set(fieldsFor(nextFlow).map((x) => x.key));
  const values = {};
  for (const [key, value] of Object.entries(state.values || {})) {
    if (allowed.has(key) || KEEP_ON_BRANCH_CHANGE.includes(key)) values[key] = value;
  }
  if (!Array.isArray(values.amenities)) values.amenities = [];
  if (!Array.isArray(values.images)) values.images = [];
  // Amenity lists differ per flow — keep only the ones the new flow offers.
  const offered = new Set(amenitiesFor(nextFlow));
  values.amenities = values.amenities.filter((a) => offered.has(a));
  return { ...state, category, adType: nextAd, values };
}

/** Read an existing `properties` row back into form state (for editing). */
export function stateFromRow(row) {
  if (!row) return emptyState();
  const category = CATEGORIES.includes(row.listing_category) ? row.listing_category : 'Residential';
  const ad = adTypes(category).includes(row.ad_type) ? row.ad_type : adTypes(category)[0];
  const flow = flowFor(category, ad);
  const base = emptyState(category, ad);
  const values = { ...base.values };
  // Fields live in their own column where one exists and in `details` either
  // way, so read the column first and fall back to the blob — that keeps
  // listings posted before the shared schema fully editable.
  const d = row.details && typeof row.details === 'object' ? row.details : {};
  const pick = (key) => (row[key] !== undefined && row[key] !== null ? row[key] : d[key]);

  for (const field of fieldsFor(flow)) {
    const v = pick(field.key);
    if (v === null || v === undefined) continue;
    values[field.key] = field.bool ? Boolean(v) : field.number ? String(v) : v;
  }
  values.title = row.title || '';
  values.description = row.description || '';
  values.locality = row.locality || '';
  values.pincode = pick('pincode') == null ? '' : String(pick('pincode'));
  values.amenities = Array.isArray(row.amenities) ? row.amenities : [];
  values.images = Array.isArray(row.images) ? row.images : [];
  const lat = pick('latitude');
  const lng = pick('longitude');
  values.latitude = lat == null ? '' : String(lat);
  values.longitude = lng == null ? '' : String(lng);
  return { category, adType: ad, status: row.status || 'active', values };
}

/* ── Validation ─────────────────────────────────────────────────────── */

const blank = (v) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

const floorOf = (s) => (s === 'Ground' || s === 'Basement' ? 0 : parseInt(s, 10));

/**
 * Every rule the app applies, in one place, returned in form order so the
 * "things left to fill" list reads top to bottom.
 */
export function validateForm(state) {
  const flow = flowFor(state.category, state.adType);
  const v = state.values || {};
  const out = [];
  const add = (key, step, message) => out.push({ key, step, message, section: sectionIdFor(step) });

  const title = (v.title || '').trim();
  if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
    add('title', 1, `Title must be ${TITLE_MIN}–${TITLE_MAX} characters.`);
  }
  const desc = (v.description || '').trim();
  if (desc.length < DESC_MIN || desc.length > DESC_MAX) {
    add('description', 1, `Description must be ${DESC_MIN}–${DESC_MAX.toLocaleString('en-IN')} characters.`);
  }

  for (const field of fieldsFor(flow)) {
    const value = v[field.key];
    if (field.required && blank(value) && !field.bool) {
      add(field.key, field.step, `${field.label} is required.`);
      continue;
    }
    if (blank(value)) continue;
    if (field.number) {
      const n = Number(value);
      const inr = (v) => '₹' + Number(v).toLocaleString('en-IN');
      const money = field.key === 'price' || field.key === 'deposit';
      if (!Number.isFinite(n) || n < 0) {
        add(field.key, field.step, `${field.label}: enter a number.`);
      } else if (n === 0 && field.required) {
        add(field.key, field.step, `${field.label} cannot be zero.`);
      } else if (field.min !== undefined && n < field.min && !(n === 0 && !field.required)) {
        // Catches the typo that matters: a rent of 3 instead of 30,000.
        add(
          field.key,
          field.step,
          money
            ? `${field.label} looks too low — did you mean ${inr(n * 1000)}? Enter at least ${inr(field.min)}.`
            : `${field.label}: enter at least ${field.min}.`,
        );
      } else if (field.max !== undefined && n > field.max) {
        add(
          field.key,
          field.step,
          money ? `${field.label} looks too high — at most ${inr(field.max)}.` : `${field.label}: at most ${field.max}.`,
        );
      }
    } else if (field.date && !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
      add(field.key, field.step, `${field.label}: pick a date.`);
    } else if (field.time && !/^\d{2}:\d{2}$/.test(String(value))) {
      add(field.key, field.step, `${field.label}: pick a time.`);
    }
  }

  const built = Number(v.built_up_area);
  const carpet = Number(v.carpet_area);
  if (Number.isFinite(built) && Number.isFinite(carpet) && carpet > built) {
    add('carpet_area', 1, 'Carpet area cannot be more than the built-up area.');
  }
  const fl = floorOf(v.floor_number);
  const tf = floorOf(v.total_floors);
  if (Number.isFinite(fl) && Number.isFinite(tf) && fl > tf) {
    add('floor_number', 1, 'Floor cannot be above the total floors.');
  }
  if (v.visit_start_time && v.visit_end_time && v.visit_end_time <= v.visit_start_time) {
    add('visit_end_time', 5, 'Visit end time must be after the start time.');
  }
  if (v.pincode && !/^6(0[0-9]|1[0-9]|2[0-9]|3[0-9])\d{3}$/.test(String(v.pincode))) {
    add('pincode', 2, 'Chennai PIN codes start with 600, 601, 602 or 603.');
  }
  const lat = v.latitude === '' ? null : Number(v.latitude);
  const lng = v.longitude === '' ? null : Number(v.longitude);
  if (lat !== null && (!Number.isFinite(lat) || lat < 12.6 || lat > 13.6)) {
    add('latitude', 2, 'Latitude looks outside Chennai.');
  }
  if (lng !== null && (!Number.isFinite(lng) || lng < 79.8 || lng > 80.6)) {
    add('longitude', 2, 'Longitude looks outside Chennai.');
  }
  if ((lat === null) !== (lng === null)) {
    add('longitude', 2, 'Enter both latitude and longitude, or neither.');
  }

  return out;
}

/* ── Submission ─────────────────────────────────────────────────────── */

/**
 * Form state → a row for `properties`, in the exact shape the Flutter app
 * inserts: `listing_category` (not `category`), `purpose` derived from the ad
 * type, the map pin inside `details`, and brokerage pinned at zero.
 */
export function rowFrom(state, extra = {}) {
  const flow = flowFor(state.category, state.adType);
  const v = state.values || {};
  const over = {
    city: CITY,
    listing_category: state.category,
    ad_type: state.adType,
    listing_type: state.adType,
    purpose: purposeFor(state.category, state.adType),
    status: state.status || 'active',
    ...extra,
  };
  const row = buildRow(
    flow,
    { ...v, title: (v.title || '').trim(), description: (v.description || '').trim() },
    over,
  );
  if (!row.amenities) row.amenities = [];
  if (!row.images) row.images = [];
  return row;
}

/** A row-shaped object for the live preview card. */
export const previewOf = (state) => ({
  id: 'preview',
  ...rowFrom(state),
  created_at: new Date().toISOString(),
});

/* ── Search filters ─────────────────────────────────────────────────── */

/**
 * The property types a seeker can filter by, for one category and ad type.
 * Read from the same option lists the posting form uses, so a filter can never
 * offer a type nobody can post — or miss one that was added.
 */
export function apartmentTypesFor(category, ad) {
  const flow = flowFor(category, ad || adTypes(category)[0]);
  switch (flow) {
    case 'plot':
    case 'pg':
      // The plot and PG flows do not ask for a property type, so there is
      // nothing to filter on — the panel hides the control.
      return [];
    case 'commercial_rent':
    case 'commercial_sale':
      return OPTIONS.commercial_property_type;
    case 'flatmate':
      return OPTIONS.flatmate_apartment_type;
    default:
      return OPTIONS.apartment_type;
  }
}

/* ── Display ────────────────────────────────────────────────────────── */

/** Never shown as a detail row: private, or already in the header/overview. */
const NOT_A_DETAIL_ROW = new Set([
  'locality', 'street_address', 'directions_tip', 'pincode', 'secondary_phone',
  'shown_by', 'title', 'description', 'price', 'deposit', 'available_from',
  'images', 'amenities', 'latitude', 'longitude',
]);

const YES_NO = (v) => (v ? 'Yes' : 'No');

/**
 * The detail rows to show for a saved listing, in the order they were asked.
 *
 * Values come from the real columns. Listings saved before the shared schema
 * kept their extras in the `details` blob, so that is read as a fallback —
 * old listings keep displaying correctly without a backfill.
 */
export function detailRowsFor(row) {
  if (!row) return [];
  const category = CATEGORIES.includes(row.listing_category) ? row.listing_category : 'Residential';
  const ad = adTypes(category).includes(row.ad_type) ? row.ad_type : adTypes(category)[0];
  const legacy = row.details && typeof row.details === 'object' ? row.details : {};
  const out = [];
  for (const field of fieldsFor(flowFor(category, ad))) {
    if (NOT_A_DETAIL_ROW.has(field.key)) continue;
    const raw = row[field.key] ?? legacy[field.key];
    if (raw === null || raw === undefined || raw === '') continue;
    if (Array.isArray(raw)) {
      if (!raw.length) continue;
      out.push([field.label, raw.join(', ')]);
      continue;
    }
    if (field.bool) {
      if (raw === false) continue;
      out.push([field.label, YES_NO(raw)]);
      continue;
    }
    out.push([field.label, String(raw)]);
  }
  return out;
}

/* ── Title suggestion ───────────────────────────────────────────────── */

export function suggestTitle(state) {
  const v = state.values || {};
  const sale = saleBranch(state.adType);
  const purpose = purposeFor(state.category, state.adType);
  const bits = [];

  if (v.bhk_type) bits.push(v.bhk_type);
  else if (v.beds_available) bits.push(`${v.beds_available}-bed`);

  if (purpose === 'PG') bits.push('PG');
  else if (state.category === 'Land/Plot') bits.push(v.plot_type || 'plot');
  else if (state.category === 'Commercial') bits.push(v.commercial_type || 'commercial space');
  else bits.push((v.apartment_type || 'home').toLowerCase());

  if (v.furnishing && v.furnishing !== 'Unfurnished') bits.push(v.furnishing.toLowerCase());
  bits.push(sale ? 'for sale' : purpose === 'Flatmate' ? 'needs a flatmate' : 'for rent');
  if (v.locality) bits.push(`in ${v.locality}`);

  const text = bits.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const titled = text.charAt(0).toUpperCase() + text.slice(1);
  return titled.slice(0, TITLE_MAX);
}
