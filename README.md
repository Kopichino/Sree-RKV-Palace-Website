# SREE RKV PALACE, Kanchipuram

Advertising site for SREE RKV PALACE in Kanchipuram. Visitors enquire by phone and WhatsApp. Online room bookings go to Agoda. The hall schedule and stay records are private.

## Public website

[Live website](https://sreerkvpalace.netlify.app) · [Admin sign-in](https://sreerkvpalace.netlify.app/admin) · [Netlify deployment guide](docs/deployment.md#netlify-production-setup)

Netlify builds the full Next.js app from the GitHub `main` branch. Successful builds update the website. To change the gallery, sign in, select **Media**, upload or reorder approved photos, check **Preview**, then select **Publish**. Reload the public page to see the changes. Keep private records out of the public photo library.

## Separate static copy

[Original static website](https://sreerkvpalace.grownrobin128.chatgpt.site)

Run `npm ci` and `npm run build:public` to generate a static copy of the guest website. The command prints the output directory under `.tmp/`. Publish its contents as the web root. Only the guest page, optimized media and supporting files are included. No Supabase connection is required.

The static copy uses the venue details from `lib/demo.json`. It requires a manual rebuild and publication. Point the business domain at the full Netlify application for dashboard updates and automatic GitHub deployments.

## Run locally

This workstation has a live Supabase connection in the ignored `.env.local`. Run `npm run dev -- --hostname 127.0.0.1 --port 3100` and visit [RKV admin](http://127.0.0.1:3100/admin). Bookings and blocks entered here are real. If changing the port, set SITE_URL to the same origin when starting the server. For first access, select **Set or reset password**, enter your registered address and open the email link in the same browser on this computer.

### Fresh checkout

Use Node 24 and npm. From this directory run

```sh
npm ci
npm run dev
```

Visit [the website](http://localhost:3000) and [the admin sign-in](http://localhost:3000/admin). Without Supabase variables, the site runs a read-only demo, admin access is disabled and the call, WhatsApp and Agoda links still point to the real business. There is no public signup, test password, payment flow or visitor account.

[Live setup and admin guide](docs/deployment.md) · [Implementation checklist](PROGRESS.md) · [Venue photography](docs/assets.md)

## Application layout

| Location | Responsibility |
| --- | --- |
| app/page.tsx, app/globals.css | Server-rendered metadata, local typography, palette, responsive layout |
| components | Navigation, hero, gallery, event cards, inauguration film and enquiry links |
| app/admin | Sign-in, dashboard, reservations and staged content editing |
| app/api/admin | Cookie-based sessions, admin checks, edits and upload authorization |
| app/api/availability, app/api/stays | Retired public routes returning HTTP 410 |
| lib | Data types, validated inputs, date calculations and Supabase clients |
| supabase | CLI configuration, migration and one-time seed |
| tests | Unit, PostgreSQL and Playwright coverage |

Motion handles the page entrances, gallery and venue image. GSAP loads for the desktop hero scroll sequence only. The poster remains usable without autoplay. The gallery and 20-second slideshows use the supplied venue photographs.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The browser suite uses an installed Chrome on Windows when available. Otherwise install Chromium as above or set PLAYWRIGHT_CHANNEL. Build before running end-to-end tests. Keep ports 3194–3196 free. The production tests run against the local demo and an isolated HTTP test double, including test-only credentials that have no effect in the application. Playwright traces may capture test inputs. Keep them out of version control.

The database suite runs real PostgreSQL through PGlite with minimal Supabase schemas and roles. It tests the migration and seed, row policies, hidden content, publish conflicts, atomic slot conflicts, rollback and release. It does not verify a hosted project's Auth service, network, Storage objects or production configuration. Use the staging checks in the deployment guide as well.

No Git repository was present at setup. The lockfile belongs in source control. Keep local environment files, uploaded originals, build artifacts and credentials private.

## Hotel and bilingual guest experience

[Rooms](http://127.0.0.1:3000/#rooms) displays a Suite with a king bed and single bed for three adults at ₹3,000 + tax per night, and a Studio with a king bed for two adults at ₹2,000 + tax. Hall contacts are stored in venue settings. Room contacts and the Agoda property link are in components/Planning.tsx. No visitor form creates a booking.

**Admin → Stays** is a private ledger. Agoda bookings do not sync automatically. Record confirmed stays here. A hall function blocks all rooms on its date, including any morning or evening function. Existing room conflicts must be resolved before confirming the function. A stay excludes its departure night.

**Admin → Tamil** stores translations keyed by English copy. Review translations after changing English content. The office interface remains English. The public language switch remembers the choice via cookie. Ask RKV stores only question identifiers for this tab.

See [feature ideas](FEATURE_IDEAS.md), [room preview](docs/stays-preview.jpg) and [Tamil mobile preview](docs/tamil-preview.jpg).
