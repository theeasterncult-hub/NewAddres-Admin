// The single description of what Never Commission asks when a property is posted.
//
// This file is generated from the app's posting flows (lib/rent_posting.dart,
// lib/sell_posting_options.dart, lib/pg_posting.dart, lib/flatmate_posting.dart
// and lib/commercial_sale_options.dart) and the live `properties` columns.
// It is byte-identical in website/src/lib and admin-panel/src/lib — if you
// change one, copy it to the other, or the three surfaces drift apart and a
// listing posted on the web stops being editable in the app.
//
// Rules this encodes:
//   • Every key here is a real column on `properties`. Nothing lands in the
//     `details` blob any more, so the web, the admin panel and the app all
//     read and write the same places.
//   • Ask for what a seeker actually needs to decide on a property, and stop.
//     Each extra question loses posts.

export const SCHEMA_VERSION = 2;

/* ── Top-level choices ──────────────────────────────────────────────── */

export const CATEGORIES = ['Residential', 'Commercial', 'Land/Plot'];

export const adTypes = (category) =>
  category === 'Commercial'
    ? ['Rent', 'Sale']
    : category === 'Land/Plot'
      ? ['Resale']
      : ['Rent', 'Sale', 'PG/Hostel', 'Flatmates'];

export const AD_LABEL = {
  Rent: 'Rent',
  Sale: 'Sell',
  'PG/Hostel': 'PG / Hostel',
  Flatmates: 'Flatmates',
  Resale: 'Sell',
};

export function purposeFor(category, ad) {
  if (category === 'Commercial') return 'Commercial';
  if (category === 'Land/Plot') return 'Buy';
  return { Sale: 'Buy', 'PG/Hostel': 'PG', Flatmates: 'Flatmate' }[ad] || 'Rent';
}

/** Which app flow a listing belongs to. Drives the field set below. */
export function flowFor(category, ad) {
  if (category === 'Land/Plot') return 'plot';
  if (category === 'Commercial') return ad === 'Rent' ? 'commercial_rent' : 'commercial_sale';
  if (ad === 'PG/Hostel') return 'pg';
  if (ad === 'Flatmates') return 'flatmate';
  if (ad === 'Sale') return 'sell';
  return 'rent';
}

export const saleBranch = (ad) => ad === 'Sale' || ad === 'Resale';

/* ── Option lists, in the app's order ───────────────────────────────── */

const numbers = (n, from = 1) => Array.from({ length: n }, (_, i) => String(i + from));

export const OPTIONS = {
  apartment_type: ['Apartment', 'Independent House/Villa', 'Gated Community Villa'],
  flatmate_apartment_type: ['Apartment', 'Independent House/Villa', 'Gated Community Villa'],
  bhk_type: ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK', '5+ BHK'],
  sell_bhk_type: ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK'],
  facing: ['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'],
  property_age: ['New Property', 'Less than 1 year', '1–5 years', '5–10 years', '10–15 years', 'Above 15 years'],
  sell_property_age: ['Less than 1 year', '1–3 years', '3–5 years', '5–10 years', '10+ years'],
  floor: ['Ground', ...numbers(50)],
  total_floors: numbers(50),
  floor_type: ['Marble', 'Vitrified Tiles', 'Wooden', 'Granite', 'Mosaic', 'Cement', 'Other'],
  ownership_type: ['Self', 'Joint', 'Company'],
  commercial_ownership: ['Freehold', 'Leasehold', 'Co-operative Society', 'Power of Attorney'],
  furnishing: ['Unfurnished', 'Semi-furnished', 'Fully furnished'],
  parking: ['None', 'Bike', 'Car', 'Both'],
  commercial_parking: ['None', 'Covered', 'Open', 'Both'],
  tenant: ['Anyone', 'Family', 'Bachelor Male', 'Bachelor Female', 'Company'],
  pg_tenant: ['Students', 'Working Professionals', 'Both'],
  // From lib/posting.dart: _buildPgStep3's radio group, the pgRules
  // checkboxes, and the pgAvailabilitySegment options.
  pg_for: ['Male', 'Female', 'Anyone'],
  pg_rules: ['No Smoking', 'No Guardians', 'No Non-veg', 'No Drinking'],
  pg_availability: ['Everyday', 'Weekday', 'Weekend'],
  flatmate_tenant: ['Male', 'Female', 'Anyone'],
  flatmate_room_type: ['Single room', 'Shared room'],
  shown_by: ['Owner', 'Need Help'],
  sell_shown_by: ['Me', 'Family/Friend', 'Neighbour', 'Security', 'Tenant', 'Other'],
  commercial_shown_by: ['I will show', 'Need Help', 'Caretaker', 'Security', 'Friend / Relative', 'Neighbour'],
  current_situation: ['Ready to Move', 'Under Construction', 'Under Renovation', 'Vacant'],
  sell_current_situation: ['Self-occupied', 'Tenant-occupied', 'Vacant'],
  commercial_current_situation: ['Vacant', 'Under Construction', 'Rented'],
  water_supply: ['Corporation', 'Borewell', 'Both', 'Tanker', 'Other'],
  power_backup: ['None', 'Partial', 'Full'],
  maintenance: [
    'Maintenance Included', '₹500', '₹1,000', '₹1,500', '₹2,000', '₹2,500',
    '₹3,000', '₹4,000', '₹5,000', '₹7,500', '₹10,000+',
  ],
  visit_availability: ['Everyday', 'Weekday', 'Weekend'],
  yes_no: ['Yes', 'No'],
  commercial_property_type: [
    'Office', 'Co-working', 'Shop', 'Showroom', 'Warehouse',
    'Industrial shed', 'Industrial building', 'Other business',
  ],
  commercial_building_type: [
    'Business park', 'Mall', 'Standalone building', 'Independent shop', 'Independent house',
  ],
  commercial_floor: ['Basement', 'Ground', ...numbers(19), '20+'],
  commercial_total_floors: ['Ground', ...numbers(19), '20+'],
  commercial_property_age: [
    'Under Construction', 'Less than 1 year', '1 to 3 years',
    '3 to 5 years', '5 to 10 years', '10+ years',
  ],
  washroom: ['Private', 'Shared', 'Both'],
  lift: ['None', '1', '2', '3', '4+'],
  water_storage: ['Corporation', 'Borewell', 'Both', 'None'],
  available_not: ['Available', 'Not Available'],
  running_business: [
    'None', 'IT / Software', 'Retail / Shop', 'Clinic / Hospital',
    'Restaurant / Cafe', 'Finance / Banking', 'Other',
  ],
  previous_occupancy: [
    'Never occupied', 'Office', 'Retail', 'Clinic', 'Warehouse', 'Restaurant', 'Other',
  ],
};

