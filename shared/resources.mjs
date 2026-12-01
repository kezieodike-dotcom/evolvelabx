export const resourcesPath = '/resources';
export const resourcePath = slug => `${resourcesPath}/${slug}`;
export const resourceLibraryIntro = 'Free checklists and templates to plan your next steps, launch your site, and make work easier for your team.';

const entries = [
  {
    slug: 'founder-startup-checklist',
    title: 'Founder’s startup checklist',
    summary: 'Test your idea with real customers and plan what to do in your first month.',
    body: `## Pick one problem to solve
- Write down who you help and what they struggle with.
- Talk to five people who face that problem. Ask what they tried, what it cost, and what still gets in the way.
- Look for a problem several people describe in their own words.
## Try a small offer
- Write one sentence that explains what you do, who it helps, and what it costs.
- Offer a short trial, a demo, or a paid pilot to a few people.
- Track who books or pays. Ask the others what held them back.
## Set up the basics
- Pick a name and check that the website address is available.
- Put up one page that explains your offer and gives people a way to reach you.
- List your costs, set a spending limit, and record every payment.
## Make a 30-day plan
- Pick one result to track, such as three paid pilots.
- Write down who will do each task and when it is due.
- Review progress each week and decide what to keep, change, or drop.`,
  },
  {
    slug: 'website-launch-checklist',
    title: 'Website launch checklist',
    summary: 'Check your pages, forms, and handover before your site goes live.',
    body: `## Review each page
- Check that prices, hours, contact details, and links are correct.
- Read every page on a phone and try the main action with one hand.
- Give each important page a clear title and a short search description.
## Test the actions that matter
- Submit each form. Check what the visitor sees and where the message lands.
- If you sell online, run a test sale and refund before turning on live payments.
- Browse with a keyboard and check that images that carry meaning have alt text.
## Run the final checks
- Confirm your domain opens securely and links point to the live site.
- Keep a backup of the old site and redirect any pages that moved.
- Name the person who owns updates, renewals, and backups.
## Check again after launch
- Repeat the contact or checkout test on the live site.
- Review broken links and form errors in the first week.
- Write down fixes and assign a person and date to each one.`,
  },
  {
    slug: 'software-project-brief',
    title: 'Software project brief',
    summary: 'Tell a developer what you need, what comes first, and how you’ll know it works.',
    body: `Copy this template, fill in each section, and share it with your team before asking for a quote.
## The problem
- Who has the problem? ___
- What are they trying to do, and where do they get stuck? ___
- How do they do it today? ___
## The first version
- What are the three tasks it must handle? ___
- Which tools or records must it connect to? ___
- What can wait until a later release? ___
## The handover
- Who owns the budget, and who will approve the work? ___
- What are the budget range and target launch date? ___
- Who needs access, training, or a copy of the project files? ___
## How we’ll test it
- Name a real task a user should be able to finish. ___
- Describe what success looks like and how you will measure it. ___
- Decide who will test the work before launch. ___`,
  },
  {
    slug: 'ai-workflow-worksheet',
    title: 'AI workflow worksheet',
    summary: 'Choose one repeat task, decide where people should check the work, and plan a small trial.',
    body: `## Choose a task
- What starts the task, and who owns it? ___
- How often does it happen, and how long does it take today? ___
- Which steps follow fixed rules, and which steps need judgment? ___
## Set the rules for the trial
- Write down what AI can draft, sort, or suggest. ___
- List the information that must stay out of the tool. ___
- Decide who checks the output before it is sent or saved. ___
## Test with examples
- Try ten old examples without sensitive data, including cases that went wrong.
- Compare the tool’s output with work your team has already checked.
- Record time saved, errors, and edits people still have to make.
## Decide what to do next
- Pick a result that would make the trial worth keeping. ___
- Decide when to pause the tool and return to manual work. ___
- Set a date to check the results with the team. ___`,
  },
  {
    slug: 'customer-interview-guide',
    title: 'Customer interview guide',
    summary: 'Ask better questions before you build and turn what you hear into a first test.',
    body: `## Before the call
- Write down one thing you want to learn.
- Invite people who have faced the problem recently.
- Ask for permission before you record or share notes.
## Questions to ask
- Tell me about the last time you had to do this.
- What steps did you take? Where did you get stuck?
- What tools did you try, and what did they cost?
- What did you do when those tools fell short?
- Who else helps pick or pay for a tool like this?
## After the call
- Record facts and short quotes separately from your guesses.
- Compare notes across calls. Look for a problem people already spend time or money on.
- Pick one small test and decide what result would make you keep going.`,
  },
];

export const starterResources = entries.map(entry => ({ ...entry, kind: /** @type {const} */ ('resource') }));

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
  /** @type {Array<{ type: 'heading' | 'subheading' | 'paragraph', text: string } | { type: 'list', items: string[] }>} */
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
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  return blocks;
}

/** @param {{title: string, summary: string, body: string}} resource */
export function resourceDownload(resource) {
  const body = resourceBlocks(resource.body).map(block => block.type === 'list'
    ? block.items.map(item => `- ${item}`).join('\n')
    : block.text).join('\n\n');
  const file = [resource.title, resource.summary, body, 'Evolvelabx'].join('\n\n');
  const safeText = new TextDecoder().decode(new TextEncoder().encode(file));
  return `data:text/plain;charset=utf-8,${encodeURIComponent(safeText)}`;
}
