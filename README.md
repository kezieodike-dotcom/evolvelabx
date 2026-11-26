# Evolvelabx

Implementation of the supplied website PRD, built on the existing React 19 / TypeScript / Vite checkout. Express provides a private SQLite enquiry database, staff content management and a retryable CRM delivery queue. Node 24+ is required (its built-in SQLite API currently emits an experimental warning).

## Run locally

```powershell
npm install
node scripts/setup-local.mjs
npm run dev
```

Open http://127.0.0.1:3002. The frontend uses a fixed port and reports an error if it is occupied, rather than silently moving the preview. Set `DEV_PORT` to override it. The API uses 3001 and Vite forwards `/api`, `/sitemap.xml` and `/robots.txt` to it. Development dependencies use a cache per frontend port (`node_modules/.vite-dev-3002` by default); render tests use a separate `node_modules/.vite-tests` cache so tests and other dev servers cannot invalidate React modules in an open browser. The API watcher is scoped to `server/` to avoid restart loops when Vite writes its dependency cache.

If the page is blank, run `node scripts/check-dev.mjs`. This checks the actual browser module graph, styles and API, including React dependency URLs; an HTML-only health check cannot detect a broken JavaScript dependency cache.

Local setup creates an ignored `.env` with random admin/editor tokens and will never replace an existing `.env`. Open that file locally to copy a token for `/admin`. A downloadable HTML capabilities overview is available in the footer; it is also printable from a browser.

## Implemented

- Responsive white-and-green homepage with mint, blue, lavender and peach capability cards. Cards reveal once on scroll and provide hover/focus feedback. The approach is an interactive five-step tab interface with keyboard navigation and animated transitions. Motion respects the visitor's reduced-motion preference.
- The audit-driven design system uses self-hosted variable Manrope, rem-based semantic typography, a shared spacing scale and semantic surface/text/action/focus tokens. Hero headings use 36px on standard phones and up to 64px on desktop; ordinary body text remains 16px. Compact phones use 16px gutters, standard phones 20px, tablets 32px, and desktops 48–80px. The font's OFL license is included under `public/licenses/`.
- `index.css` owns the reset, `brand.css` owns tokens and shared components, `mobile.css` owns responsive adaptations, and `home-interactions.css` owns motion. Layout changes start at 600px and 900px; 1440px expands gutters and header spacing. Mobile navigation traps focus, restores focus on close, supports Escape and makes background content inert.
- Phone image cards have one semantic title placed over gradient-backed media using layout, not duplicated text or rasterized lettering. Images preserve their natural proportions. Articles use explicit `##` / `###` section headings; the staff preview uses the same safe renderer as public content.
- Service and solution listings/details, work concepts, searchable and filterable insights, About/approach, contact, policy drafts and a 404 page. Deep links and browser history use real paths. The shorter homepage focuses on the core offer, industry solutions, approach and consultation; duplicate captions, article previews, extra banners and demonstration sections have been removed. Articles remain available through Insights.
- Accessible native consultation dialog and contact form. Required fields, consent, honeypot, request references, server validation, time zones, meeting requests, failure states and duplicate prevention. No simulated success or confirmed appointments.
- Private persistent leads with default team assignment, administrator status/owner updates and audit records. No lead data is returned through public content APIs.
- Staff workspace at `/admin`: drafts, plain-text editing, previews, publication, archiving and revision history. Administrators publish/archive and manage leads; editors create drafts. Staff access tokens remain in memory and are cleared on sign-out/reload.
- Opt-in aggregate analytics and campaign attribution. No form bodies in analytics. Preference controls are available in the footer.
- Production response security headers, server-rendered route metadata, canonical URLs, Organization structured data, sitemap, robots and HTTP 404 status. Set `APP_URL` for canonical URLs and sitemap generation.
- Contextual editorial images on service details, industry solution cards/details and About. Three new generated scenes cover software design, retail/e-commerce and collaboration; imagery is labelled illustrative. WebP sources use correct intrinsic dimensions, 640px responsive variants (about 30–47 KB), lazy loading and asynchronous decoding. Asset placement and generation prompts are documented in `docs/image-placement.md`.

Existing demo components remain in the source tree for reference but are not imported into the new application. Their invented proof, addresses and simulated portal are not part of the running site.

## Staff and integrations

Set independent `ADMIN_TOKEN` and `EDITOR_TOKEN` secrets in `.env`, then enter the corresponding token at `/admin`. Do not put these values in any `VITE_` variable. No default password is shipped. The local token interface is **not** a complete production identity system: deploy behind an MFA identity gateway and establish named staff identity and token rotation before launch.

Optional `CRM_WEBHOOK_URL` must be HTTPS. Every lead is first committed locally, then queued for delivery. The adapter receives the lead ID as `Idempotency-Key`, the submitted brief and assigned owner. Failed deliveries retry with exponential delay (up to one hour); the receiver must deduplicate on lead ID. `CRM_WEBHOOK_TOKEN` is optional bearer authentication. No provider is configured or contacted by default. Store provider secrets on the server only.