/** Amenity checklists, per flow. */
export const AMENITY_SETS = {
  rent: [
    'Air-Conditioner', 'Club', 'Playground', 'Gas', 'Rain Water Harvesting', 'Sewage',
    'Power Backup', 'Lift', 'Fire-Alarm', 'House-Keeper', 'Park', 'Shopping Center',
    'Swimming Pool', 'Intercom', 'Visitor Parking', 'Internet',
  ],
  sell: [
    'Air-Conditioner', 'Club', 'Playground', 'Gas', 'Rain Water Harvesting', 'Sewage',
    'Lift', 'Fire-Alarm', 'House-Keeper', 'Park', 'Shopping Center', 'Swimming Pool',
    'Intercom', 'Visitor Parking', 'Internet',
  ],
  flatmate: [
    'Club', 'Gas', 'Sewage', 'Power Backup', 'Lift', 'Fire-Alarm', 'House-Keeper',
    'Park', 'Shopping Center', 'Swimming Pool', 'Intercom', 'Visitor Parking',
  ],
  // 'Gyser' is misspelt to match lib/pg_posting.dart exactly: that is the
  // string the app writes and getRoomAmenityIcon() switches on. Spelling it
  // correctly here would save a value the app does not recognise.
  pg_room: ['Cupboard', 'TV', 'AC', 'Gyser', 'Attached Toilet', 'Bedding'],
  // 'Refrigator' is misspelt deliberately: it is the exact string the app
  // stores and the one getPgGeneralAmenityIcon() in lib/pg_posting.dart
  // switches on. Correcting the spelling here would save a value the app
  // does not recognise, and the tile would lose its icon.
  pg_general: [
    'Wifi', 'Common Tv', 'Lift', 'Power Backup', 'Mess', 'Refrigator', 'Cooking Allowed',
  ],
  commercial_ideal_for: ['Bank', 'Service Center', 'Showroom', 'ATM', 'Retail'],
  commercial_features: ['On Main Road', 'Corner Property'],
};

/** Shown on the commercial flows, where a gym or playground makes no sense. */
AMENITY_SETS.commercial = [
  'Lift', 'Power Backup', 'Air-Conditioner', 'Fire-Alarm', 'Visitor Parking',
  'Internet', 'Intercom', 'House-Keeper', 'Sewage', 'Rain Water Harvesting',
];

export const amenitiesFor = (flow) => {
  if (flow === 'pg') return AMENITY_SETS.pg_general;
  if (flow === 'commercial_rent' || flow === 'commercial_sale') return AMENITY_SETS.commercial;
  if (flow === 'plot') return [];
  return AMENITY_SETS[flow] || AMENITY_SETS.rent;
};

/* ── Field definitions ──────────────────────────────────────────────── */

