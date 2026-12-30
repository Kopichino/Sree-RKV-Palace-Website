# Deployment and venue administration

## Netlify production setup

1. Import `Kopichino/Sree-RKV-Palace-Website` from GitHub and select `main` as the production branch. Grant access to this repository only. Use the full Next.js build defined by `netlify.toml`. The separate static export omits all dashboard routes.
2. In Netlify, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for production builds and functions. Keep them out of Git. Use the existing venue project. Never use a service role key. The site uses Netlify's primary HTTPS address unless `SITE_URL` overrides it.
3. In Supabase Auth add the exact public HTTPS address followed by `/admin` to the redirect list. Keep the local redirect for local use. Check password recovery and use only accounts assigned the admin role.
4. Verify the guest page, an authorized sign-in, and the Media preview. Confirm that a signed-out request to `/api/admin` receives HTTP 401. Keep the existing website live until verification succeeds.
5. Connect the purchased domain to Netlify, enable HTTPS, make it primary, update the Supabase Auth site URL and redirect list, and redeploy. Check the canonical URL, sitemap and the Venue indexing setting. Use the DNS records supplied by the chosen host.

On the connected deployment, pushes to `main` trigger new builds. Gallery uploads use Supabase Storage. Use **Media → Preview → Publish** to update content for new page loads without a Git commit. If the public database read fails, the guest page falls back to the original bundled venue photos and details. Keep this fallback current when taking photos out of circulation. The dashboard requires a working Supabase connection.

The RKV project is already provisioned for the current workstation. Skip account creation and migration for that project. The instructions below also support a fresh staging project.

