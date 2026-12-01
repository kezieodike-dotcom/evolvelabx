function article(slug, title, summary, topic, photo, related, sections) {
  return {
    slug, title, summary, kind: 'blog', topic, photo, related,
    body: sections.map(([heading, paragraph]) => `## ${heading}\n${paragraph}`).join('\n'),
  };
}

export const blogPosts = [
  article('blog-website-first', 'Small business website checklist for mobile visitors',
    'Find the first website fixes worth making, from broken contact forms to confusing checkout steps.',
    'Websites', 'website', { path: '/services/websites', label: 'Explore website and e-commerce services' }, [
      ['Start with one task visitors need to finish', 'Open your website on a phone and try an important task from start to finish. That could be sending an enquiry, booking a visit, or buying an item. Start on the page a customer normally shares or finds in search. Record the point where the next step gets hard to find.'],
      ['Test the details that send people away', 'Check that prices, locations, opening hours and contact choices agree across the site. Tap phone links, submit a test form and try a checkout with missing information. The page should explain what went wrong and let the visitor fix it without starting over.'],
      ['Fix the biggest obstacle first', 'A store with a broken checkout benefits more from fixing payment errors than from changing its homepage colors. A service business may need a clear enquiry button and an answer to what happens next. Pick the issue that stops the most important task.'],
      ['Run the same test after the change', 'Ask someone unfamiliar with the site to do the task on their phone. Compare where they get stuck, whether they finish and what questions they ask. Keep a short record of the changes so you know what to check next time.'],
    ]),
  article('blog-ai-workflow', 'How to use AI in a small business workflow',
    'Choose one repeat task for AI, test it against real examples, and keep a person in charge of the result.',
    'AI workflows', 'automation', { path: '/services/automation', label: 'Explore AI workflow services' }, [
      ['Pick a task you can describe in a few lines', 'Start with work such as sorting support requests, pulling dates from supplier emails, or drafting a reply from a set of approved answers. Write down the input, what a good result looks like and who checks mistakes today.'],
      ['Build a small set of examples', 'Take a sample of common cases and a few unusual ones. Remove personal information before sharing the examples with a tool. Ask someone who knows the work to label the right answer, then compare those answers with the AI results.'],
      ['Plan for the cases the tool gets wrong', 'Send uncertain results to a review queue. Keep decisions about payments, access or important customer changes with a person. Give that reviewer enough of the original request to check the result quickly.'],
      ['Measure the full cost of the new step', 'Compare time spent doing the task by hand with time spent running, reviewing and correcting the new workflow. Watch for repeated mistakes. Expand only when the team sees a benefit and knows how to pause or undo the automation.'],
    ]),
  article('blog-team-training', 'How to train staff on new business software',
    'Plan software training around real tasks, with practice records and a follow-up after launch.',
    'Training', 'training', { path: '/solutions', label: 'Explore training for your team' }, [
      ['Give each role a task it already knows', 'A stock clerk can record a delivery. A manager can approve a request. A support agent can find a customer record. Pick a few tasks that matter in the first week and make those the focus of the session.'],
      ['Set up a safe place to practice', 'Use a test account and sample records. Let each person do the task from start to finish, then give them a case with something missing. That shows whether people know where to get help when the normal steps fail.'],
      ['Leave clear steps and a name to ask', 'Write one short guide for each common task, using the same labels people see on screen. Name the person or team to contact for access problems, missing data or process questions.'],
      ['Check what happens after launch', 'Ask what slowed people down when they used the tool for real work. Review common help requests and repeat the steps that still cause errors. Sometimes changing the tool or the process helps more than another lesson.'],
    ]),
  article('hotel-direct-booking-website', 'Hotel direct booking website checklist',
    'Plan the room pages, booking steps, and front desk handoffs a direct booking website needs.',
    'Hotels', 'hotel', { path: '/projects/hotel', label: 'Explore hotel and resort software' }, [
      ['Give guests the details they need to choose a room', 'Include current room photos, bed types, guest limits and what comes with the room. Show important details such as check-in times and cancellation terms where guests can find them before they book.'],
      ['Keep the booking steps short', 'Ask for dates and number of guests first. Show availability and the full price before collecting payment details. Test the booking on a phone and make sure guests receive a clear confirmation with a reference they can share.'],
      ['Agree what the front desk needs to see', 'Decide where new bookings, special requests and payment updates should appear. If you already use a property management system, check which data it can share and how room availability stays current.'],
      ['Test changes as well as new bookings', 'Practice a date change, cancellation and failed payment. Check whether the guest, front desk and booking records all receive the same update. A clear handoff matters as much as a smooth first booking.'],
    ]),
  article('school-management-software-checklist', 'School management software checklist for administrators',
    'Choose the right starting features for admissions, attendance, school fees, and parent updates.',
    'Schools', 'school', { path: '/projects/school', label: 'Explore school and college software' }, [
      ['Start with your busiest school office task', 'Map a task like admissions, attendance records, fee updates or notices to parents. Find out who enters the information, who checks it and where staff look for it later. Choose one workflow that needs the most help.'],
      ['Give each role the access it needs', 'Teachers, office staff, finance teams and parents do different work. Decide what each role should see and change. Try realistic examples with test records, such as a parent checking a notice or a teacher correcting attendance.'],
      ['List what needs to carry over', 'Check current student lists, fee records and contact details for duplicates or missing information. Decide what should move into the new system and what staff should keep in a separate archive.'],
      ['Plan the first term with the new tool', 'Start with a small group, show staff how to use the new screens, and set a clear place for questions. Keep a simple way to check missing entries and review it during the first weeks.'],
    ]),
  article('supermarket-inventory-management', 'Supermarket inventory management checklist',
    'Connect checkout, stock counts, and reorders with clear rules for each store.',
    'Retail', 'retail', { path: '/projects/supermarket', label: 'Explore software for supermarkets' }, [
      ['Use one record for each product', 'Agree on product codes, names and units before connecting tills and stock records. A case, a pack and a single item can change stock in different ways. Make those rules clear before staff start counting or selling.'],
      ['Track the stock changes a sale cannot explain', 'Record deliveries, returns, transfers, damage and count corrections. Decide who can change a stock record and what reason they need to give. Include each location so transfers do not look like extra stock.'],
      ['Make reorders easy to act on', 'Start with fast-moving items. Set a low-stock point and give purchasing staff a clear list of products to review. Ask what happens if suppliers take longer than expected or a location has more stock than it needs.'],
      ['Compare records with real counts', 'Count a sample on the shelf and in the stockroom, then compare it with the system. Check whether differences come from missed transfers, incorrect product units, or sales that did not sync. Fix the process that caused the gap.'],
    ]),
];

export const blogPath = slug => `/blog/${slug}`;

export function blogPresentation(slug) {
  const post = blogPosts.find(item => item.slug === slug);
  return {
    topic: post?.topic,
    photo: `/media/blog/${post?.photo ?? 'website'}.jpg`,
    related: post?.related,
  };
}

/** @param {string} body @returns {Array<{ tag: 'h2' | 'h3' | 'p', text: string }>} */
export function articleBlocks(body) {
  return body.split(/\r?\n/).filter(line => line.trim()).map(line => {
    if (line.startsWith('### ')) return { tag: 'h3', text: line.slice(4) };
    if (line.startsWith('## ')) return { tag: 'h2', text: line.slice(3) };
    return { tag: 'p', text: line };
  });
}

export function mergeBlogPosts(overrides) {
  const bySlug = new Map(overrides.map(post => [post.slug, post]));
  const bundled = blogPosts.flatMap(post => {
    const override = bySlug.get(post.slug);
    return override?.status === 'archived' ? [] : [override?.status === 'published' ? { ...post, ...override } : post];
  });
  return [...overrides.filter(post => post.status === 'published' && !blogPosts.some(base => base.slug === post.slug)), ...bundled];
}
