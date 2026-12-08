export const trainingPath = id => `/training/${id}`;
export const kidsCodingPath = trainingPath('coding-for-kids');
export const trainingSessionPath = slug => `/training-sessions/${slug}`;

export const trainingTracks = [
  {
    id: 'ai-for-everyday-work', title: 'AI for everyday work', tone: 'lavender',
    image: '/media/blog/automation.jpg',
    summary: 'Use AI to draft a reply, summarise a document and check the result against the source.',
    audience: 'Operations, communications and support staff who prepare documents or answer recurring questions.',
    prepare: 'Bring a public document or a fictional enquiry, plus an example of an answer your team would approve.',
    exercises: [
      'Draft a reply to a sample enquiry using only the supplied information.',
      'Trace each date, figure and commitment back to the source. Flag anything a colleague needs to confirm.',
      'Try the same instructions on an incomplete enquiry and decide when the task should go to a person.',
    ],
    takeaway: 'A reusable set of instructions and a review checklist for one routine task.',
  },
  {
    id: 'digital-productivity', title: 'Digital productivity', tone: 'mint',
    image: '/media/blog/website.jpg',
    summary: 'Turn a spreadsheet and shared documents into a weekly report that colleagues can update together.',
    audience: 'Team coordinators, administrators and managers who consolidate work across spreadsheets and shared files.',
    prepare: 'Bring a blank reporting template and a few fictional rows that reflect the information your team collects.',
    exercises: [
      'Clean up a sample tracker so dates, task owners and status values are consistent.',
      'Filter outstanding work and summarise it for a weekly check-in.',
      'Share the report with a colleague, check editing permissions and practise recovering an earlier version.',
    ],
    takeaway: 'A reusable team tracker and a short handover guide for the person preparing next week’s report.',
  },
  {
    id: 'systems-onboarding', title: 'Systems onboarding', tone: 'blue',
    image: '/media/blog/training.jpg',
    summary: 'Rehearse a complete handoff in your CRM or internal platform before staff start using it in daily work.',
    audience: 'Teams introducing a new system, and the supervisors who will support colleagues after launch.',
    prepare: 'Choose one common task. Arrange training accounts for the roles involved and prepare a fictional record.',
    exercises: [
      'Create a practice record using the information available to the first person in the workflow.',
      'Switch roles and follow the record through assignment, review and completion.',
      'Repeat with a missing field or returned request. Record how staff should correct it and whom to contact for help.',
    ],
    takeaway: 'A role-by-role walkthrough and a practice case supervisors can reuse when onboarding new staff.',
  },
];