/**
 * @param key      column on `properties`
 * @param label    what the owner reads
 * @param step     1 property · 2 locality · 3 price · 4 amenities · 5 extras
 * @param opts     { options, number, required, help, multi, bool, time, date, min, max }
 */
const f = (key, label, step, opts = {}) => ({
  key,
  label,
  step,
  options: opts.options || null,
  number: Boolean(opts.number),
  required: Boolean(opts.required),
  help: opts.help || '',
  multi: Boolean(opts.multi),
  bool: Boolean(opts.bool),
  time: Boolean(opts.time),
  date: Boolean(opts.date),
  rooms: Boolean(opts.rooms),
  min: opts.min,
  max: opts.max,
});

const LOCALITY = [
  f('locality', 'Locality', 2, { required: true }),
  f('street_address', 'Street / area / landmark', 2, { required: true }),
  f('pincode', 'PIN code', 2, {
    number: true,
    required: true,
    help: 'Chennai PIN codes start with 600, 601, 602 or 603.',
  }),
  f('directions_tip', 'How to reach (optional)', 2, {
    help: 'A line that saves a phone call: “opposite the water tank, second gate”.',
  }),
];

/** The app's PG scheduler asks `availability`, not `visit_availability`. */
const PG_VISIT = [
  f('shown_by', 'Who will show the property', 4, { options: OPTIONS.shown_by, required: true }),
  f('secondary_phone', 'Alternate phone (optional)', 4),
  f('availability', 'Available for visits', 5, { options: OPTIONS.pg_availability }),
  f('available_all_day', 'Any time of day', 5, { bool: true }),
  f('visit_start_time', 'Visits from', 5, { time: true }),
  f('visit_end_time', 'Visits until', 5, { time: true }),
];

const VISIT = [
  f('shown_by', 'Who will show the property', 4, { options: OPTIONS.shown_by, required: true }),
  f('secondary_phone', 'Alternate phone (optional)', 4),
  f('visit_availability', 'Available for visits', 5, { options: OPTIONS.visit_availability }),
  f('available_all_day', 'Any time of day', 5, { bool: true }),
  f('visit_start_time', 'Visits from', 5, { time: true }),
  f('visit_end_time', 'Visits until', 5, { time: true }),
];

const RESIDENTIAL_CORE = [
  f('apartment_type', 'Property type', 1, { options: OPTIONS.apartment_type, required: true }),
  f('bhk_type', 'BHK', 1, { options: OPTIONS.bhk_type, required: true }),
  f('built_up_area', 'Built-up area (sq.ft)', 1, { number: true, required: true, min: 80, max: 100000 }),
  f('carpet_area', 'Carpet area (sq.ft)', 1, {
    number: true,
    help: 'What you actually walk on. Cannot be more than the built-up area.',
  }),
  f('facing', 'Facing', 1, { options: OPTIONS.facing }),
  f('property_age', 'Property age', 1, { options: OPTIONS.property_age, required: true }),
  f('floor_number', 'Floor', 1, { options: OPTIONS.floor, required: true }),
  f('total_floors', 'Total floors', 1, { options: OPTIONS.total_floors, required: true }),
];

const COMFORT = [
  f('bathrooms', 'Bathrooms', 4, { number: true, required: true, min: 1, max: 10 }),
  f('balconies', 'Balconies', 4, { number: true, max: 10 }),
  f('parking', 'Parking', 4, { options: OPTIONS.parking }),
  f('water_supply', 'Water supply', 4, { options: OPTIONS.water_supply }),
  f('power_backup', 'Power backup', 4, { options: OPTIONS.power_backup }),
  f('has_gated_security', 'Gated security', 4, { bool: true }),
  f('has_gym', 'Gym', 4, { bool: true }),
];

/** The sell flow does not ask about parking, so neither do web and admin. */
const COMFORT_NO_PARKING = COMFORT.filter((x) => x.key !== 'parking');

