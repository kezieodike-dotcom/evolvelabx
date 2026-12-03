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

Local setup creates an ignored `.env` with random admin/editor tokens and will never replace an existing `.env`. Open that file locally to copy a token for `/admin`. To run an independent admin preview on port 3003 while the regular dev server and API are running, use `npm exec -- vite --port 3003 --strictPort` and open `http://127.0.0.1:3003/admin`. A downloadable HTML capabilities overview is available in the public site's footer and is also printable from a browser.

## Implemented

- Responsive white-and-green homepage with mint, blue, lavender and peach capability cards. Cards reveal once on scroll and provide hover/focus feedback. The approach is an interactive five-step tab interface with keyboard navigation and animated transitions. Motion respects the visitor's reduced-motion preference.
- The audit-driven design system uses self-hosted variable Manrope, rem-based semantic typography, a shared spacing scale and semantic surface/text/action/focus tokens. Hero headings use 36px on standard phones and up to 64px on desktop; ordinary body text remains 16px. Compact phones use 16px gutters, standard phones 20px, tablets 32px, and desktops 48–80px. The font's OFL license is included under `public/licenses/`.
- `index.css` owns the reset, `brand.css` owns tokens and shared components, `mobile.css` owns responsive adaptations, and `home-interactions.css` owns motion. Layout changes start at 600px and 900px; 1440px expands gutters and header spacing. Mobile navigation traps focus, restores focus on close, supports Escape and makes background content inert.
- Phone image cards have one semantic title placed over gradient-backed media using layout, not duplicated text or rasterized lettering. Images preserve their natural proportions. Articles use explicit `##` / `###` section headings; the staff preview uses the same safe renderer as public content.
- Programs & Projects presents an illustrative recurring lineup. Training explains organization workshops and team learning tracks. Software Solutions covers four industries with a video preview and example workflows. The homepage links to service and industry details. About includes the enquiry form and receives redirects from the former Contact URL.
- Accessible native consultation dialog and contact form. Required fields, consent, honeypot, request references, server validation, time zones, meeting requests, failure states and duplicate prevention. No simulated success or confirmed appointments.
- Private persistent leads with default team assignment, administrator status/owner updates and audit records. No lead data is returned through public content APIs.
- Staff workspace at `/admin` with a public page directory and editing controls for services, industry solutions, program updates, training, blog articles, project descriptions and app listings. Administrators publish, archive, manage enquiries and see opt-in analytics and in-app enquiry and publishing notifications. Editors create drafts. Hosted staff sign in through Cloudflare Access. Local development tokens remain in memory until sign-out or reload.
- Opt-in aggregate analytics and campaign attribution. No form bodies in analytics. Preference controls are available in the footer.
- Production response security headers, server-rendered route metadata, canonical URLs, Organization structured data, sitemap, robots and HTTP 404 status. Set `APP_URL` for canonical URLs and sitemap generation.
- Contextual editorial images on service and industry details. The homepage capability cards use custom SVG illustrations. Three new generated scenes cover software design, retail/e-commerce and collaboration; imagery is labelled illustrative. WebP sources use correct intrinsic dimensions, 640px responsive variants (about 30–47 KB), lazy loading and asynchronous decoding. Asset placement and generation prompts are documented in `docs/image-placement.md`.

## Client portal

Open http://127.0.0.1:3002/portal after starting the development server. The preview workspace uses synthetic clients and projects. For a clean end-to-end test, open `/admin`, choose **Clients**, create a test organisation and generate a client invitation. Accept the invitation in another browser profile, then use the staff workspace to add a project, publish milestones and manage the client’s tickets.

Client sessions, projects, decisions, tickets and private screenshot attachments use the Express application’s SQLite database. The staff queue is the ticket system of record for this build. The client and staff HTTPS hostnames must route shared API paths to the same persistent Express deployment and database. Set `APP_URL` to the public HTTPS origin so invitation and referral links use the right hostname. The static preview supports marketing pages and relies on Express for private client workflows.

The staff Email screen stores outgoing drafts in SQLite. Staff can compose from an enquiry and track messages queued for delivery, accepted by the adapter or failed. Without an adapter, staff can open the draft in their email app.

For transactional email, configure `PORTAL_NOTIFICATION_WEBHOOK_URL` and its optional bearer token. The HTTPS adapter receives a JSON payload with `to`, `subject` and `text`, plus an `Idempotency-Key` header. Automated invitation email also uses the `PORTAL_NOTIFICATION_INVITE_KEY` described in `.env.example`. Staff can copy an invitation link directly from the workspace. The adapter must deduplicate retries using the idempotency key. Provider acceptance records the first reply on a linked enquiry. Keep adapter credentials server-side. The worker retries temporary failures and shows permanent handoff failures to staff.

Use approved client contacts, coverage hours and holidays, service scope and named escalation owners before onboarding a paid pilot. The live provider connection, staff rota, restore drill and witnessed pilot checks are operational launch work.

Staff administrators assign delivery, support, service and finance access under **Clients → People → Staff access** using staff identities on the existing Access roster. Finance clears or rejects pilot payments under **Service plan**. Managed support opens once the payment is cleared and the service term starts.

### Software project onboarding

Open `/portal/start` to submit a brief, or start one from **Projects** as a workspace administrator. For local testing, enter any unused `.test` email address and open the local email preview. Staff review requests under **Enquiries → Software requests**, record versioned proposals and start approved work once the signed agreement and client authority are confirmed. Use **Clients → Projects** to publish progress and handover.

