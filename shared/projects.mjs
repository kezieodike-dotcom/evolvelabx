// Public build types. These describe available project scopes and capabilities.
export const projectGroups = [
  { id: 'customer', title: 'Shops, stays and bookings' },
  { id: 'organization', title: 'Teams and organizations' },
  { id: 'operations', title: 'Stock, property and operations' },
  { id: 'finance', title: 'Finance and member services' },
];

export const hotelDepartmentPreviews = [
  { id: 'kitchen', title: 'Kitchen inventory', description: 'Track ingredients, check what’s running low, and log deliveries and waste.' },
  { id: 'finance', title: 'Finance department', description: 'Match payments to stays, review unpaid bills, and close out the day.' },
  { id: 'management', title: 'Manager overview', description: 'See occupancy, room revenue, arrivals, and open tasks from one dashboard.' },
];

export const schoolProjectPreviews = /** @type {const} */ ([
  { id: 'parent-portal', title: 'Parent portal', description: 'Parents can switch between their children, see each child’s published results and download report cards.' },
  { id: 'results', title: 'Results uploads', description: 'Teachers upload scores by class and subject, fix flagged rows, and send results for approval before parents can see them.' },
  { id: 'bursary', title: 'Bursary', description: 'Set term fees, record full or part payments, issue receipts, and see what each family still owes.' },
  { id: 'school-inventory', title: 'Inventory', description: 'Track books, uniforms, and lab supplies. Log stock received and issued, and see what needs to be reordered.' },
  { id: 'attendance', title: 'Attendance', description: 'Mark class registers, review absences and late arrivals, and share updates with families.' },
  { id: 'admissions', title: 'Admissions', description: 'Collect applications and uploaded documents, review missing items, and turn accepted applications into student records.' },
]);

export const organizationPriorities = /** @type {const} */ ([
  {
    id: 'search',
    title: 'Get found in search',
    description: 'Help people find you when they search for the services you offer and the places you serve.',
    features: [
      'Dedicated pages for your services and service areas',
      'Clear page titles, fast mobile pages, and indexing checks',
      'Google Search Console setup to track impressions and clicks',
    ],
  },
  {
    id: 'sales',
    title: 'Turn enquiries into sales',
    description: 'Make it easy to request a quote, book a call, or place an order. Give your sales team a clear next step for every lead.',
    features: [
      'Quote and booking forms connected to your CRM or sales pipeline',
      'A lead owner, deal stage, and follow-up reminder for each enquiry',
      'Reporting on which sources bring enquiries and won business',
    ],
  },
  {
    id: 'team',
    title: 'Give your team a clear next step',
    description: 'Keep sales, operations, and managers on the same page about who owns the work and what’s holding it up.',
    features: [
      'Shared tasks with owners, due dates, and status',
      'Approval queues and access based on each person’s role',
      'A manager view of overdue work and pending approvals',
    ],
  },
]);

/**
 * @param {string} id
 * @param {string} group
 * @param {string} title
 * @param {string} summary
 * @param {string} website
 * @param {string} workspace
 * @param {string} connections
 */
function project(id, group, title, summary, website, workspace, connections) {
  return { id, group, title, summary, website, workspace, connections, path: `/projects/${id}` };
}

