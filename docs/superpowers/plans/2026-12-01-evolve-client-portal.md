# Evolve Client Portal Implementation Plan

**Goal** Build the mobile-first client and staff workflows in the [Evolve Client App PRD v0.2](https://chatgpt.com/space/page_61b910aa51c88191a58773902ac69cfe).

**Architecture** The existing React, Vite and Express application serves the portal and its JSON API. The private portal data is scoped by client organisation. The existing staff sign-in protects service operations. Public referrals use the existing enquiry intake and never open a client session.

## Requirements

- Reuse Evolve’s brand logo, green palette and Manrope typography.
- Support project progress, bug verification, feature requests and approvals, managed support, and a shareable referral link on real entry points.
- Give each client organisation separate access to its projects, tickets, membership and reports.
- Keep trial data clearly marked and available only in local development. Connect production service providers and onboard live accounts only after the applicable release checks.

## Delivery

1. **Portal service and data.** Add `server/portal*.mjs` with customer identity, tenant-scoped data and durable workflow transitions. Run `node --test tests/portal-api.test.mjs` against authenticated and unauthenticated requests, mismatched tenant and record IDs, retries and final decisions.
2. **Client web app.** Add `src/ui/portal/` with login and invite, Home, Projects, Support and Account. Select organisation context up front and reload it on switch. Use explicit pending, retry and empty states. Use a browser test to exercise one project bug, one feature request and a referral at a phone width.
3. **Staff and site integration.** Mount portal under `/portal`, protect private paths from caching and indexing, and add the staff entry in `src/ui/admin/`. Route public referral attribution through the server's existing validated enquiry workflow. Verify that a referral link never creates an enquiry before a person submits the form.
4. **Verification.** Build, run existing Node and browser suites, and exercise client and staff changes together. Review the portal on narrow and desktop viewports. Compare the result to the PRD and record any external dependencies separately.
