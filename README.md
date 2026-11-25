# DC website — zero-brokerage property in Chennai

The public DC website: a full web app for tenants, buyers and owners. It runs on the **same Supabase project as the DC app and the admin panel**, so accounts, listings, shortlists, chats, visits and notifications are shared everywhere. Someone who signs in on the website with their mobile number sees exactly what they see in the app.

## What's in it

**For people looking for a place**
- Home page with a search box (Rent / Buy / Commercial, Full house / PG / Flatmates, locality autocomplete, BHK shortcuts), category tiles, fresh listings, homes for rent and sale, PGs, commercial spaces, popular localities, how it works and home services
- Search for Rent, Buy, PG/hostel, Flatmates, Commercial rent/sale and Plots, with filters for locality, keywords, property type, BHK, budget, furnishing, preferred tenants, PG/flatmate gender, area, amenities, ready to move and photos-only, plus sorting, filter chips and "Show more". Mobile gets a filter sheet
- Property page: photo gallery with full-screen viewer, key facts, full overview, PG room options, amenities, description, location with a Google Maps link, visiting hours, owner card, **Get owner details** (owner's number, same daily limits and chat-only rules as the app), **Chat**, **Schedule a visit**, home-loan EMI estimate for sale listings, report listing, share, similar properties, and a sticky call-to-action bar on mobile
- Shortlist, chats (inbox + conversation with quick replies, refreshed every few seconds), visits (sent requests and requests for your own properties: confirm, decline, cancel), notifications, property alerts (saved searches, same format as the app)

**For owners**
- **Post property — FREE**: the same form as the app (Residential / Commercial / Plot, Rent / Sell / PG / Flatmates, location, details, pricing, PG room options, amenities, visiting hours, call or chat-only, photos uploaded to the same storage bucket), live card preview, draft saved on the device, declaration
- My listings with views, shortlists, chats, visits and calls per listing; edit, pause, reactivate, mark rented/sold

**Everything else**
- Login / sign up with mobile OTP (Supabase phone auth — the same login as the app), name step for new users
- Account (name, phone, account deletion request in the app's exact format), home services requests, help & support (FAQ + tickets with admin replies shown), EMI and area converter (grounds, cents, acres…), terms, privacy, about

Only Chennai listings are shown, and a user's own listings never appear in their search results (same as the app).

## Make it live (no coding needed)

`dist/` is already built and connected to your Supabase project.

1. Open **https://app.netlify.com/drop** and sign in (free).
2. Drag the `dist` folder onto the page.
3. You get a live link like `https://something.netlify.app`. In **Site configuration → Change site name** you can make it `dc-chennai.netlify.app`, or add your own domain under **Domain management**.

To update later, drag the new `dist` folder onto **Deploys** in the same Netlify site.

Other hosts work the same way, because the site is plain static files with hash links (`/#/search`), so no server rules are needed:
- **Vercel**: `npx vercel deploy dist --prod`
- **Cloudflare Pages**: Create project → Direct upload → upload `dist`
- **GitHub Pages**: push the contents of `dist` to a `gh-pages` branch

## Run or rebuild from source

Needs Node.js 18 or newer.

```bash
cd website
npm install
npm run dev      # http://localhost:5173
npm run build    # writes a fresh dist/
```

`.env` holds the Supabase URL and the **anon (publishable) key** — safe to ship in a browser, because every read and write is protected by the database's row-level security. Never put the service-role key in this project.

## Settings you may want to change

`src/lib/config.js`
- `PLAY_URL` — paste the DC Google Play link when the app is published; the "Get the app" banner then links to it
- `SUPPORT_EMAIL`, `SUPPORT_PHONES` — shown in the footer and Help page
- `POPULAR_LOCALITIES` — localities on the home page and footer

## Before going live — checklist

- **Phone OTP** must be working in Supabase (Authentication → Providers → Phone, with your SMS provider). It is the same setting the app uses.
- In **Supabase → Authentication → URL Configuration**, add your website address (for example `https://dc-chennai.netlify.app`) to *Site URL* / *Redirect URLs*. OTP login works without it, but it keeps auth emails and links correct.
- Photos: the website uploads to the existing `property-photos` bucket under the user's own folder — the bucket's policies already allow that.

## Source layout

```
src/
  main.jsx, App.jsx          routes (hash based)
  styles.css                 all styles (desktop + mobile)
  lib/supabase.js            small Supabase client (REST, RPC, phone OTP, storage, token refresh)
  lib/api.js                 every query the site makes — mirrors the app's queries
  lib/listing.js             listing form fields, validation and payload (same rules as the app)
  lib/session.jsx            signed-in user, profile, shortlist, unread counts, login prompt
  lib/format.js, router.js, config.js
  components/                header/footer, login modal, cards, gallery, listing form, icons, UI kit
  pages/                     Home, Search, Property, Post, MyListings, Shortlist, Chats, Visits,
                             Notifications, Account, Services, Help, Tools, Legal
```

## Google Places Autocomplete

The locality search uses **Google Places Autocomplete (Places API New)** through
the **`places` Supabase Edge Function**. The Google key lives in **Supabase
Secrets** and never reaches the browser or the app. Both the website and the
Flutter app call this one function. If it's ever unreachable, the field falls
back to the built-in Chennai list, so it always works.

**The key (one server key, in Supabase Secrets):**
1. Google Cloud Console → enable **Places API (New)**.
2. Create an API key. Because the function calls Google *server-side*, set
   **Application restriction = None** (an HTTP-referrer or Android restriction
   would block server calls). Set **API restriction = Places API (New)** so the
   key can't be misused for anything else.
3. Supabase → Edge Functions → **Secrets** → add `GOOGLE_PLACES_API_KEY` = your
   key. (The function also accepts `The_Rentit_Web_Places` as a fallback name.)

That's it — nothing to set in `.env` or the app. The `places` function is already
deployed. On selection the app/website receives the place name, formatted
address and lat/lng (the lat/lng pre-fills the listing's map pin when posting).

Session tokens are used to keep Places billing low. Only a server key is needed;
no separate web or Android key.
