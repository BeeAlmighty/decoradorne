# Decor Adorne: owner dashboard (/admin)

The owner can manage the site at **`/admin`** without a developer:

| Section | What it does |
|---|---|
| **Products** | Add, edit, hide or delete rental pieces: name, category, price, size, description, photos (uploaded from a phone or computer), and the order they appear in. Categories (the filter buttons on /rentals) can be added, renamed and removed here too. |
| **Discounts** | Two kinds. A **sale price** on a single item, with an optional end date, is set inside that item. A **promotion** is a % off everything or one category between two dates, and can be announced in the strip at the top of every page. Customers always get the lowest price; discounts never stack. |
| **Company info** | WhatsApp number (every WhatsApp button uses it), phone, email, Instagram, location, studio address, tagline, year founded, the headline numbers on the home and About pages, the minimum rental order, and an optional announcement strip. |

Saves show on the website within seconds. Dated promotions start and end on their own, within an hour of the set time.

Until the database is connected, the site runs in **demo mode**. The public site shows the built-in catalogue from `src/lib/rentals.ts`, and `/admin` is viewable but read-only.

## Going live

### 1. Supabase (free tier is fine)
1. Create a project at https://supabase.com, in a region near West Africa (e.g. `eu-west`).
2. Open **SQL Editor** and run these two files in order, pasting each one in full:
   - `supabase/migrations/0001_admin.sql`: tables, security and the photo bucket
   - `supabase/migrations/0002_seed.sql`: loads the current 42 pieces and 6 categories
3. Open **Project Settings → API** and copy the URL and the `service_role` key.

### 2. Environment variables
Set these locally in `.env.local` and on Vercel under Project → Settings → Environment Variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...            # secret: server only, never share
ADMIN_PASSWORD=choose-a-long-password       # the owner's login for /admin
ADMIN_SESSION_SECRET=any-long-random-string # optional; signs login sessions
```

Changing `ADMIN_PASSWORD` or `ADMIN_SESSION_SECRET` logs everyone out.

### 3. Redeploy
Redeploy on Vercel, then log in at `https://decoradorne.com/admin`.

## Notes for developers
- **Data flow.** `src/lib/catalogue.ts` reads everything once and caches it under the `site` tag, with a 1-hour revalidate. Admin writes call `revalidatePath('/', 'layout')`. If a read fails, for example because the migration hasn't run, the site falls back to the static seed instead of going blank.
- **Security.** All tables have RLS on and no policies, so the anon key can read nothing. All access goes through server code with the service role. The `/api/admin/*` routes check an HMAC-signed session cookie (`src/lib/admin-auth.ts`), and the middleware only bounces requests that have no cookie.
- **Pricing rules** live in `src/lib/deals.ts`.
- **Photos** uploaded from the admin go to the public `rental-images` bucket. `next.config.ts` allows that host for `next/image`.
- **Seed SQL.** `src/lib/rentals.ts` is still the seed and demo data. If you change it, regenerate the seed with `node scripts/generate-seed-sql.mjs`.
