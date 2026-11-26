// Site-wide settings. Change these and rebuild.
export const SITE_NAME = 'DC';
export const SUPPORT_EMAIL = 'theeasterncult@gmail.com';
export const SUPPORT_PHONES = ['+91 73052 40210', '+91 87540 20131'];
// Paste the Google Play link once the DC app is published; the app banner shows it.
export const PLAY_URL = '';

export const POPULAR_LOCALITIES = [
  'Velachery', 'OMR', 'Anna Nagar', 'Adyar', 'T Nagar', 'Porur', 'Tambaram', 'Sholinganallur',
  'Perungudi', 'Medavakkam', 'Chromepet', 'Pallikaranai', 'Thoraipakkam', 'Kodambakkam', 'Mylapore', 'Guindy',
];

/** Branch presets used by the header, home page and search. */
export const BRANCHES = [
  { key: 'rent', label: 'Rent', c: 'Residential', a: 'Rent', icon: 'home', tone: 'brand', blurb: 'Flats & houses' },
  { key: 'buy', label: 'Buy', c: 'Residential', a: 'Sale', icon: 'key', tone: 'blue', blurb: 'Homes for sale' },
  { key: 'pg', label: 'PG / Hostel', c: 'Residential', a: 'PG/Hostel', icon: 'users', tone: 'violet', blurb: 'Beds & rooms' },
  { key: 'flatmates', label: 'Flatmates', c: 'Residential', a: 'Flatmates', icon: 'user', tone: 'teal', blurb: 'Shared flats' },
  { key: 'commercial', label: 'Commercial', c: 'Commercial', a: 'Rent', icon: 'briefcase', tone: 'amber', blurb: 'Offices & shops' },
  { key: 'plots', label: 'Plots', c: 'Land/Plot', a: 'Resale', icon: 'layers', tone: 'green', blurb: 'Land for sale' },
];
export const branchOf = (c, a) => BRANCHES.find((b) => b.c === c && b.a === a) || (c === 'Commercial' ? BRANCHES[4] : BRANCHES[0]);