For the hosted pilot, set `PORTAL_SOFTWARE_REQUESTS=1` and configure the HTTPS portal notification adapter, `APP_URL` and `PORTAL_NOTIFICATION_INVITE_KEY` for private verification and reset links. Set `PORTAL_SOFTWARE_PUBLIC_ENTRY=1` when the pilot is ready for links from public software pages. Staff can retry failed request emails in the software queue. An expired or failed verification link requires a fresh request.

## Staff and integrations

For hosted admin access, publish a dedicated HTTPS hostname such as `admin.example.com` to the persistent Express origin, for example through a Cloudflare Tunnel. Create a single Cloudflare Zero Trust self-hosted Access application protecting that hostname so the workspace and its same-origin API receive the same application audience. Select Cloudflare as the identity provider for staff who already have Cloudflare accounts, or select your organization's password-capable identity provider. Restrict the Access policy to named staff.

Set `NODE_ENV=production` and the `CLOUDFLARE_ACCESS_*` variables from `.env.example` on the Express server. Use the HTTPS `/admin` URL, your team domain, the application's AUD tag, and comma-separated administrator and editor email lists. Keep `APP_URL` set to the public site. Express verifies Cloudflare's signed application token and resolves its verified email to a staff role. Cloudflare handles credentials and sign-out.

For loopback development only, leave the Cloudflare variables unset and use independent `ADMIN_TOKEN` and `EDITOR_TOKEN` values. Keep these values out of all `VITE_` variables.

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

For Dokploy, use the repository's `Dockerfile` with a single replica, point the HTTPS domain at port `3001`, and mount a persistent volume at `/app/data`. Check `/api/health` before directing traffic to the service. Set `APP_URL` to the public HTTPS origin. Use the portal notification variables in `.env.example` for email verification and password recovery.

To enable Google sign-in, create a Google OAuth web client for Evolve and register the exact callback `https://<portal-host>/api/portal/auth/google/callback`. Set `PORTAL_GOOGLE_CLIENT_ID` and `PORTAL_GOOGLE_CLIENT_SECRET` on the server. Existing clients can connect Google from Account settings after signing in. New clients can create an account through `/portal/start` when the software onboarding flags are enabled. Both methods use the same SQLite accounts and workspace permissions.

Build before running the HTTP/static metadata tests: these inspect the actual files in `dist/`, not a mocked document.

## Review and sharing images

The November review improves service visibility, archive-aware home/footer links, contextual breadcrumbs and related reading, selected filter states/result announcements, keyboard focus retention and field-level server validation. Findings and verification are recorded in `docs/superpowers/plans/2026-11-20-site-review.md`.

The approved public origin is `https://evolvelabx.vercel.app`; set `APP_URL` to override it when a custom domain is ready. Every public route gets a descriptive title/description, canonical URL, Open Graph and Twitter metadata, a JPEG preview with dimensions/alt text, and basic Organization/WebSite/breadcrumb structured data. Metadata is present in raw Node responses and updates after internal navigation. Staff pages, missing pages and the explicitly draft privacy/terms pages are marked noindex; review the policy text and `draftPolicyPaths` before approving those policies for indexing.

`public/social/` contains 1200×630 branded sharing cards. Regenerate them after changing page titles or artwork:

```powershell
npm run capture:social
npm run build
```

`capture:social` combines bundled photographs, product previews, the site wordmark, and page titles in a headless browser. It runs without a dev server. The manifest maps each card to its route. Newly published CMS pages use their collection’s card until a dedicated one is added. An uploaded blog cover takes precedence.

The build also exports HTML heads for the bundled routes, plus a 404 document, sitemap and robots file. `vercel.json` enables clean URLs so Vercel can serve each route's metadata without JavaScript. This static export covers bundled content; it does not provision the Express/SQLite API. Enquiries, staff access and live CMS updates still require the persistent Node backend described above. No deployment is performed by these scripts.

Metadata fields follow the [Open Graph protocol](https://ogp.me/). Static route configuration follows [Vercel's clean URL documentation](https://vercel.com/docs/project-configuration/vercel-json#cleanurls).

Node tests cover consent/validation, meeting status, idempotency, private staff data, roles, publication/archive privacy, revisions, origin checks, storage failures, rate limiting, invalid dates, analytics data minimization, database reopen/restore and rendering public routes.

The Playwright suite tests real browser layouts at 320, 360, 390, 430, 768, 1024 and 1440px across the major public pages and staff login. It checks horizontal overflow, clipped/skipped headings, the 36/64px hero and 28/40px H2 contracts, loaded Manrope, keyboard navigation and focus restoration, consultation validation, reduced motion, text/action/input-border contrast, and image-title/action overlap. It tests 200% root text sizing and 320px CSS-width reflow (the layout equivalent of a 1280px viewport at 400% zoom). Representative screenshots of home, programs, service detail, training and About are saved in ignored `test-results/design-system/`.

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

Public publishing and provider provisioning are pending. Invoicing and a multilingual platform remain future releases.

### Blog publishing and Google Search Console

The Blog workspace saves article drafts, working copies of live posts, and revision history in SQLite. Uploaded images are resized and stored with the site database. Direct image URLs become public when a published article references them. Back up the database to retain articles and uploads together.

For live search metrics, enable the Search Console API in the Google Cloud project and add the service-account email to the verified property. Set `SEARCH_CONSOLE_PROPERTY`, `SEARCH_CONSOLE_CLIENT_EMAIL` and `SEARCH_CONSOLE_PRIVATE_KEY` on the Node server and set `APP_URL` to the canonical public origin. The SEO tab reads Google web search query data for the article’s canonical URL with the read-only scope. Keep the private key server-side.
