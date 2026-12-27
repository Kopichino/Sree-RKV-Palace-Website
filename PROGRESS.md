# RKV implementation log • 19 December 2026

- [x] Inspected the four starting dependencies. No app, Git checkout or env file was present.
- [x] Next.js App Router, TypeScript, Tailwind, self-hosted fonts, ivory and gold design system.
- [x] Hero, responsive navigation, amenities, filtered gallery, event enquiry, calendar, contact, demo assets.
- [x] Supabase Auth integration, role policies, constrained public media bucket and database migration.
- [x] Admin preview and publication, date management and public availability.
- [x] Local PostgreSQL and unit tests, lint, type checking and Next production build.
- [x] Final verification passed. ESLint, TypeScript, 5 unit/database tests, Next production build and 9 Playwright tests in Chrome. Layout checks cover 360–1920 px.
- [x] Documented setup, media, safety checks and deployment in docs/deployment.md. Saved desktop and mobile captures under docs/.
- [x] Created and linked the RKV Supabase project in Mumbai. Migrated and seeded the database, disabled signups, set a 12-character minimum password and provisioned one confirmed admin. The ignored .env.local connects this checkout to the hosted database.
- [x] The live site and calendar returned HTTP 200. The signed-out admin API returned 401. The hosted security advisor reported no warnings. Read-only checks found one confirmed admin, zero reservations and zero blocks. Anonymous access is restricted to public content and availability.
- [ ] Owner must request the first password link privately. No recovery message was sent during development. Hosted email delivery and the owner's first login have not been tested.
- [ ] Replace the placeholder content, confirm Maps and WhatsApp, then configure the final HTTPS site origin and Auth redirects before deployment.

## Next session

Start with README.md and docs/deployment.md. Restart this checkout with `npm run dev -- --hostname 127.0.0.1 --port 3100` to match the configured origin. Visit http://127.0.0.1:3100/admin in the browser where the setup email will be opened. Do not reapply the migration or create another user for the initial setup.

The site runs locally against live data. The sample calendar only appears without Supabase settings. Automated writes were tested in PGlite and with a loopback HTTP fixture. Automatic approval review blocked a hosted rollback test due to potential residual maintenance data. Keep tests away from live customer records.


## Bilingual hotel and concierge update

- [x] Public Tamil and English switch, fonts, editable translations and per-tab guided FAQ with follow-up actions.
- [x] Hero scene transitions, swipeable room gallery, night and room estimate, share action and handoff from the hall date.
- [x] Applied 20261223142143_hotel_stays.sql to the linked RKV Supabase project. Confirmed anonymous access to occupancy and restrictions on reading guest stays and confirming reservations. Do not reapply.
- [x] Hotel requests and office controls. Only confirmed stays and maintenance consume any of the 14 paid rooms. All seven function rooms are permanently separate.
- [x] Passed lint, typecheck, production build, 5 automated logic/database tests and 11 Playwright scenarios. Reviewed English and Tamil at 360, 390, 1024 and 1440 pixels. No hosted test bookings were created.
- [ ] Confirm occupancy per room, policies, check-in times and taxes. Replace all illustrative assets including the second room slide. Verify contact details, venue copy, Tamil translations, initial login and real-world booking ledger before public launch.
- [ ] Review Supabase Auth leaked-password protection, currently disabled. Review request abuse protection before launch. Anonymous inserts are restricted by database policies, but direct API clients can bypass the in-process website throttle.
- [ ] Prioritize the family planner and arrival card in [FEATURE_IDEAS.md](FEATURE_IDEAS.md).