export const projects = [
  project('hotel', 'customer', 'Hotels and resorts', 'Take room bookings and help the front desk manage each stay.',
    'Room pages, availability and direct booking for guests.', 'A booking desk for check-in, room changes and housekeeping.', 'Room rates, payment links and guest emails connected to the booking record.'),
  project('supermarket', 'customer', 'Supermarkets', 'Connect checkout, stock and sales across your stores.',
    'A product catalog with store locations and click-and-collect options.', 'Stock counts, purchasing and sales reports for each store.', 'Point-of-sale imports and stock alerts for items that need a reorder.'),
  project('online-store', 'customer', 'Online stores', 'Sell goods online and manage orders from one place.',
    'Product pages, a cart, checkout and an order status page.', 'Product editing, stock levels, order handling and returns.', 'Payment, shipping and order emails linked to the same order.'),
  project('restaurant', 'customer', 'Restaurants and cafés', 'Take table bookings and food orders from your own site.',
    'Menus, opening hours, table bookings and pickup orders.', 'A queue for new orders, booking changes and sold-out items.', 'Booking reminders, payment links and order updates for guests.'),
  project('events', 'customer', 'Events and venues', 'Sell tickets, check in guests and see who came.',
    'Event listings, ticket types and a guest booking form.', 'Ticket counts, guest lists and a check-in screen for staff.', 'Ticket emails, payment records and entry scans tied to each order.'),
  project('beauty-wellness', 'customer', 'Salons and wellness studios', 'Let people book a service with the right member of staff.',
    'Service prices, staff choices, open slots and deposits.', 'Team calendars, appointment notes and a cancellation list.', 'Booking reminders, deposit records and repeat visit follow-ups.'),

  project('school', 'organization', 'Schools and colleges', 'Manage admissions, results, attendance, fees and stock in one place.',
    'A school website for admissions and notices, with a private parent portal for report cards and fee balances.',
    'Class registers, score uploads and approvals, bursary records, and stock tools for the school office.',
    'Link student records to report cards, fee balances, and parent accounts so each team can work from the same records.'),
  project('organization', 'organization', 'Companies and organizations', 'Get found in search, turn more enquiries into sales, and give your team one place to manage the work.',
    'Search-friendly service pages with a clear path to request a quote, book a call, or place an order.',
    'A lead pipeline, shared tasks, and approval queues with owners, deadlines, and access by role.',
    'Connect your website, CRM, and reporting tools to see where enquiries come from and what happens next.'),
  project('nonprofit', 'organization', 'Nonprofits and charities', 'Take gifts, sign up volunteers and report on your work.',
    'Campaign pages, donation forms and volunteer signups.', 'Donor records, volunteer shifts and a place to track programme work.', 'Gift receipts, sign-up confirmations and figures for reports.'),
  project('clinics', 'organization', 'Clinics and health practices', 'Help patients make appointments and staff manage the schedule.',
    'Service information, clinic hours and appointment requests.', 'A staff appointment queue and access by role for booking records.', 'Appointment reminders and connections scoped around the clinic’s existing systems.'),
  project('learning-platform', 'organization', 'Training and learning platforms', 'Offer courses and see who has finished.',
    'Course pages, registration and a learner sign-in area.', 'Lesson editing, learner progress and course completion reports.', 'Welcome emails, payment records and course completion notices.'),
  project('associations', 'organization', 'Associations and member groups', 'Manage members, renewals and events online.',
    'Membership information, signups and a member sign-in area.', 'Member records, renewal status and event lists for admins.', 'Renewal reminders, dues records and event registration messages.'),

  project('inventory', 'operations', 'Inventory and warehouses', 'See what is in stock, what moved and what needs to be ordered.',
    'A portal for staff or suppliers to check stock or send requests.', 'Stock counts, transfers, purchase orders and location reports.', 'Barcode imports, sales records and stock alerts where needed.'),
  project('logistics', 'operations', 'Delivery and logistics', 'Take delivery requests and show where each order is.',
    'Pickup requests and a tracking page customers can share.', 'Driver runs, parcel status and proof-of-delivery records.', 'Customer messages, route data and delivery reports.'),
  project('property', 'operations', 'Property and real estate', 'List properties, book viewings and manage enquiries.',
    'Property listings, filters and viewing request forms.', 'Lead records, viewing schedules and updates to listing status.', 'Enquiry emails, calendar entries and reports for the property team.'),
  project('field-services', 'operations', 'Repairs and field services', 'Book jobs and send the right person to each site.',
    'Service information, quote requests and job booking.', 'Job assignment, site notes, job status and invoices.', 'Schedule changes, customer messages and payment records.'),
  project('manufacturing', 'operations', 'Manufacturers and wholesalers', 'Track orders, materials and progress from quote to dispatch.',
    'A product catalog and a place for trade buyers to request a quote.', 'Order queues, materials lists and dispatch updates.', 'Stock and purchasing records tied to the orders that use them.'),
  project('hospitality-groups', 'operations', 'Multi-location franchises', 'Keep each branch up to date and see how locations are doing.',
    'Location pages and contact forms that send requests to the right branch.', 'Branch permissions, local updates and reports for head office.', 'Shared product data, sales imports and reports by location.'),

  project('banking', 'finance', 'Banks and fintech teams', 'Give staff tools for onboarding, approvals and reconciliation.',
    'A customer portal for requests, document uploads and status updates.', 'Work queues for staff review, approvals and audit records.', 'Approved connections to existing banking systems and reconciliation reports.'),
  project('crypto-investment', 'finance', 'Crypto and investment teams', 'Give your team a clear view of portfolios, reports and approvals.',
    'A branded portal with account views and reports.', 'Role-based access, review queues and portfolio reporting.', 'Data imports from approved providers and exports for internal reporting.'),
  project('cooperatives', 'finance', 'Cooperatives and savings groups', 'Keep member records, track dues and share statements.',
    'Membership information, registration and a member sign-in area.', 'Member records, contribution tracking and statement review.', 'Contribution imports, member messages and report exports.'),
  project('insurance', 'finance', 'Insurance teams', 'Collect requests and help staff track them to a decision.',
    'Quote requests, document upload and a place to check request status.', 'A review queue with staff assignments and an activity log.', 'Document handoffs, status emails and data exports for approved systems.'),
  project('invoice-payments', 'finance', 'Invoicing and payment portals', 'Send invoices and see what has been paid.',
    'An invoice page where customers can review a bill and follow a payment link.', 'Invoice records, payment status and outstanding balances.', 'Payment-provider updates, receipts and reports for accounts teams.'),
  project('custom', 'operations', 'Custom projects', 'Tell us what you need and we’ll design the site and tools around it.',
    'Pages and forms that fit what your customers need to do.', 'A staff area built around your records, tasks and approvals.', 'Connections to the tools you already use, plus a plan for launch and handover.'),
];