/** Fields per flow, in the order the app asks them. */
export function fieldsFor(flow) {
  switch (flow) {
    case 'rent':
      return [
        ...RESIDENTIAL_CORE,
        f('furnishing', 'Furnishing', 1, { options: OPTIONS.furnishing, required: true }),
        ...LOCALITY,
        f('price', 'Monthly rent (₹)', 3, { number: true, required: true, min: 1000, max: 10000000 }),
        f('deposit', 'Deposit (₹)', 3, { number: true, required: true, min: 0, max: 100000000 }),
        f('maintenance', 'Maintenance', 3, { options: OPTIONS.maintenance }),
        f('price_negotiable', 'Rent negotiable', 3, { bool: true }),
        f('available_from', 'Available from', 3, { date: true }),
        f('tenant', 'Preferred tenants', 3, { options: OPTIONS.tenant }),
        f('current_situation', 'Current situation', 4, { options: OPTIONS.current_situation }),
        ...COMFORT,
        ...VISIT,
      ];

    case 'sell':
      return [
        f('apartment_type', 'Property type', 1, { options: OPTIONS.apartment_type, required: true }),
        f('bhk_type', 'BHK', 1, { options: OPTIONS.sell_bhk_type, required: true }),
        f('ownership_type', 'Ownership', 1, { options: OPTIONS.ownership_type, required: true }),
        f('built_up_area', 'Built-up area (sq.ft)', 1, { number: true, required: true, min: 80, max: 100000 }),
        f('carpet_area', 'Carpet area (sq.ft)', 1, { number: true, min: 80, max: 100000 }),
        f('facing', 'Facing', 1, { options: OPTIONS.facing, required: true }),
        f('property_age', 'Property age', 1, { options: OPTIONS.sell_property_age, required: true }),
        f('floor_type', 'Flooring', 1, { options: OPTIONS.floor_type }),
        f('floor_number', 'Floor', 1, { options: OPTIONS.floor, required: true }),
        f('total_floors', 'Total floors', 1, { options: OPTIONS.total_floors, required: true }),
        ...LOCALITY,
        f('price', 'Expected price (₹)', 3, { number: true, required: true, min: 100000, max: 10000000000 }),
        f('price_negotiable', 'Price negotiable', 3, { bool: true }),
        f('current_situation', 'Current situation', 4, { options: OPTIONS.sell_current_situation }),
        ...COMFORT_NO_PARKING,
        f('shown_by', 'Who will show the property', 4, { options: OPTIONS.sell_shown_by, required: true }),
        f('secondary_phone', 'Alternate phone (optional)', 4),
        f('has_sale_deed', 'Sale deed available', 5, { options: OPTIONS.yes_no }),
        f('has_occupancy_certificate', 'Occupancy certificate', 5, { options: OPTIONS.yes_no }),
        f('property_tax_paid', 'Property tax paid', 5, { options: OPTIONS.yes_no }),
        f('visit_availability', 'Available for visits', 5, { options: OPTIONS.visit_availability }),
        f('available_all_day', 'Any time of day', 5, { bool: true }),
        f('visit_start_time', 'Visits from', 5, { time: true }),
        f('visit_end_time', 'Visits until', 5, { time: true }),
      ];

    // Mirrors the Flutter PG flow in lib/posting.dart (_buildPgStep1..7) and
    // lib/pg_posting.dart. The app runs seven named steps; the website keeps
    // its five-step frame, but the questions, the option values and what ends
    // up in `details` are the app's. Keys match the app's payload exactly, so
    // a PG posted here and one posted in the app are the same record.
    case 'pg':
      return [
        // App step 1 — Room Details.
        f('room_rates', 'Room types, rent and deposit', 1, { rooms: true, required: true }),
        f('bhk_type', 'Room sharing', 1, { options: OPTIONS.bhk_type }),
        f('built_up_area', 'Room area (sq.ft)', 1, { number: true, min: 80, max: 100000 }),
        f('furnishing', 'Furnishing', 1, { options: OPTIONS.furnishing }),
        // App step 2 — Locality Details.
        ...LOCALITY,
        // App step 3 — PG Details.
        f('pg_for', 'PG available for', 3, { options: OPTIONS.pg_for, required: true }),
        f('tenant', 'Preferred tenants', 3, { options: OPTIONS.pg_tenant, required: true }),
        f('price', 'Rent per bed (₹)', 3, { number: true, required: true, min: 1000, max: 200000 }),
        f('deposit', 'Deposit (₹)', 3, { number: true }),
        f('beds_available', 'Beds available', 3, { number: true, required: true, min: 1, max: 100 }),
        f('available_from', 'Available from', 3, { date: true, required: true }),
        f('food_included', 'Food included', 3, { bool: true }),
        f('gate_closing_time', 'Gate closing time', 3, { time: true }),
        // App step 4 — Amenities & Services.
        f('parking', 'Parking', 4, { options: OPTIONS.parking, required: true }),
        f('pg_rules', 'PG rules', 4, { multi: true, options: OPTIONS.pg_rules }),
        f('other_rules', 'Other rules', 4),
        f('laundry', 'Laundry included', 4, { bool: true }),
        f('warden', 'Warden available', 4, { bool: true }),
        f('room_cleaning', 'Room cleaning included', 4, { bool: true }),
        f('bathrooms', 'Bathrooms', 4, { number: true, max: 10 }),
        f('water_supply', 'Water supply', 4, { options: OPTIONS.water_supply }),
        f('power_backup', 'Power backup', 4, { options: OPTIONS.power_backup }),
        f('has_gated_security', 'Gated security', 4, { bool: true }),
        // App step 7 — Scheduler.
        ...PG_VISIT,
      ];

    case 'flatmate':
      return [
        f('apartment_type', 'Property type', 1, { options: OPTIONS.flatmate_apartment_type, required: true }),
        f('bhk_type', 'BHK', 1, { options: OPTIONS.bhk_type, required: true }),
        f('built_up_area', 'Built-up area (sq.ft)', 1, { number: true, min: 80, max: 100000 }),
        f('facing', 'Facing', 1, { options: OPTIONS.facing }),
        f('property_age', 'Property age', 1, { options: OPTIONS.property_age }),
        f('floor_number', 'Floor', 1, { options: OPTIONS.floor }),
        f('total_floors', 'Total floors', 1, { options: OPTIONS.total_floors }),
        f('furnishing', 'Furnishing', 1, { options: OPTIONS.furnishing }),
        ...LOCALITY,
        f('price', 'Rent share (₹)', 3, { number: true, required: true, min: 1000, max: 500000 }),
        f('deposit', 'Deposit (₹)', 3, { number: true }),
        f('maintenance', 'Maintenance', 3, { options: OPTIONS.maintenance }),
        f('tenant', 'Looking for', 3, { options: OPTIONS.flatmate_tenant, required: true }),
        f('available_from', 'Available from', 3, { date: true }),
        f('parking', 'Parking', 4, { options: OPTIONS.parking }),
        f('bathrooms', 'Bathrooms', 4, { number: true, max: 10 }),
        f('water_supply', 'Water supply', 4, { options: OPTIONS.water_supply }),
        f('current_situation', 'Current situation', 4, { options: OPTIONS.sell_current_situation }),
        ...VISIT,
      ];

    case 'commercial_sale':
    case 'commercial_rent': {
      const renting = flow === 'commercial_rent';
      return [
        f('property_type', 'Property type', 1, { options: OPTIONS.commercial_property_type, required: true }),
        f('building_type', 'Building type', 1, { options: OPTIONS.commercial_building_type }),
        f('built_up_area', 'Built-up area (sq.ft)', 1, { number: true, required: true, min: 80, max: 100000 }),
        f('carpet_area', 'Carpet area (sq.ft)', 1, { number: true, min: 80, max: 100000 }),
        f('super_built_up_area', 'Super built-up area (sq.ft)', 1, { number: true, min: 80, max: 100000 }),
        f('floor_number', 'Floor', 1, { options: OPTIONS.commercial_floor }),
        f('total_floors', 'Total floors', 1, { options: OPTIONS.commercial_total_floors }),
        f('property_age', 'Property age', 1, { options: OPTIONS.commercial_property_age }),
        f('ownership_type', 'Ownership', 1, { options: OPTIONS.commercial_ownership }),
        f('furnishing', 'Furnishing', 1, { options: OPTIONS.furnishing }),
        ...LOCALITY,
        f('price', renting ? 'Monthly rent (₹)' : 'Expected price (₹)', 3, {
          number: true, required: true,
          min: renting ? 1000 : 100000, max: renting ? 50000000 : 10000000000,
        }),
        f('deposit', 'Deposit (₹)', 3, { number: true }),
        f('price_negotiable', 'Negotiable', 3, { bool: true }),
        f('available_from', 'Available from', 3, { date: true }),
        f('washroom', 'Washroom', 4, { options: OPTIONS.washroom }),
        f('lift', 'Lifts', 4, { options: OPTIONS.lift }),
        f('parking', 'Parking', 4, { options: OPTIONS.commercial_parking }),
        f('power_backup', 'Power backup', 4, { options: OPTIONS.power_backup }),
        f('water_storage', 'Water storage', 4, { options: OPTIONS.water_storage }),
        f('security', 'Security', 4, { options: OPTIONS.available_not }),
        f('wifi', 'Wi-Fi', 4, { options: OPTIONS.available_not }),
        f('current_situation', 'Current situation', 4, { options: OPTIONS.commercial_current_situation }),
        f('running_business', 'Business running here', 5, { options: OPTIONS.running_business }),
        f('previous_occupancy', 'Previously used as', 5, { options: OPTIONS.previous_occupancy }),
        f('ideal_for', 'Ideal for', 5, { options: AMENITY_SETS.commercial_ideal_for, multi: true }),
        f('other_features', 'Other features', 5, { options: AMENITY_SETS.commercial_features, multi: true }),
        f('shown_by', 'Who will show the property', 4, { options: OPTIONS.commercial_shown_by }),
        f('secondary_phone', 'Alternate phone (optional)', 4),
        ...VISIT.slice(2),
        // The paid add-ons, which the app offers at the end of the commercial
        // SALE flow only. The rent flow does not ask them, so neither do we.
        ...(renting
          ? []
          : [
              f('wants_painting', 'I want the property painted', 5, { options: OPTIONS.yes_no }),
              f('wants_cleaning', 'I want the property cleaned', 5, { options: OPTIONS.yes_no }),
              f('assistance_requested', 'Owner asked Never Commission for help listing this', 5, {
                bool: true,
                help: 'Tick this if the owner asked for an agent to call them back.',
              }),
            ]),
      ];
    }

    case 'plot':
    default:
      return [
        f('built_up_area', 'Plot area (sq.ft)', 1, { number: true, required: true, min: 80, max: 100000 }),
        f('facing', 'Facing', 1, { options: OPTIONS.facing }),
        f('ownership_type', 'Ownership', 1, { options: OPTIONS.commercial_ownership }),
        ...LOCALITY,
        f('price', 'Expected price (₹)', 3, { number: true, required: true, min: 100000, max: 10000000000 }),
        f('price_negotiable', 'Price negotiable', 3, { bool: true }),
        f('has_sale_deed', 'Sale deed available', 5, { options: OPTIONS.yes_no }),
        f('property_tax_paid', 'Property tax paid', 5, { options: OPTIONS.yes_no }),
        ...VISIT,
      ];
  }
}

