import { blogPresentation } from '../shared/blog.mjs';
import type { Content } from './content';

type ClientReview = { text: string; name: string; role: string };

// These reviews and their portraits are fictional. The review card labels them as samples.
const sampleReviews: Record<string, ClientReview> = {
  hotel: {
    name: 'Tomi Alade', role: 'Hotel operations manager',
    text: 'At check-in, the front desk can see which rooms are ready and what guests have already paid. We can answer those questions without calling housekeeping or finance.',
  },
  supermarket: {
    name: 'Ade Okorie', role: 'Supermarket manager',
    text: 'When stock runs low, I can see which store needs more and which one has some to spare. That gives us a chance to move stock before we order more.',
  },
  'online-store': {
    name: 'Kemi Dare', role: 'Online store owner',
    text: 'If a customer asks about an order, we can find the payment, delivery status, and any return on one page. It’s much easier to give them an answer.',
  },
  restaurant: {
    name: 'Tayo Balogun', role: 'Restaurant owner',
    text: 'On a busy Friday, the host can check table bookings while the kitchen sees new pickup orders. Both teams know what’s coming without calling across the room.',
  },
  events: {
    name: 'Ayo Mensah', role: 'Event producer',
    text: 'Our door team can scan a ticket and check the guest list right away. I can see how check-in is going while I’m setting up backstage.',
  },
  'beauty-wellness': {
    name: 'Amara Kalu', role: 'Salon manager',
    text: 'Clients choose a service, pick a stylist, and book an open slot. When a slot frees up, our team can see it right away and offer it to someone else.',
  },
  school: {
    name: 'Dami Ojo', role: 'School administrator',
    text: 'When a parent calls, our office can find the application, payment record, or attendance note without asking someone to pull a file.',
  },
  organization: {
    name: 'Tobi Adeyemi', role: 'Business operations lead',
    text: 'Requests come in with the details we need. I can tell who has each request and whether it’s ready to approve without asking the whole team in chat.',
  },
  nonprofit: {
    name: 'Nneka Orji', role: 'Nonprofit program lead',
    text: 'Before an event I can check who signed up to help. When a donor later asks for a receipt, we can find the gift without going through old messages.',
  },
  clinics: {
    name: 'Ife Akin', role: 'Clinic practice manager',
    text: 'The front desk can see new appointment requests and update the schedule in the same place. When a slot changes, staff know which patient to contact.',
  },
  'learning-platform': {
    name: 'Fola Hassan', role: 'Training program manager',
    text: 'I can see who started each lesson and who still needs a reminder. When a client asks how their team is doing, I can share a progress report.',
  },
  associations: {
    name: 'Sam Eze', role: 'Membership coordinator',
    text: 'I can see whose dues are up to date before I send a reminder. When we plan an event, the same member list helps us check registrations.',
  },
  inventory: {
    name: 'Bisi Sani', role: 'Warehouse supervisor',
    text: 'When a transfer comes in, I can check what was sent and what actually arrived. If the numbers differ, our team has a record to check.',
  },
  logistics: {
    name: 'Dele Musa', role: 'Dispatch manager',
    text: 'I can see which driver has each parcel and whether it has been delivered. Customers can check the same status from the tracking page.',
  },
  property: {
    name: 'Zuri Cole', role: 'Property manager',
    text: 'Viewing requests arrive with the right listing and contact details. When someone books a time, anyone on the team can see who’s showing the property.',
  },
  'field-services': {
    name: 'Alex Obi', role: 'Field service coordinator',
    text: 'When I send a technician out, the job already has the address and site notes. I can check the status without calling them while they’re working.',
  },
  manufacturing: {
    name: 'Tolu Adebayo', role: 'Production manager',
    text: 'When a buyer asks when an order will ship, we can check materials, production, and dispatch together. It’s easier to see what’s still holding it up.',
  },
  'hospitality-groups': {
    name: 'Reni Bello', role: 'Franchise operations lead',
    text: 'Each branch can update its own hours and local details. At head office, I can compare branch sales without asking every manager for a spreadsheet.',
  },
  banking: {
    name: 'Seyi Oke', role: 'Fintech operations manager',
    text: 'When a customer uploads a missing document, our team can see which application it belongs to and who needs to review it next.',
  },
  'crypto-investment': {
    name: 'Nuru Danjuma', role: 'Investment operations lead',
    text: 'Our weekly review starts with the same portfolio figures. We can see when the data was updated and export the figures we need for our reports.',
  },
  cooperatives: {
    name: 'Kele Nwosu', role: 'Cooperative administrator',
    text: 'When a member asks about a contribution, we can pull up their statement and check the payment. That makes it easier to explain their balance.',
  },
  insurance: {
    name: 'Remi Yusuf', role: 'Insurance service manager',
    text: 'We can see which requests are missing a document, which ones are ready to review, and who last spoke with the customer.',
  },
  'invoice-payments': {
    name: 'Jules Okafor', role: 'Accounts manager',
    text: 'Customers can open their invoice and find the payment link themselves. I can check what’s still unpaid before sending a reminder.',
  },
  custom: {
    name: 'Niki Lawson', role: 'Project lead',
    text: 'We started with the form our customers used most. Once those requests reached the right people, we knew exactly what to build for our staff next.',
  },
};

