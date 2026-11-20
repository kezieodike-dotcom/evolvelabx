# Site review and sharing previews implementation plan

> For agentic workers: use superpowers:executing-plans to implement and verify this plan in the current checkout.

Goal: sharpen the existing Evolvelabx experience and make every public link carry accurate metadata and a real hero screenshot.

Architecture: retain React/Vite, Express/SQLite, self-hosted Manrope and the approved colour/spacing system. Share route metadata between the client, development HTML and production responses. Generate static JPEG sharing images with Playwright and Sharp; no image generation or third-party image service is required.

## Review findings

- Sharing previews are incomplete: no Open Graph image or URL, no Twitter image/title/description, generic descriptions for most routes, and browser navigation updates only some tags. Production and development currently emit different metadata.
- The content refresh effect can steal keyboard focus and send duplicate page-view events because focus/analytics are coupled to metadata changes.
- The homepage hides the websites/e-commerce offering. Home solution links use a separate static collection, so archived/published changes are not reflected consistently.
- Filter buttons lack selected-state semantics and an announced result count. Search retains leading/trailing whitespace.
- Several server-side form errors have no associated message or focus recovery; the optional booking fields have incomplete error semantics. Clicking dialog padding also closes the form.
- Detail pages use a text back-link without breadcrumb context and repeat generic consultation language even on editorial pages.
- Policy drafts and provider integration limits are correctly disclosed. Real case studies, client logos, reviews, team credentials and outcomes cannot be invented to improve perceived trust.

## Constraints and review focus

- Preserve white/green, category pastel cards, mobile type contracts and reduced-motion support.
- Preserve private configuration/data. Do not send test enquiries to the live database or external providers.
- Validate raw HTML without JavaScript, SPA navigation, unknown/deep routes and archived/draft CMS content.
- Escape metadata and structured data; never expose staff data in sharing images. The user approved https://evolvelabx.vercel.app as the public origin; APP_URL remains configurable.
- Keep content legible at 320–1440px, 200% text and keyboard-only use.
- Keep existing publication and meeting-request semantics. Provider credentials and approved legal/company evidence remain operator inputs.

## Tasks

- [x] Record baseline screenshots and investigate metadata, focus and form issues.
- [x] Add HTTP/browser regressions for complete metadata, focus retention, filtering, form errors and backdrop behavior. Missing image metadata failed in both raw HTML and browser checks before implementation; the static export test failed before export was added.
- [x] Introduce shared metadata, server/dev head rendering and client synchronization; add safe route resolution and metadata regression coverage.
- [x] Refine homepage service visibility/copy, consistent solution links, filters, breadcrumbs and form feedback within the existing design system.
- [x] Capture 23 real public heroes to 1200×630 JPEGs, wire them to metadata and document a repeatable capture command.
- [x] Review screenshots and run type checking, API/render/metadata tests, browser matrix, production build and full production smoke checks.

The user subsequently authorized committing and pushing these improvements to the existing GitHub repository. No manual deployment is included.

Ruling: export route-specific static metadata for Vercel as well as dynamic Express responses, because the approved public origin uses Vercel and static crawlers must receive the correct head without JavaScript. Static snapshots represent bundled content; the persistent backend remains necessary for live CMS data and enquiries.

Fresh-context review identified an extension-path bypass of archive handling after static export. Generated `.html` URLs now redirect to canonical application routes before static serving; a regression checks that an archived service remains 404 through that redirect. The capabilities download is preserved.

Known launch inputs: approved operator/contact details and policy text, real client evidence, named lead owners, and configured CRM/calendar/email providers. Physical-device checks, a full screen-reader audit and field Core Web Vitals remain outside the automated evidence.

Final verification: TypeScript passed; the production build exported 28 route heads plus the 404/sitemap/robots files; all nine Node API/render/metadata/static-export tests passed; all 21 browser tests passed across the seven-width matrix and focused interaction regressions. Production HTTP smoke checks passed, including an isolated enquiry receipt; the live dev module/API check verified 33 requests. Representative mobile/desktop screenshots and the generated sharing cards were visually reviewed. Earlier browser connection/image failures coincided with a Vite configuration restart; the stable final run completed with no failures.