export const STEP_TITLES = {
  1: 'Property details',
  2: 'Locality',
  3: 'Pricing',
  4: 'Amenities',
  5: 'Extras and visits',
};

/* ── Validation, matching the app's rules ───────────────────────────── */

export function validate(flow, values) {
  const errors = {};
  for (const field of fieldsFor(flow)) {
    const v = values[field.key];
    const blank = v === undefined || v === null || v === '' ||
      (Array.isArray(v) && v.length === 0);
    if (field.required && blank && !field.bool) {
      errors[field.key] = `${field.label} is required`;
      continue;
    }
    if (blank) continue;
    if (field.number) {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) errors[field.key] = 'Enter a number';
      else if (field.max && n > field.max) errors[field.key] = `At most ${field.max}`;
    }
  }

  const built = Number(values.built_up_area);
  const carpet = Number(values.carpet_area);
  if (Number.isFinite(built) && Number.isFinite(carpet) && carpet > built) {
    errors.carpet_area = 'Carpet area cannot exceed built-up area';
  }

  const floorOf = (s) => (s === 'Ground' || s === 'Basement' ? 0 : parseInt(s, 10));
  const fl = floorOf(values.floor_number);
  const tf = floorOf(values.total_floors);
  if (Number.isFinite(fl) && Number.isFinite(tf) && fl > tf) {
    errors.floor_number = 'Floor cannot be above the total floors';
  }

  if (values.visit_start_time && values.visit_end_time &&
      values.visit_end_time <= values.visit_start_time) {
    errors.visit_end_time = 'End time must be after the start time';
  }

  // The app's validatePgStep() in lib/pg_posting.dart, rule for rule.
  if (flow === 'pg') {
    const rooms = Array.isArray(values.room_rates) ? values.room_rates : [];
    const chosen = rooms.filter((r) => r && r.type);
    if (!chosen.length) {
      errors.room_rates = 'Select at least one room type';
    } else {
      const bad = chosen.find((r) => !(Number(r.rent) > 0));
      if (bad) errors.room_rates = `Enter the rent for the ${bad.type} room`;
      else {
        const neg = chosen.find((r) => Number(r.deposit) < 0);
        if (neg) errors.room_rates = `Enter the deposit for the ${neg.type} room`;
      }
    }
    const desc = String(values.description || '').trim();
    if (desc && desc.length < 30) {
      errors.description = 'Write at least 30 characters, or leave it empty';
    }
  }

  return errors;
}