For first access open [the local admin page](http://127.0.0.1:3100/admin) in your usual browser. Select **Set or reset password**, enter the registered admin email and select **Send setup link**. Open the newest email link in the same browser profile while Next.js is running. Choose a unique password of at least 12 characters. The PKCE verifier is bound to the browser that requested the link. See [Supabase password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).

The hosted Auth site URL is https://sreerkvpalace.netlify.app. Password recovery allows the exact hosted /admin path and the existing local addresses. When changing domains, add the new HTTPS /admin URL to Supabase Auth redirect URLs and update the site origin in both Supabase and Netlify. The built-in mail service only supports authorized team addresses and has delivery limits. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) if you need password recovery for other addresses.

## 1. Prepare Supabase

Choose an empty Supabase project for this venue. For a project already containing data, inspect existing tables, roles, bucket names and storage policies before running the migration. Do not apply this schema to an unrelated project.

1. Disable new user signup and anonymous sign-in in Supabase Auth. Keep email and password login enabled. The local CLI config already disables registration.
2. In the Supabase SQL Editor, run [the migration](../supabase/migrations/20261219060601_venue.sql) once as the project owner. It creates the tables, private trigger, RLS policies, grants, two RPCs, and public `venue` media bucket. Next run [the hotel migration](../supabase/migrations/20261223142143_hotel_stays.sql) and [the 20-room migration](../supabase/migrations/20261223151500_function_rooms.sql) in order. The latter stops if existing functions overlap confirmed stays or room blocks. Resolve conflicts before retrying. Finally run [the room type and contact migration](../supabase/migrations/20261223160000_room_types.sql) to disable anonymous booking and inventory access. For a fresh local Supabase environment, the CLI uses all four migrations and the seed under `supabase/`.
3. Run [seed.sql](../supabase/seed.sql) as owner. It initializes a missing settings row and its albums, events and demo media. Existing settings are preserved. It does not create reservations or users.
4. Create a confirmed email user in Auth → Users with a long unique password. Copy the newly created user's UUID from the dashboard. Grant access in the SQL Editor, replacing the placeholder.

```sql
insert into public.admin_roles(user_id)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid)
on conflict do nothing;
```

Verify the intended user ID before granting access. To revoke it, remove that UUID from admin_roles and revoke the user's Auth sessions. No user can self-assign a role through the application. Review the Supabase Security Advisor and check there are no existing permissive Storage policies on this bucket.

## 2. Configure the website

Copy `.env.example` to `.env.local`. Populate these values through the project environment settings, never inside source files.

| Variable | Value |
| --- | --- |
| SUPABASE_URL | Project API URL including https, without a trailing slash |
| SUPABASE_PUBLISHABLE_KEY | The project's publishable key beginning with sb_publishable_ |
| SITE_URL | Exact canonical web origin, such as http://localhost:3000 during development or your HTTPS production domain |

Leave both Supabase variables empty for demo mode. A partial configuration is rejected. No service-role key, database password or WhatsApp API key is required. The publishable key is used with admin-authorized signed uploads. Cookies are HTTP-only, SameSite=Lax, and Secure when SITE_URL uses HTTPS. Use the configured origin for sign-in and editing. Restart Next.js after changing environment values. Rebuild after changing the Storage hostname or site URL.

The server checks the Auth user and role for private reads and mutations. RLS applies separately. Public pages use a guest client, including when the visitor has an admin cookie. Only admins can view the room inventory or hall schedule. The public room page directs guests to the venue or Agoda. A database trigger inserts both halves of a full day under the same primary key used by blocked dates and bookings. Conflicting writes roll back. Dates use PostgreSQL date and YYYY-MM-DD strings. The venue time zone defaults to Asia/Kolkata.

## 3. Manage the venue

- Log in at /admin. Overview summarizes the coming 30 days. Reservations includes future entries and an optional history view.
- Under Venue, replace the placeholder name, location, capacities, amenities, pricing, address, map search or coordinates and contact details. Use international phone numbers with country code, with no punctuation other than an optional leading plus. For maps enter a place query or coordinates, not iframe HTML.
- Select a poster, hero film, venue photo, palette and type style. Remove the sample label only once the information is accurate. This also enables search indexing and structured data.
- Under Media, add albums and assign each file. Use JPEG, PNG or WebP up to 8 MiB, or MP4/WebM up to 40 MiB. For phones prefer a short muted H.264 MP4 and a compressed poster with a central focal point. Use descriptive captions. The demo has a separate compressed mobile cut. Uploaded films use the same source across devices.
- Files upload directly to the public bucket via a signed upload. Only use media cleared for public display. Uploads become reachable by URL immediately. The gallery updates on publish. Replacing a file retains its assignments. Reassign photos used by events or venue settings before removal. Only empty albums can be removed. Superseded objects are removed after successful publication. Abandoned drafts may leave unused files in Storage. Check media_assets before manually removing any orphan.
- Events supports adding, hiding, reordering and removing cards. Announcements use inclusive local start and expiry dates. Blank dates are open ended. Only published announcements within their schedule appear.
- Preview renders the same public components with the draft. Publish commits content atomically. Unpublished edits are held in the current tab. If another admin has published first, reload and reapply your edits.
- Bookings and blocks save immediately. Confirm only once a customer agrees. Cancellation keeps the private record and releases the calendar time. Use Blocked or Maintenance to close time slots. Each confirmed hall booking reserves all guest rooms for the night of the function, including morning and evening bookings. Cancelling the last function releases the rooms. A hall maintenance block alone leaves rooms available. Room reservations exclude the check-out night.
- Visitors can review a prefilled message before opening WhatsApp. The venue confirms bookings manually. No enquiry reserves a slot automatically.

## 4. Deploy to Vercel

Use the project root with the Next.js framework preset, Node 24, npm ci and npm run build. Supply all three environment variables to the target environment before building. Use a separate Supabase staging project for previews and set SITE_URL to the exact preview origin. Configure the production URL in Supabase Auth, enforce HTTPS and redirect domain aliases to the canonical host. Keep the existing Auth rate limits enabled. The route also throttles login attempts in memory per instance. Add a shared edge limit for /api/admin if scaling across instances.

## 5. Check staging before launch

1. Test a signed-out visitor and a signed-in non-admin. Neither should see reservations, private notes or upload privileges. Verify signup is disabled in the hosted Auth settings.
2. Log in as the provisioned admin. Upload a small image and a short video, change the hero, preview, publish and confirm both on a phone. Test replacement and removal. Confirm image optimization works on the actual storage host.
3. In two admin tabs try the same time, a conflicting full day and a maintenance block. Confirm only one conflicting write succeeds, then cancel or unblock. In the staff ledger, verify a function reserves all rooms and the final cancellation releases them. Check that no hall slots or reasons appear in the public API.
4. Check the WhatsApp recipient and text, maps pin, directions, phone and email. Confirm the selected number belongs to the venue before sending any message.
5. Verify the public URL, sitemap, robots rules, social image and live announcement dates. Confirm that the demo label is removed only after replacing fictional data. Run backup and restore checks appropriate for the project.

Implementation references include [Supabase server clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

