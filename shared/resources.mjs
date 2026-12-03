export const resourcesPath = '/resources';
export const resourcePath = slug => `${resourcesPath}/${slug}`;
export const resourceLibraryIntro = 'Free checklists and templates to plan your next steps, launch your site, and make work easier for your team.';

const entries = [
  {
    slug: 'founder-startup-checklist',
    title: 'Founder’s startup checklist',
    summary: 'Use your first month to find a recurring problem, test a paid offer and decide whether another month of work is justified.',
    image: { src: '/media/blog/retail.jpg', alt: 'A shop counter with a digital catalogue, scanner and parcels ready for dispatch', caption: 'A packed order still has to reach its buyer. The pilot below tests whether that last step is worth paying someone to organise.' },
    body: `## Week one · Find the cost of the workaround
Imagine you run a small online shop in Lagos and spend Friday afternoons chasing riders. You wonder whether other merchants would pay for a reliable pickup window. Your own frustration gives you a starting point. The next question is who else has the problem often enough to change what they do.
Invite merchants who recently shipped an order. Ask each to walk you through their last difficult pickup. Record when it happened, who had to intervene, how long it took and what the merchant already pays. Include a merchant whose deliveries went smoothly. Their routine may reveal a simpler solution.
[Interview method from the GOV.UK Service Manual](https://www.gov.uk/service-manual/user-research/using-in-depth-interviews)
## Week two · Make an offer someone can accept
Write the assumption that would cost you the most if it were wrong. For this pilot, it might be that merchants will pay a coordination fee on top of the rider’s delivery charge. A sign-up form alone leaves that question open.
Offer one pickup window on one route. Explain the price, what the merchant receives, who handles a missed collection and how to book. Before approaching anyone, choose a spending limit, an end date and the result that would earn a second trial. Strategyzer’s Test Card provides a way to agree on that decision in advance.
[Strategyzer’s method for testing a business assumption](https://www.strategyzer.com/library/validate-your-ideas-with-the-test-card)
## Week three · Deliver the service by hand
In this illustrative pilot, ten eligible merchants receive the same offer. Four agree to try it, two pay ₦5,000 each and one books again the following week. Keep those counts separate. Each tells you where to ask the next question.
Suppose the two paid bookings bring in ₦10,000 and directly attributable costs total ₦7,000. That leaves ₦3,000 before overhead and your own time. If coordination took three hours, the pilot returned ₦1,000 per hour toward those remaining costs. Compare that figure with what it would take to deliver the service repeatedly.
## Week four · Choose the next experiment
Ask the repeat buyer what made a second booking worthwhile. Ask someone who declined how they arranged their next delivery. If merchants value predictable timing but coordination takes too long, try a narrower pickup area. If timing rarely matters, revisit whom you approached before building booking software.
### Fill in your one-page pilot record
- The customer and the last time the problem occurred ___
- Their current workaround, its cost and who approves spending ___
- The offer, price, recruitment channel and trial dates ___
- The result that would earn another trial and the most we can spend ___
- Offers made ___  Paid trials ___  Repeat bookings ___
- Revenue ___  Direct costs ___  Hours worked ___
- On ___ we will continue, change or stop because ___`,
  },
  {
    slug: 'website-launch-checklist',
    title: 'Website launch checklist',
    summary: 'Follow a real customer task from the first tap to the staff inbox, then use the evidence to make a launch decision.',
    image: { src: '/media/project-previews/hotel/website.webp', alt: 'Example hotel homepage with a Find a room button', caption: 'Start at “Find a room” and follow one enquiry until someone at reception can act on it.' },
    body: `## Rehearse the customer’s most important task
A hotel site can display every room correctly and still lose bookings if an enquiry lands in an unattended mailbox. Pick the journey that keeps your business running. Write down its starting page, the promise made to the visitor and the evidence staff should receive.
For a hotel, ask someone outside the build team to find a room for two dates on their phone. Have reception confirm that both dates, the guest’s reply address and the room choice arrive together. Use a test address you control. If payment is involved, rehearse successful, declined and cancelled transactions in your provider’s test mode.
## Check who can complete the journey
Put the mouse aside. Tab from the page header to the booking form, checking that you can see which control has focus. Submit with a required field empty. Can you find the error, understand what to change and finish without retyping valid answers? Enlarge the page and check that labels stay beside their fields.
W3C’s first-review checks also cover page titles, headings and text alternatives for meaningful images. Record the page and exact step for each problem. These checks provide an initial review and help you decide where deeper accessibility testing is needed.
[W3C’s easy checks for web accessibility](https://www.w3.org/WAI/test-evaluate/easy-checks/)
## Measure the wait on a phone
Try the busiest page on a modest phone and a slower connection. Watch for the main image arriving late or a button shifting just as you tap it. Before launch, lab tests can help reproduce these problems. After launch, use real visitor measurements when enough traffic is available.
Google’s good Core Web Vitals thresholds are a largest contentful paint of 2.5 seconds or less, an interaction to next paint of 200 milliseconds or less and a cumulative layout shift of 0.1 or less. Assess the 75th percentile separately for mobile and desktop. A single fast run can hide a slow experience for part of your audience.
[Google’s Web Vitals definitions and thresholds](https://web.dev/articles/vitals)
## Record the decision and hand it over
- Journey tested ___  Device and browser ___  Date ___
- Expected visitor confirmation ___  Staff member who verified receipt ___
- Critical failure that would delay launch ___  Person authorised to decide ___
- Old page addresses and their new destinations ___  Previous version available at ___
- Domain, renewal and inbox owners ___  Person available to restore service ___
- First live check ___  First-week follow-up and owner ___
If a guest sees “request received” but reception has no record, hold the launch or restore a working contact route. Repeat the same booking after the fix and check both ends before signing off.`,
  },
  {
    slug: 'software-project-brief',
    title: 'Software project brief',
    summary: 'Turn an operational problem into a brief a developer can estimate and a member of staff can use to approve delivery.',
    image: { src: '/media/project-previews/inventory/workspace.webp', alt: 'Sample stock workspace showing transfer requests, moves to review and a recent adjustment', caption: 'A stock transfer has two sides. The brief should say what the sending branch sees and what the receiving branch must confirm.' },
    body: `## Describe a day when the problem occurs
“We need an inventory dashboard” leaves a supplier guessing. Imagine two branches of a retailer. One dispatches six cartons on Tuesday. The other receives five on Wednesday. By Friday both spreadsheets show six and nobody knows who should investigate. That incident gives the project a user, a task and an exception to handle.
Bring a blank transfer slip or a fictional example to the briefing. Draw the steps from dispatch through receipt. Mark who enters each quantity, where a correction lives and who can close a discrepancy. Ask staff from both branches to check the drawing.
## Define a first release that can be priced
Write one user story for the person receiving stock. For example, a storekeeper needs to record the quantity that arrived so the branch can sell from an accurate balance. GOV.UK’s guidance pairs that goal with observable acceptance criteria. A supplier can then estimate the work and explain which assumptions affect the price.
[GOV.UK guidance on user stories and acceptance criteria](https://www.gov.uk/service-manual/agile-delivery/writing-user-stories)
### Worked acceptance test
- Given six cartons were dispatched, the receiver can enter five and record why one is missing.
- The receiving branch’s available stock rises by five. The outstanding carton stays visible to the dispatch lead.
- If the receiver submits the same receipt twice after a connection delay, the stock balance still rises only once.
- Both branch leads can find the transfer, the discrepancy and the person who recorded it.
## Make dependencies visible before asking for quotes
Decide which existing record is authoritative for each branch and product. Give suppliers an anonymised sample with one awkward case, such as two items with similar names. Ask them to identify import work, staff training and ongoing support separately. Those details make two estimates easier to compare.
For this example, the first release covers dispatch, receipt and discrepancies at two branches. Purchasing forecasts can wait. If offline receiving is essential, say how long staff may lose connectivity and what they do during an outage. That changes the design and the estimate.
## Copy this brief for your team
- Problem, affected staff and evidence from a recent incident ___
- Current process, source records and a sample we can share ___
- First release ___  Work deferred ___  Decisions still open ___
- Acceptance test, including an exception ___  Staff member who will run it ___
- Budget range ___  Deadline and the reason for it ___
- Who provides access, owns the data and approves delivery ___
- What staff need at handover and who supports them after launch ___`,
  },
  {
    slug: 'ai-workflow-worksheet',
    title: 'AI workflow worksheet',
    summary: 'Test one AI-assisted task against the way your team works today. Count checking time, costly mistakes and the cases a person must handle.',
    image: { src: '/media/blog/automation.jpg', alt: 'Illustration of a team monitoring connected workflows on shared displays', caption: 'Give one person responsibility for reviewing the output and another a clear way to report a failure during the trial.' },
    body: `## Choose a task with an answer you can check
Consider a training provider that receives questions about course dates. Staff already answer from an approved timetable. An assistant could draft replies for a coordinator to check. A message asking for a refund or an unpublished date would go straight to a person. That boundary makes the trial small enough to observe.
Write down the trigger, the approved information source, the action the tool may take and who owns the final reply. Use fictional enquiries or examples cleared for the trial. Remove names, contact details and account references from test inputs.
## Build a test set from ordinary and difficult cases
Include a straightforward date request, a misspelled course name, a rescheduled session and a question the timetable cannot answer. For each, write the acceptable response before running the tool. Keep some examples aside for a fresh check after changing the instructions.
NIST’s AI Risk Management Framework Playbook recommends selecting measurements that reflect the intended use and its most consequential risks. Here, one invented course date could send someone to a closed venue. Track that error separately from awkward wording.
[NIST AI RMF Playbook guidance on measurement](https://airc.nist.gov/airmf-resources/playbook/measure/)
## Count the reviewer’s time
In an illustrative batch of 20 enquiries, manual replies take 100 minutes. Drafting takes 15 minutes, checking takes 50 and correcting errors takes 20. The team saves 15 minutes across the batch, or 45 seconds per enquiry. Include time spent on escalations if it falls outside those totals.
Suppose one draft invented a date and the reviewer caught it. Record both the error and the successful catch. Agree who can pause the pilot, how the team returns to its usual process and which examples must pass before another trial. A short trial gives you grounds for a next test, with uncertainty about rare failures still open.
## Complete the trial worksheet
- Task owner ___  Approved inputs ___  Information to leave out ___
- Allowed action ___  Cases that go directly to a person ___
- Ordinary case ___  Difficult case ___  Expected answer for each ___
- Manual minutes ___  Drafting ___  Reviewing ___  Corrections and escalations ___
- Output errors by severity ___  Errors caught before delivery ___
- Minimum worthwhile saving ___  Error that triggers a pause ___
- Decision date ___  Reviewer ___  Next action and rationale ___`,
  },
  {
    slug: 'customer-interview-guide',
    title: 'Customer interview guide',
    summary: 'Reconstruct one recent customer experience, capture what actually happened and choose a follow-up test your team can run.',
    image: { src: '/media/software/spotlight/business.webp', alt: 'Two people in conversation across a meeting table', caption: 'Let the participant reconstruct the sequence in their own words before offering an explanation.' },
    body: `## Recruit around a recent event
Suppose a training provider wants to learn why people who enquire about a course sometimes never enrol. Invite people who recently enquired, including someone who enrolled, someone who postponed and someone who chose another provider. Recruiting only from the current class misses two of those experiences.
Write one question for your team to resolve. “What happens between receiving the timetable and making a payment?” gives the interviewer a sequence to investigate. Explain the purpose of the call, who will see the notes and whether you want to record. Ask for consent and offer a notes-only conversation.
## A 20-minute conversation you can adapt
- Opening, 2 minutes. “Which course did you last look into, and roughly when was that?”
- Reconstruct the event, 8 minutes. “What prompted you to look that day? What did you do next? What information did you have at that point?”
- Follow one turning point, 7 minutes. “You mentioned forwarding the timetable. Who received it? What happened after that?”
- Check your understanding, 3 minutes. Summarise the sequence and ask “Which part have I misunderstood or missed?”
When someone says the process was difficult, pause and ask them to describe the moment it became difficult. A suggestion such as “Was the price too high?” can supply an explanation before you have heard theirs. GOV.UK’s interview guidance describes how neutral follow-ups and recent examples reveal the context of a decision.
[GOV.UK’s guide to conducting in-depth interviews](https://www.gov.uk/service-manual/user-research/using-in-depth-interviews)
## Keep observation and interpretation separate
In a fictional interview, a participant says, “I sent the timetable to my supervisor on Tuesday. By the time she replied, the Saturday class was full.” A useful observation is that approval happened after the participant received the dates. A possible explanation is that approval took longer than the seat remained available. You still need to learn how often that sequence occurs.
Give each observation its own note. Group similar events after several conversations, retain examples that contradict the pattern and write down what you still cannot explain. A few interviews can reveal a mechanism worth testing. Estimating how common it is calls for a broader count.
[GOV.UK’s method for analysing research sessions](https://www.gov.uk/service-manual/user-research/analyse-a-research-session)
## Take one finding into a test
For the training provider, try sending the full schedule and an approval-ready summary together. Count how many eligible enquiries reach a confirmed booking and ask people who still defer what happened. Record class capacity alongside bookings, since a full class can obscure an improvement.
### Copy this debrief after each call
- Participant code and recent event ___
- Steps in their words ___  Turning point ___
- Observation or short quote we have permission to retain ___
- Our interpretation ___  Another possible explanation ___
- Person or record that could help us check it ___
- Next test, owner and review date ___`,
  },
];