/* ── Row building ───────────────────────────────────────────────────── */

/**
 * The real columns on `properties`. Anything else the flow collects goes into
 * the `details` JSON blob — exactly where the Flutter app puts it, so the app,
 * the website and the admin panel all read and write the same places.
 */
export const PROPERTY_COLUMNS = new Set([
  'ad_type', 'address', 'amenities', 'apartment_type', 'area_sqft',
  'assistance_requested', 'available_all_day', 'available_from', 'balconies',
  'bathrooms', 'bedrooms', 'bhk_type', 'brokerage', 'built_up_area',
  'carpet_area', 'city', 'current_situation', 'deposit', 'description',
  'details', 'directions_tip', 'facing', 'floor_number', 'floor_type',
  'furnishing', 'has_gated_security', 'has_gym', 'has_occupancy_certificate',
  'has_sale_deed', 'ideal_for', 'images', 'listing_category', 'listing_type',
  'locality', 'other_features', 'ownership_type', 'power_backup',
  'previous_occupancy', 'price', 'price_negotiable', 'property_age',
  'property_tax_paid', 'property_type', 'purpose', 'running_business',
  'secondary_phone', 'security', 'shown_by', 'status', 'street_address',
  'super_built_up_area', 'tenant', 'title', 'total_floors',
  'visit_availability', 'visit_end_time', 'visit_start_time', 'wants_cleaning',
  'wants_painting', 'washroom', 'water_storage', 'water_supply', 'wifi',
]);

