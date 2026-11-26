# Never Commission Admin Panel (React)

A web admin panel for the Never Commission app (Chennai, zero brokerage). It uses the same Supabase project as the app.

## What it has

| Section | What you can do |
|---|---|
| **Dashboard** | Live listings, members, Never Commission-posted listings, open reports and tickets, visits, chats, call leads, a 30-day chart, listings by type and top localities |
| **Post for owner** ⭐ | Enter an owner's **mobile number + name** to post any property for them, with **no OTP** from the owner. Enter the number again any time to edit, pause, mark rented or sold, or delete their posts |
| **All listings** | Search by title, locality, owner name, phone or ID. Filter by type, status, locality, Never Commission-posted or reported. Bulk pause, make live, mark rented or sold, or delete |
| **Listing detail** | Photos, every detail field, owner, performance (views, shortlists, chats, calls, visits), reports and an app-style preview |
| **Users** | Everyone with a Never Commission account. Filters for owners, seekers, Never Commission-onboarded, new, never logged in, blocked and team. Each profile has stats, listings, tickets and service requests. You can block (24h, 7d, 30d or until unblocked), unblock, send a notification, post for the user, or delete the account (super admin only) |
| **Reports** | Listing reports, with actions to pause the listing and resolve, delete the listing, mark actioned or dismiss. The reporter gets an update |
| **Support tickets** | Reply in the panel; the member gets an in-app notification. Chat safety reports let you **view only the reported chat** (this is logged). Deletion requests link straight to the member |
| **Service requests** | Packers & movers, agreements, cleaning, painting and inspection requests, with status and note. The member is notified |
| **Leads** | Visit requests, call reveals and chats. Chats show metadata only; message text stays private |
| **Broadcast** | Send a notification to everyone, owners, seekers, Never Commission-onboarded owners or one number |
| **Admin team** | Add team members by mobile number with a role (super admin, admin or field agent) |
| **Activity log** | Every change made from the panel: who did it, when and to what |

### How "Post for owner" works

1. Type the owner's number and name. If the number already has a Never Commission account, you see it with their listings. If it is new, Never Commission creates the account immediately with the phone marked as verified, so **no OTP is sent**.
2. Fill the **same form as the app**: Rent, Sell, PG/Hostel and Flatmates; Commercial rent or sale; Plot/Land. It has every app field, room options for PGs, photos (resized to 1600px like the app), the map pin and a live preview of the app card.
3. The owner gets an in-app notification: "Never Commission team posted … for you".
4. When the owner installs Never Commission and **logs in normally with OTP using that number**, they land in the same account. The posts are in **My Listings** and nowhere in their own search feed. They can edit, pause or mark them rented like any listing they posted themselves.

Photos are uploaded into the owner's own storage folder, so the owner can manage them from the app later.

### Roles

| Role | Access |
|---|---|
| **Field agent** | Dashboard and "Post for owner" only. Can manage listings only for owners onboarded through Never Commission |
| **Admin** | Everything except team roles and permanent account deletion |
| **Super admin** | Everything |

## One-time setup

### 1. Install the backend (Supabase)

From the project root (`RentIt/`):

```bash
# Database: tables, admin functions, storage policy (safe to rerun)
#   Supabase Dashboard → SQL Editor → paste supabase/upgrade_admin_panel.sql → Run
# or with psql using your database connection string:
psql "$SUPABASE_DB_URL" -f supabase/upgrade_admin_panel.sql

# Edge Function used to create owner accounts without OTP, block or unblock, and delete accounts
supabase functions deploy admin-api --no-verify-jwt
```

The function needs no extra secrets. It uses the defaults Supabase gives every function (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). The service-role key **never** goes into the panel.

### 2. Make yourself the first super admin

Log in to the **Never Commission app** once with your mobile number. Then run this in the SQL editor, using 91 followed by your 10 digits:

```sql
insert into public.admin_users(user_id, role)
select id, 'super_admin' from auth.users where phone in ('919XXXXXXXXX', '+919XXXXXXXXX')
on conflict (user_id) do update set role = 'super_admin';
```

After that, add everyone else from **Admin team** in the panel.

### 3. Run the panel

Requires Node.js 18 or later.

```bash
cd admin-panel
npm install
npm run dev          # http://localhost:5174
```

`.env` already points to the Never Commission project. It contains only the public URL and the publishable key, which are safe in a browser. Data is protected by the admin role checks in the database.

### 4. Put it online

```bash
npm run build        # creates dist/
```

Upload `dist/` to any static host: Netlify (drag and drop), Vercel, Cloudflare Pages, Firebase Hosting or your own server. The panel uses `#/` routes, so it needs no server rewrites and works from any sub-folder. Use HTTPS. The page is marked `noindex`.

## Good practice

- Post only with the owner's consent. The form asks you to confirm it, and the consent and note are stored.
- Use **Pause** rather than **Delete** when unsure. Deleting removes chats, visits and photos permanently.
- Never ask anyone for an OTP. Owners you onboard simply log in with their own number.
- Review **Reports** and **Support** daily. Badges in the sidebar show what is waiting.

## Troubleshooting

| Message | Fix |
|---|---|
| "The admin backend is not installed yet" | Run `supabase/upgrade_admin_panel.sql` |
| "The admin-api Edge Function is not deployed yet" | `supabase functions deploy admin-api --no-verify-jwt` |
| "No admin access" after login | Add the number in Admin team, or run the super-admin SQL above |
| Photo upload blocked | The storage policy is part of the SQL file; run it again |
| OTP not received | The panel uses the same phone login (Fast2SMS hook) as the app; check that the hook is configured |

## Project structure

```
admin-panel/
  src/
    lib/        supabase client, API (RPC + Edge Function), listing rules ported from the app, formatting, router
    components/ UI kit, icons, app-style PropertyCard, ListingForm, charts
    pages/      Dashboard, Owners (Post for owner), Listings, Users, Reports, Support, Services, Leads, Broadcast, Team, Activity, Login
supabase/
  upgrade_admin_panel.sql        admin backend (roles, RPCs, audit log, moderation columns, storage policy)
  admin_panel_dryrun_test.sql    checks used to verify it against the live schema (run after the SQL, inside a transaction that is rolled back)
  functions/admin-api/index.ts   create owner without OTP, block/unblock, delete account
```
