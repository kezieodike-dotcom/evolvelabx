# Audit-driven responsive design system

Implement the user's supplied Critical UI/UX Audit and Redesign (13 November 2026). Preserve the current business content, functional enquiries, staff workspace, white/green identity and category card colours. The score in the audit is provisional and is not a measured site result.

- [x] Replace competing CSS layers with a reset (`index.css`), semantic tokens/components (`brand.css`), content-driven layouts (`mobile.css`) and motion only (`home-interactions.css`).
- [x] Self-host Manrope; use rem-based semantic type tokens: display 36/64, page H1 32/52, H2 28/40, H3 23/28, card 20/22, body 16, lead 17/19, supporting 14, metadata 12, controls 15 and labels 14.
- [x] Use a shared 4px spacing scale and component contracts; gutters 16 compact / 20 mobile / 32 tablet / 48–80 desktop; sections 64/96; tablet starts 600, desktop 900.
- [x] Rebuild navigation with focus trapping/restoration, Escape, inert background and scroll locking on mobile. Keep normal desktop navigation.
- [x] Give image cards one semantic title, flexible natural imagery and readable mobile overlays; remove hard-coded mobile headline breaks.
- [x] Replace article heading-by-length heuristics with explicit Markdown heading markers and normal paragraph rendering.
- [x] Run real browser layout/interaction/contrast checks at 320, 360, 390, 430, 768, 1024 and 1440; check text resizing/reflow, forms, navigation and reduced motion. Capture representative screenshots.
- [x] Run the existing API/render suite, type checking, production build and dev module checks. Document actual verification and remaining limits.

Use isolated local browser tests against localhost, without sending real lead data or changing the user's browser. Keep test caches separate from the live dev cache. The user subsequently authorized committing and pushing the completed redesign to the existing GitHub repository. Preserve local configuration and data.

Verification: TypeScript checking, all seven API/render tests, production build and 28 localhost module/style requests plus API health passed. All 15 browser tests passed, covering seven viewport widths, semantic typography, keyboard focus, consultation validation, enlarged text/reflow, reduced motion, contrast and mobile image-title clearance. Desktop/mobile screenshots were reviewed. These checks do not replace physical-device testing, a full screen-reader audit or field Core Web Vitals measurement.