const NUMERIC = new Set([
  'price', 'deposit', 'bedrooms', 'bathrooms', 'balconies', 'area_sqft',
  'built_up_area', 'carpet_area', 'super_built_up_area', 'beds_available',
  'brokerage', 'maintenance_amount', 'expected_rent', 'plot_length', 'plot_breadth',
]);
const BOOLEAN = new Set([
  'price_negotiable', 'has_gated_security', 'has_gym', 'available_all_day',
  'assistance_requested', 'has_sale_deed', 'has_occupancy_certificate',
  'property_tax_paid',
]);
const ARRAY = new Set(['amenities', 'images', 'ideal_for', 'other_features']);

/** BHK string → bedroom count, so existing search filters keep working. */
export function bedroomsFromBhk(bhk) {
  if (!bhk) return null;
  if (bhk === '1 RK') return 1;
  const n = parseInt(bhk, 10);
  return Number.isFinite(n) ? n : null;
}

/* The database enforces a narrow vocabulary on a few columns. These three
 * mappers are the same ones the app applies before it writes. */

/** `properties_furnishing_check`: no hyphen in "Semi furnished". */
export const dbFurnishing = (v) => {
  const s = String(v || '').toLowerCase();
  if (s.startsWith('semi')) return 'Semi furnished';
  if (s.startsWith('full')) return 'Fully furnished';
  return 'Unfurnished';
};

/** `properties_tenant_check`: Anyone · Family · Bachelors · Women · Men. */
export const dbTenant = (v) => {
  const s = String(v || '').trim();
  if (s === 'Family') return 'Family';
  if (s === 'Male' || s === 'Men') return 'Men';
  if (s === 'Female' || s === 'Women') return 'Women';
  if (s.startsWith('Bachelor')) return 'Bachelors';
  return 'Anyone';
};

/** `properties_visit_availability_check`: lower case. */
export const dbVisitAvailability = (v) => {
  const s = String(v || '').trim().toLowerCase();
  return ['everyday', 'weekday', 'weekend'].includes(s) ? s : null;
};

/**
 * `properties_property_type_check`, and the per-category half of
 * `listing_v2_core_check`. Derived the same way the app derives it.
 */
export function dbPropertyType(flow, values) {
  const home = (t) => {
    const s = String(t || '');
    if (s.includes('Villa')) return 'Villa';
    if (s.includes('House')) return 'Independent house';
    return 'Apartment';
  };
  switch (flow) {
    case 'plot':
      return 'Plot';
    case 'pg':
      return 'PG';
    case 'flatmate':
      return values.flatmate_room_type === 'Shared room'
        ? 'Shared room'
        : home(values.apartment_type);
    case 'commercial_rent':
    case 'commercial_sale': {
      const allowed = [
        'Office', 'Shop', 'Co-working', 'Showroom', 'Warehouse',
        'Industrial shed', 'Industrial building', 'Other business',
      ];
      const picked = String(values.commercial_property_type || values.property_type || '');
      return allowed.includes(picked) ? picked : 'Other business';
    }
    default:
      return home(values.apartment_type);
  }
}

/** Coerce one value for storage. Returns undefined to drop it. */
function coerce(key, raw) {
  let v = raw;
  if (v === undefined || v === '' || v === null) return undefined;
  if (NUMERIC.has(key)) {
    const n = Number(String(v).replace(/[^\d.-]/g, ''));
    return Number.isFinite(n) ? n : undefined;
  }
  if (BOOLEAN.has(key)) return Boolean(v);
  if (ARRAY.has(key)) return Array.isArray(v) && v.length ? v : undefined;
  return v;
}

/**
 * Turn form values into a row for `properties`.
 *
 * Every value is written twice, as the app writes it: to its own column when
 * one exists, and into `details` so readers that only look at the blob (older
 * listings, the app's own detail sheets) keep working. Blanks are dropped so a
 * partly filled form never overwrites good data with empty strings.
 */
