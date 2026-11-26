import startup from './assets/images/programs/startup.webp';
import ai from './assets/images/programs/ai.webp';
import top100 from './assets/images/programs/top100.webp';
import hotel from './assets/images/programs/hotel.webp';
import top10 from './assets/images/programs/top10.webp';

export const programs = [
  {
    id: 'startup-launchpad',
    title: 'Startup Launchpad',
    type: 'Cohort',
    tone: 'mint',
    cadence: 'Twice a year',
    summary: 'From an early idea to a tested prototype.',
    image: startup,
    detail: 'A cohort for early-stage founders to test a customer problem, prototype a solution and leave with a practical plan for their next round of validation.',
  },
  {
    id: 'applied-ai-lab',
    title: 'Applied AI Lab',
    type: 'Workshop',
    tone: 'lavender',
    cadence: 'Weekly',
    summary: 'Hands-on sessions for building useful AI workflows.',
    image: ai,
    detail: 'Each session starts with one everyday task. Participants prototype a workflow, test where it fails and decide what still needs a person to review it.',
  },
  {
    id: 'top-100-startups',
    title: 'Top 100 Startups Making Impact',
    type: 'Showcase',
    tone: 'mint',
    cadence: 'Annual',
    summary: 'A showcase of startups tackling meaningful problems.',
    image: top100,
    detail: 'A proposed call for nominations followed by founder profiles. A published review process would look at the problem, the people served and the evidence of impact.',
  },
  {
    id: 'hotel-impact-report',
    title: 'Hotel Impact Report',
    type: 'Research project',
    tone: 'peach',
    cadence: 'Annual',
    summary: 'An industry review of how hotels use technology.',
    image: hotel,
    detail: 'A proposed report based on interviews and survey responses from hotel operators. It would cover reservations, guest service, staff workflows and barriers to adopting new systems.',
  },
  {
    id: 'top-10-tools',
    title: 'Top 10 Tools in Practice',
    type: 'Roundup',
    tone: 'blue',
    cadence: 'Quarterly',
    summary: 'A shortlist of tools for common business workflows.',
    image: top10,
    detail: 'Each edition would focus on one business need, such as inventory, reporting or team collaboration, and compare the tools by fit, cost and effort to adopt.',
  },
];
