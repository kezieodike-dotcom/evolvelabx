# Evolve software project onboarding and delivery plan

**Status** Proposed extension to the Evolve Client App PRD · 1 Dec 2026

An organisation can ask Evolve to build a new app, platform or internal system, follow Evolve’s review of the request, and track the approved work through launch in the same portal. An existing client can start a second build from **Projects**. A person with an invitation can go straight to the workspace they were invited to.

## Product decisions

| Approach | Trade-off |
| --- | --- |
| Extend the enquiry form and invite the client at kickoff | Fastest way to collect a brief. The client still depends on email for review, questions and the decision. |
| Give the client a trackable request, then link it to a project at kickoff | **Recommended.** The client keeps one sign-in and one history. Evolve still controls when an agreement becomes delivery work. |
| Create a delivery project as soon as the client submits a brief | Creates a project immediately but mixes ideas with signed work and makes permissions, dates and programme reporting harder to interpret. |

Evolve delivers the build. The portal is where clients commission it, make decisions and track it. **Start a software project** initiates a new engagement. **Request a feature** continues to describe a change within an existing project. Project delivery, warranty and any ongoing managed support follow the agreed terms for that engagement.

## What Evolve already has

| Existing capability | Reuse or extend |
| --- | --- |
| Portal sign-in, invitations, organisation switching and project access | Add verified account setup and account recovery for self-serve applicants. People without organisation membership need a request view after sign-in. |
| Staff Enquiries with qualification, ownership, history and conversion into a client project | Give Software requests its own queue within Enquiries. Reuse the project-creation and audit logic used by enquiry conversion. |
| Client Projects and staff Clients with milestones, published updates, deliverables and decisions | Create the approved project in these existing screens. Carry over the approved scope, latest review context and link to the request. |
| Project issues, feature requests and eligibility-based support | Use the existing workflows after kickoff. Present the relevant route at launch and during handover. |
| Transactional notification queue and private portal routes | Extend for verification, recovery and request events. An applicant can receive email before they belong to an organisation. |