export function buildRow(flow, values, extra = {}) {
  const row = {};
  const details = { schema_version: String(SCHEMA_VERSION) };

  const keys = new Set(fieldsFor(flow).map((x) => x.key));
  ['title', 'description', 'city', 'amenities', 'images', 'pincode'].forEach((k) => keys.add(k));

  for (const key of keys) {
    const v = coerce(key, values[key]);
    if (v === undefined) continue;
    details[key] = v;
    if (PROPERTY_COLUMNS.has(key)) row[key] = v;
  }

  // The map pin lives in `details` as two numbers — `listing_pin_check`.
  const lat = Number(values.latitude);
  const lng = Number(values.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && values.latitude !== '' && values.longitude !== '') {
    details.latitude = lat;
    details.longitude = lng;
  }

  // Columns the database constrains to its own vocabulary.
  if (details.furnishing !== undefined || flow === 'pg') {
    row.furnishing = flow === 'pg' ? 'Fully furnished' : dbFurnishing(details.furnishing);
  }
  const tenantSource = values.tenant ?? values.pg_tenant ?? values.flatmate_tenant;
  row.tenant = dbTenant(tenantSource);
  const visit = dbVisitAvailability(values.visit_availability);
  if (visit) row.visit_availability = visit;
  else delete row.visit_availability;

  // Area, rooms and the derived columns search still filters on.
  const area = Number(details.built_up_area ?? details.super_built_up_area ?? details.area_sqft ?? 0);
  if (Number.isFinite(area) && area > 0) row.area_sqft = Math.round(area);
  if (flow === 'plot' || flow === 'commercial_rent' || flow === 'commercial_sale') {
    row.bedrooms = 0;
  } else {
    const beds = bedroomsFromBhk(values.bhk_type);
    if (beds !== null) row.bedrooms = beds;
  }
  if (flow === 'plot') {
    row.bathrooms = 0;
  } else if (flow === 'commercial_rent' || flow === 'commercial_sale') {
    row.bathrooms = values.washroom === 'None' ? 0 : 1;
  } else if (row.bathrooms === undefined) {
    row.bathrooms = 1;
  }
  if (saleBranch(extra.ad_type) || flow === 'plot') row.deposit = 0;

  row.property_type = dbPropertyType(flow, values);
  row.brokerage = 0;
  row.address = [values.street_address, values.landmark].filter(Boolean).join(' ').trim() || null;
  if (!row.address) delete row.address;

  // PG: the app writes words where the form holds switches, keeps the room
  // amenities inside each room rate, and derives the headline price from the
  // cheapest room. Matching it here is what makes a PG posted on the website
  // and one posted in the app the same record. See lib/posting.dart, the
  // `if (isPgFlow)` block of the save payload and syncPgPriceAndDeposit().
  if (flow === 'pg') {
    const beds = { Single: 1, Double: 2, Triple: 3, 'Four sharing': 4 };
    const rooms = (Array.isArray(values.room_rates) ? values.room_rates : [])
      .filter((r) => r && r.type)
      .map((r) => ({
        type: r.type,
        rent: Math.round(Number(r.rent) || 0),
        deposit: Math.round(Number(r.deposit) || 0),
        beds: beds[r.type] || 1,
        amenities: Array.isArray(r.amenities) ? r.amenities : [],
      }));
    details.room_rates = rooms;

    details.food_included = values.food_included ? 'Yes' : 'No';
    details.laundry = values.laundry ? 'Included' : 'Not included';
    details.warden = values.warden ? 'Available' : 'Not available';
    details.room_cleaning = values.room_cleaning ? 'Included' : 'Not included';
    details.services = {
      laundry: values.laundry ? 'Yes' : 'No',
      warden: values.warden ? 'Yes' : 'No',
      room_cleaning: values.room_cleaning ? 'Yes' : 'No',
    };
    details.pg_rules = Array.isArray(values.pg_rules) ? values.pg_rules : [];

    // The app stores the same few facts under more than one key, and its own
    // validatePgStep() reads the details copies — not the columns. Write all
    // of them, or a PG posted here fails validation when opened in the app.
    details.preferred_tenants = values.tenant || '';
    details.landmark = values.street_address || '';
    const vStart = values.visit_start_time || '';
    const vEnd = values.visit_end_time || '';
    details.start_time = vStart;
    details.end_time = vEnd;
    details.visit_start = vStart;
    details.visit_end = vEnd;
    // The website has no video uploader yet; the key stays so readers that
    // expect a list get one rather than undefined.
    details.videos = Array.isArray(values.videos) ? values.videos : [];
    details.pg_amenities = Array.isArray(values.amenities) ? values.amenities : [];
    if (values.availability) details.visit_days = values.availability;

    // syncPgPriceAndDeposit(): the cheapest room sets the headline figures.
    if (rooms.length) {
      const cheapest = [...rooms].sort((a, b) => a.rent - b.rent)[0];
      row.price = cheapest.rent;
      row.deposit = cheapest.deposit;
      row.bedrooms = rooms.length;
      row.bathrooms = 1;
      row.area_sqft = 150 * rooms.length;
    }
  }

  row.details = details;
  return { ...row, ...extra };
}

/** Everything a form needs for one flow, in one call. */
export function formModel(category, ad) {
  const flow = flowFor(category, ad);
  const fields = fieldsFor(flow);
  const steps = [...new Set(fields.map((x) => x.step))].sort();
  return {
    flow,
    fields,
    steps,
    amenities: amenitiesFor(flow),
    purpose: purposeFor(category, ad),
  };
}