export function projectClientReview(id: string) {
  const key = Object.hasOwn(sampleReviews, id) ? id : 'custom';
  return { ...sampleReviews[key], portrait: `/media/project-reviews/${key}.webp` };
}

type Question = { question: string; answer: string };

const hotelQuestions: Question[] = [
  {
    question: 'Can guests book rooms on our own website?',
    answer: 'Yes. We can build room pages and a direct booking flow with availability, rates and confirmation messages. If you use a booking engine or channel manager, we’ll review how to connect it.',
  },
  {
    question: 'Can the kitchen, front desk and finance team have different views?',
    answer: 'Yes. Each team can have its own tools and permissions. For example, kitchen staff can track stock, the front desk can manage stays, and finance can review payments and balances. Managers can have an overview across departments.',
  },
];

const schoolQuestions: Question[] = [
  {
    question: 'Can parents see results for each child?',
    answer: 'Yes. A parent can switch between the children linked to their account. Each child has a separate record with the results the school has published and a downloadable report card.',
  },
  {
    question: 'Can teachers upload scores from a spreadsheet?',
    answer: 'Yes. We can set up a class and subject template, flag missing or duplicate entries, and let authorised staff approve results before publishing them to parents.',
  },
];

const organizationQuestions: Question[] = [
  {
    question: 'How will we know if people are finding us in search?',
    answer: 'We can set up Google Search Console to track search position, impressions, and clicks. With website and CRM tracking in place, you can also see which pages bring enquiries and which leads turn into sales.',
  },
  {
    question: 'How can we keep sales leads from slipping through?',
    answer: 'We can send each website enquiry into your CRM or sales pipeline, assign an owner, and give that person a follow-up deadline. Sales managers can see which leads are waiting for a reply or a quote.',
  },
];

const commonQuestions: Question[] = [
  {
    question: 'Can we keep the tools and records we already use?',
    answer: 'We’ll review what you use today, check which tools can connect, and look at what can be imported. We’ll agree on what to keep and test a sample of your records before moving the rest.',
  },
  {
    question: 'Can we start with one part of the project?',
    answer: 'Yes. We can agree on what your team needs first and plan the remaining work in stages. The proposal will cover scope, cost and timing for the work you choose.',
  },
  {
    question: 'Will you help our staff get started?',
    answer: 'We can include staff training, handover notes and ongoing support in the proposal. We’ll agree on what your team needs before launch.',
  },
];

const projectSpecificQuestions: Partial<Record<string, Question[]>> = {
  hotel: hotelQuestions,
  school: schoolQuestions,
  organization: organizationQuestions,
};

export function projectQuestions(id: string, workspace: string) {
  const featured = projectSpecificQuestions[id] ?? [{ question: 'What could our staff use it for?', answer: workspace }];
  return [...featured, ...commonQuestions];
}

export function projectResources(path: string, group: string, posts: Content[]) {
  const direct = posts.find(post => blogPresentation(post.slug).related?.path === path);
  const essentials = ['blog-website-first', 'blog-team-training', 'blog-ai-workflow'];
  const preferred = group === 'operations'
    ? ['supermarket-inventory-management', 'blog-ai-workflow', 'blog-team-training']
    : group === 'finance' ? ['blog-team-training', 'blog-ai-workflow', 'blog-website-first'] : essentials;
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const slugs = new Set([...(direct ? [direct.slug] : []), ...preferred, ...posts.map(post => post.slug)]);
  return Array.from(slugs).flatMap(slug => bySlug.get(slug) ?? []).slice(0, 3);
}