Sources: [Evolve Client App PRD](https://chatgpt.com/space/page_61b910aa51c88191a58773902ac69cfe), [current portal plan](2026-12-01-evolve-client-portal.md), [portal API](../../../server/portal.mjs), [staff enquiries](../../../server/staff-enquiries.mjs), [notification queue](../../../server/portal-notifications.mjs), [client portal](../../../src/ui/portal/ClientPortal.tsx).

## Client journey

~~~mermaid
flowchart LR
  A["Start a software project"] --> B["Sign in or verify work email"]
  B --> C["Save and submit a brief"]
  C --> D["Follow review and answer questions"]
  D --> E["Review the proposed engagement"]
  E --> F["Evolve confirms kickoff"]
  F --> G["Track milestones and review deliverables"]
  G --> H["Launch, handover and support"]
  D --> I["Closed or withdrawn with a reason"]
~~~

### 1. Find the right entry

- On the portal’s signed-out screen, add **Start a software project** beside **Sign in**. Keep accepting existing invitations through their current entry.
- On the website’s Software Engineering and Software Solutions pages, add the same action. Keep the existing enquiry route for general questions and referrals.
- In the signed-in **Projects** view, place the action at the top and surface **Project requests** whenever the user has a draft or submitted request they can access. Keep **Active projects** easy to find. Retain the existing mobile navigation. After sign-in, users with requests and zero memberships land on their requests and can resume onboarding.
- An existing client selects from organisations they are authorised to submit for. Default to client administrators for the pilot. A new applicant enters an organisation name and verifies their work email. Verification proves email access. Evolve confirms which organisation the applicant can represent before any membership is granted.

### 2. Complete a short brief

Use a mobile-friendly form with one step per screen, a visible step count, keyboard access, and Back and Continue controls. Save each completed step to the verified account. Reopening a draft from another device restores the saved step and answers. A failed save preserves the current input and offers a retry. Customers can choose **Not sure yet** where they may need Evolve’s help.

| Step | Required | Optional |
| --- | --- | --- |
| About your organisation | Organisation or authorised workspace, contact name, verified work email | Contact role and preferred contact method |
| What do you want to build? | Working title, business problem or desired outcome, who will use it | Build type, existing tools, links or examples |
| Timing and priorities | What the organisation wants to improve first | Target date, budget range and known dependencies |
| Review and send | Confirm the brief and acknowledge the privacy notice | Return to any step to edit |

Allow a short plain-language brief with no technical specification. Capture target date and budget as preferences, with explicit labels. Limit pilot submissions to text and optional reference links. Show the request reference, current status and next action after submission. Explain that Evolve will review the brief and follow up.

### 3. Follow review and scope

The request detail shows its reference, current status, next action, named team or contact once assigned, latest client-visible update and the request history. Place **Reply** or **Review proposal** beside the next action. Make the inbox thread visible once a conversation exists. The original submission stays in history. Changes after submission are recorded as replies or a requested revision.

| Client sees | What happened | Next action |
| --- | --- | --- |
| Draft | The brief has been saved | Continue or delete the draft |
| Submitted | Evolve received the brief | Evolve assigns an owner |
| Under review | Commercial or Delivery is assessing the work | Evolve proposes discovery, asks a question or records a decision |
| Needs your input | Evolve posted a question or requested a revision | Applicant replies. The request returns to review when the answer is saved |
| Proposal ready | Evolve shared the current proposal version | Client reviews it, asks for changes or expresses intent to proceed |
| Preparing kickoff | The client wants to proceed. Evolve is checking the agreement and kickoff requirements | Evolve confirms readiness. The client sees anything they still need to provide |
| Project started | Evolve completed kickoff and linked the delivery record | Open the project |
| Closed or withdrawn | Evolve closed the request with a client-visible reason, or the applicant withdrew it before kickoff | Read the outcome or start a new request |

For the pilot, a client can respond to a proposal in the portal. The proposal lists deliverables, key assumptions, scope boundaries, estimated timing and commercial terms or an authorised link to them. The authorised commercial owner records the signed agreement reference and any required commercial clearance before kickoff. If the client asks for a change, Evolve can publish a new proposal version. Any confirmation records the exact version it concerns. If Evolve sells discovery as its own paid engagement, the proposal clearly calls it **Discovery** and lists its deliverables. Record a full build as a follow-on request with its own approved scope and a reference to Discovery.

### 4. Track delivery, launch and handover

- Use the simplified **Project details** page. Show the next milestone or action, completed milestones, the latest published update, and the date or next promised update when available. Keep issues, feature requests and full milestone history expandable.
- Typical milestones are Discovery, Design, Build, Client testing, Launch and Handover. Staff can choose a smaller set for smaller projects. Scope and dates come from the approved engagement. A delay or pause shows the reason, what happens next, and a revised date when confirmed.
- Delivery publishes plain-language updates and submits a specific version for review. The authorised approver can accept it or request changes. If work pauses while the client reviews, the page identifies the action and the approver who can take it.
- At handover, show what shipped, approved links, documentation, ownership and the relevant warranty or support channel. Never put production credentials in delivery notes. Preserve the project and its history after completion. Each organisation can have several active or completed projects.

## Staff workflow and ownership

| Owner | Responsibility |
| --- | --- |
| Commercial intake | Triage submitted briefs, claim or assign the request, set the next follow-up, ask questions, move to discovery, or close with a reason. See unassigned requests and overdue follow-ups. |
| Delivery lead | Shape the scope and milestones, publish the client-visible plan, manage delays, submit deliverables and complete handover. |
| Authorised commercial owner | Publish or revise the proposal, confirm the signed agreement and any required clearance, and start the project with the verified organisation and delivery lead. |
| Applicant and client organisation administrator | Submit and follow the request. At kickoff Evolve confirms the workspace owner for a new organisation, or confirms access against the existing organisation. |
| Designated client approver | Reviews delivery when assigned under the project’s existing approval rules. Proposal representation is confirmed during scoping, before commercial approval. |

The staff queue needs fields for owner, request stage, age, next follow-up, and a clear outcome. Keep staff notes and client messages distinct, with separate write actions and API responses. Show the latest request and agreement reference in the project’s staff view so Delivery can pick up the context without copying it. If staff sends a client update, the saved portal update remains available during an email outage.

## Architecture and rules

Keep React/Vite and Express with the existing SQLite deployment. Add a focused software-request module within the portal API and a staff queue inside Enquiries. Use separate records for intake and delivery. Shared enquiry and request conversion should use the same project-creation rules and execute inside the caller’s transaction. The public marketing case studies, CRM enquiries and support tickets keep their existing records and entry points.

| Record | What it owns |
| --- | --- |
| Verified applicant | Portal identity and contact details. An account can sign in and read its own requests with zero organisation memberships. |
| Software request | Reference, requester, optional verified organisation, brief, assigned staff owner, next follow-up, status and version. A draft is private to its creator. For a submitted request made under an existing workspace, the requester and that workspace’s active administrators can read it while authorised. |
| Request activity and proposals | Append-only client-visible transitions and messages, separate staff-only notes, and immutable proposal versions with scope, commercial reference and recorded decisions. |
| Kickoff link | A unique link from one approved request to one project. Stores which proposal or approved scope was used. Keep routing the user through the existing project authorization. |
| Delivery project | Existing organisation, project membership, milestone progress, updates, reviews, issues, feature requests and launch information. |

- **Proposed routes.** `/portal/start` for onboarding, `/portal/requests` and `/portal/requests/:id` for history, and existing `/portal/projects/:id` for delivery. Keep draft, request, recovery and project pages private and out of indexing and caching. The signed-out start screen can explain the process before account setup.
- **API boundaries.** Add portal operations for draft, submit, reply, withdraw and detail, with expected record version on edits and decisions. Add staff operations for queue, claim, ask, publish proposal, close and kickoff under staff authentication. Reuse existing project APIs for updates and approvals. Use a server-side allowlist of transitions. Resolve request visibility and organisation membership on each access, including links from email.
- **Identity and permissions.** New-account verification and password recovery use purpose-bound, expiring, single-use email challenges with resend limits and a safe recovery path. An existing user signs in and keeps the same account. Evolve validates membership and proposal authority explicitly. The applicant’s control of an email domain confers no rights to an existing workspace. After an existing membership is revoked, access to that workspace’s saved and submitted requests and linked project is revoked as well. Give pre-client request access only to designated Commercial intake staff. Assign delivery staff to individual requests when their input is needed.
- **Consistency.** Queue the submission receipt alongside the saved request. Make submit and kickoff safe to retry and protect changes with version checks. Kickoff validates readiness and authorised staff access, creates or links the confirmed organisation and memberships, creates the project with an owner and initial milestone, then links the request and records the audit event in one transaction. External mail is delivered after commit with retries. A failure during kickoff keeps the request in **Preparing kickoff**. Reject stale proposal decisions and show the current version.
- **Privacy and operations.** Use the minimum fields needed for the brief, redact answers and tokens from logs, and show generic email copy with a sign-in link. Extend the notification outbox for validated recipients before organisation membership, with recipient authorization rechecked for request emails. Agree retention for abandoned drafts and closed requests before inviting live testers. Reuse the deployment’s durable storage, backups and restore procedure. Set up dashboards for unassigned requests, overdue follow-ups and undelivered notifications.
- **Existing records.** Keep existing projects, invitations, enquiries and referrals working after additive migrations. Legacy projects can continue with no linked software request. During the pilot, staff continue to process older enquiries in their existing queue. A future import or linking workflow needs a verified claimant and a guard against creating a second project.

## Delivery sequence

Ship by end-to-end checkpoints. The scope of each phase determines staffing and dates after Evolve names the pilot owners and confirms its email and agreement process.

| Phase | Work and implementation areas | Exit check |
| --- | --- | --- |
| 0 · Agree the operating workflow | Commercial and Delivery nominate owners, agree kickoff authority, decide what counts as clearance, set follow-up expectations and document the handover or warranty route. Walk through a new and repeat client with test records. | Staff can explain who takes each action and where it is recorded. |
| 1 · Verify, draft and submit | Extend portal authentication and notifications. Add a request module under `server/` and isolated onboarding/request screens under `src/ui/portal/`. Add the initial Enquiries queue under `src/ui/admin/` for assignment and first follow-up. Ship behind a pilot flag. | A new applicant can verify, save, resume and submit from a phone. An existing invited client can submit for their workspace. Staff sees one request after a submission retry. |
| 2 · Review, scope and kick off | Add client-visible questions, staff-only notes, proposal history and versioned decisions. Reuse project creation from `server/portal.mjs` with the kickoff transaction. Add the link between request and project. | New and existing organisations reach the same Project details page with correct access. Two kickoff attempts result in one project. The approved scope remains inspectable. |
| 3 · Deliver and close the loop | Extend the existing progress view only where required for actions, delays, update dates and handover. Reuse existing deliverable review, bug and feature flows. Connect outbound notifications and rehearse the work with separate client and staff accounts. | Clients can request changes, accept a resubmitted deliverable, see a delay explained, and find handover information and the right post-launch support route. |
| 4 · Run a limited software pilot | Onboard one new organisation and one existing client with a new request. Review each request weekly with Commercial and Delivery. Broaden public entry only once operational checks pass. | Both journeys complete intake to a recorded decision. Rehearse kickoff, delivery review and handover end to end. Show that Evolve can recover a failed email and restore the database from backup. |

Later candidates include private uploads to briefs, discovery scheduling, e-signature and payment integrations, delivery-tool sync and cross-project reporting. Prioritise them after observing where the pilot requires repeated manual work. The pilot can operate with approved contract references and manual commercial clearance.

## Release checks and pilot measurement

- **Client journey.** Test first-time and existing clients, a membership invitation, a no-membership account, several requests under one organisation, a wrong account opening a link, an expired verification link, and resuming a draft on another device. At phone width, a client can answer “what is happening?” and identify their next action without staff help.
- **Boundaries and recovery.** Test organisations A and B, a revoked member, an unassigned staff user, unauthorized proposal action, stale writes, simultaneous kickoff, mail-provider failure and retry, restore from backup, and preservation of existing project and support links. Verify that an applicant can never get project or organisation access from a request link alone.
- **Delivery.** Rehearse a shared proposal with a revision, an agreement recorded by the authorised owner, and kickoff, update, rework, acceptance, launch and handover. Put a delay on the project and verify the reason and next update are visible. Check keyboard use and phone layout.
- **Measures.** Record counts and times for start → verified → submitted, submitted → first human reply, proposal → kickoff, and publish → client review. Track requests without an owner, overdue follow-ups, projects missing an update, and clients needing staff help for an action. Use status events and timestamps, with brief and message contents kept out of analytics. Capture counts alongside rates in a small pilot. Agree response targets before publishing any promise.
- **Launch gates.** No duplicate projects on retry, no cross-organisation disclosure, and no silently lost submission. Staff can detect and recover from email delivery failures. A named commercial owner and delivery owner can explain what happens to every submitted pilot request.

## Decisions for pilot owners

1. Which Evolve role can confirm signed scope, any financial clearance and the applicant’s authority to represent a new organisation?
2. Will Evolve offer standalone paid discovery during the pilot, and what deliverable closes that engagement?
3. What follow-up window, draft retention period and service handover policy can the team support for the pilot?