/** @param {string} slug */
export function resourceImage(slug) {
  return entries.find(entry => entry.slug === slug)?.image;
}

export const starterResources = entries.map(({ image, ...entry }) => ({ ...entry, image: image.src, kind: /** @type {const} */ ('resource') }));

/**
 * @template {{ updated_at?: string }} T
 * @param {T[]} resources
 */
export function sortResources(resources) {
  return [...resources].sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''));
}

/** @param {Array<{ slug: string, title: string, summary: string, body: string, status?: string, updated_at?: string }>} overrides */
export function mergeResources(overrides) {
  const replaced = new Set(overrides.filter(resource => resource.status !== 'draft').map(resource => resource.slug));
  return sortResources([
    ...overrides.filter(resource => resource.status === 'published'),
    ...starterResources.filter(resource => !replaced.has(resource.slug)),
  ]);
}

/** @param {string} body */
export function resourceBlocks(body) {
  /** @type {Array<{ type: 'heading' | 'subheading' | 'paragraph', text: string } | { type: 'list', items: string[] } | { type: 'source', text: string, url: string }>} */
  const blocks = [];
  for (const line of body.split(/\r?\n/).map(line => line.trim()).filter(Boolean)) {
    if (line.startsWith('- ')) {
      const last = blocks.at(-1);
      if (last?.type === 'list') last.items.push(line.slice(2));
      else blocks.push({ type: 'list', items: [line.slice(2)] });
    } else if (line.startsWith('### ')) {
      blocks.push({ type: 'subheading', text: line.slice(4) });
    } else if (line.startsWith('## ')) {
      blocks.push({ type: 'heading', text: line.slice(3) });
    } else {
      const source = line.match(/^\[([^\]]+)\]\((https:\/\/[^\s<>()]+)\)$/);
      blocks.push(source
        ? { type: 'source', text: source[1], url: source[2] }
        : { type: 'paragraph', text: line });
    }
  }
  return blocks;
}

/** @param {{title: string, summary: string, body: string}} resource */
export function resourceDownload(resource) {
  const body = resourceBlocks(resource.body).map(block => {
    if (block.type === 'list') return block.items.map(item => `- ${item}`).join('\n');
    if (block.type === 'source') return `${block.text}\n${block.url}`;
    return block.text;
  }).join('\n\n');
  const file = [resource.title, resource.summary, body, 'Evolvelabx'].join('\n\n');
  const safeText = new TextDecoder().decode(new TextEncoder().encode(file));
  return `data:text/plain;charset=utf-8,${encodeURIComponent(safeText)}`;
}