Consultations currently support **meeting requests**, including preferred date/time and IANA time zone. No availability is invented. Live calendar availability, provider acceptance, transactional confirmation email and delivery monitoring still need approved providers and credentials. A successful website submission means the request is in the database; it does not mean a calendar invitation or email was sent. Default owners (`advisory`, `training`, `partnerships`) must be assigned to named team members operationally.

## Verification

```powershell
npm run lint
npm run build
npm test
npm run test:ui
node scripts/smoke.mjs
npm start
```

Production serves the built frontend and API together on `API_PORT` (default 3001). Put it behind an HTTPS reverse proxy and persist `DATABASE_PATH` on durable disk. `npm run preview` only previews static assets and does not run the enquiry backend; use `npm start` for full production checks.

Build before running the HTTP/static metadata tests: these inspect the actual files in `dist/`, not a mocked document.

## Review and sharing images

The November review improves service visibility, archive-aware home/footer links, contextual breadcrumbs and related reading, selected filter states/result announcements, keyboard focus retention and field-level server validation. Findings and verification are recorded in `docs/superpowers/plans/2026-11-20-site-review.md`.

The approved public origin is `https://evolvelabx.vercel.app`; set `APP_URL` to override it when a custom domain is ready. Every public route gets a descriptive title/description, canonical URL, Open Graph and Twitter metadata, a JPEG preview with dimensions/alt text, and basic Organization/WebSite/breadcrumb structured data. Metadata is present in raw Node responses and updates after internal navigation. Staff pages, missing pages and the explicitly draft privacy/terms pages are marked noindex; review the policy text and `draftPolicyPaths` before approving those policies for indexing.

`public/social/` contains 23 real public hero screenshots, each 1200×630. Regenerate them after hero changes with the dev server running:

```powershell
npm run capture:social
npm run build
```

`capture:social` uses an isolated headless browser, waits for fonts, disables optional analytics and captures no staff pages or submitted enquiry data. `manifest.json` maps each image to its source route. New CMS routes use their collection's image until a dedicated capture is added.

The build also exports HTML heads for all 28 bundled routes, plus a 404 document, sitemap and robots file. `vercel.json` enables clean URLs so Vercel can serve each route's metadata without JavaScript. This static export covers bundled content; it does not provision the Express/SQLite API. Enquiries, staff access and live CMS updates still require the persistent Node backend described above. No deployment is performed by these scripts.

Metadata fields follow the [Open Graph protocol](https://ogp.me/). Static route configuration follows [Vercel's clean URL documentation](https://vercel.com/docs/project-configuration/vercel-json#cleanurls).

Node tests cover consent/validation, meeting status, idempotency, private staff data, roles, publication/archive privacy, revisions, origin checks, storage failures, rate limiting, invalid dates, analytics data minimization, database reopen/restore and rendering public routes.

The Playwright suite tests real browser layouts at 320, 360, 390, 430, 768, 1024 and 1440px across the major public pages and staff login. It checks horizontal overflow, clipped/skipped headings, the 36/64px hero and 28/40px H2 contracts, loaded Manrope, keyboard navigation and focus restoration, consultation validation, reduced motion, text/action/input-border contrast, and image-title/action overlap. It tests 200% root text sizing and 320px CSS-width reflow (the layout equivalent of a 1280px viewport at 400% zoom). Representative screenshots of home, services, service detail, solutions, work, insights, About and contact are saved in ignored `test-results/design-system/`.

On Windows the suite uses the installed Microsoft Edge in an isolated headless test session; on Linux run `npx playwright install --with-deps chromium` first. Existing dev servers are reused locally; CI starts its own server and uploads browser results. Automated checks and screenshot review do not constitute a complete screen-reader audit, physical-device/network testing or Core Web Vitals certification.

## Backups and restoration

```powershell
node scripts/backup.mjs
node scripts/backup.mjs C:/backups/evolvelabx-snapshot.sqlite
```

Creates a consistent SQLite snapshot with `VACUUM INTO` and verifies `PRAGMA integrity_check`. Refuses to overwrite an existing file. Keep snapshots private, encrypted and off-device in production. The test suite verifies reopening a copied snapshot. To restore: stop the API, preserve the current database and WAL/SHM files, set `DATABASE_PATH` to the verified snapshot, and restart. Schedule backups and a real staging recovery drill before public launch; no external backup schedule is created automatically.

## Production launch dependencies

Confirm brand/legal entity, domain, official email/social channels, available offerings, named lead owners and a staffed response window. Replace policy drafts after legal review and specify retention/deletion procedures and approved processors. No client case studies, logos, endorsements or measured results are claimed. Concepts stay labelled until genuine projects are approved.

Choose and configure CRM, calendar and email delivery; set an HTTPS `APP_URL`; add MFA and individual staff identity; confirm durable hosting, encrypted backup storage, monitoring and rollback. Current rate limiting is process-local and keyed to the direct socket, so proxy trust and distributed rate limiting need configuration for scaled hosting. SQLite suits a single server; migration to PostgreSQL and a hosted CMS remains available if operational scale requires it.

Public publishing and provider provisioning have not been performed. The future client portal, invoicing, support tickets and multilingual platform remain outside the MVP, as specified in the PRD.
