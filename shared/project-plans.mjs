export const projectContact = {
  email: 'nwosupaul3@gmail.com',
  phone: '+2348169400427',
};

/**
 * @typedef {object} ProjectPlan
 * @property {string} pitch
 * @property {string} heading
 * @property {string} pain
 * @property {[string, string][]} systems
 * @property {string} pilot
 * @property {string} measure
 * @property {string} prepare
 * @property {{ title: string, context: string, columns: string[], rows: string[][] }} screen
 */

/** @type {Record<string, ProjectPlan>} */
export const projectPlans = {
  hotel: {
    pitch: 'Take direct bookings, keep the front desk and housekeeping on the same room status, and give finance a clear record of what each guest paid.',
    heading: 'Know what’s booked, cleaned, and paid',
    pain: 'A booking arrives through a third party while reception is changing a room and housekeeping is working from an older list. The guest feels the delay, and finance has to piece together the bill later.',
    systems: [
      ['Direct bookings and reservations', 'Show room types, rates, and availability, collect a deposit where needed, and give guests a booking confirmation they can find again.'],
      ['Front desk and housekeeping', 'Manage check-ins, room moves, cleaning, maintenance holds, and guest requests from a shared room board.'],
      ['Kitchen, finance, and management', 'Track kitchen stock and waste, post charges to guest bills, reconcile payments, and give managers a view of occupancy, room revenue, and open issues.'],
    ],
    pilot: 'Start with one property and test a direct booking through deposit, check-in, room cleaning, and final receipt. Review the channel manager and room-rate rules before connecting them.',
    measure: 'Track the share of direct bookings, how long cleaned rooms take to become available, and unmatched guest payments.',
    prepare: 'Bring your room types, rate rules, a sample guest bill, and the names of your booking or property management tools.',
    screen: {
      title: 'Room readiness and guest folios', context: 'Front desk · Today',
      columns: ['Room', 'Booking', 'Next step', 'Status'],
      rows: [['204', 'Direct · 2 nights', 'Verify deposit', 'Arriving'], ['106', 'Checked out', 'Inspect after cleaning', 'In progress'], ['312', 'Walk-in · 1 night', 'Send final receipt', 'Paid'], ['408', 'Maintenance hold', 'Confirm repair', 'On hold']],
    },
  },
  supermarket: {
    pitch: 'Keep shelves stocked, catch price and stock mismatches sooner, and see what each branch sold without waiting for separate spreadsheets.',
    heading: 'Know what sold and what to reorder',
    pain: 'A supplier delivery gets recorded late, prices change at different times across tills, and a popular item sells out while another branch still has plenty.',
    systems: [
      ['Product, price, and checkout records', 'Keep product and barcode records, track promotions, and agree how tills and the existing point-of-sale system receive updates.'],
      ['Branch stock and purchasing', 'Receive deliveries, move stock between branches, count shelves, record damaged goods, and flag items below their reorder level.'],
      ['Sales and cash reporting', 'Compare branch sales, returns, and discounts. Match till totals and payment records during end-of-day close.'],
    ],
    pilot: 'Test a purchase, delivery, shelf count, sale, and return on one aisle across two tills before rolling out to more branches.',
    measure: 'Track stockouts, stock-count differences, and the time it takes each branch to close its tills.',
    prepare: 'Bring a sample product list with barcodes, a supplier invoice, and one branch’s sales or till export.',
    screen: {
      title: 'Branch stock and reorder desk', context: 'Operations · Central and West',
      columns: ['Product', 'Branch', 'On hand / minimum', 'Status'],
      rows: [['Long-grain rice · 5 kg', 'Central', '8 / 15', 'Reorder'], ['Cooking oil · 1 L', 'West', '19 / 12', 'In stock'], ['Laundry powder · 900 g', 'Central', '6 / 10', 'Transfer'], ['UHT milk · 1 L', 'West', '42 / 24', 'Received']],
    },
  },
  'online-store': {
    pitch: 'Make it easy to buy on a phone, keep stock and orders in sync, and give buyers clear updates from payment to delivery.',
    heading: 'Make the next purchase easier',
    pain: 'Buyers abandon checkout when shipping costs appear late or a payment fails. Your team then has to check stock, answer delivery messages, and handle returns across different tools.',
    systems: [
      ['Mobile storefront and checkout', 'Build searchable product pages with options, clear delivery costs, and a checkout that supports the payment methods you choose.'],
      ['Order and inventory management', 'Reserve available stock, create picking and dispatch queues, and give staff the right access to handle returns and refunds.'],
      ['Payment and delivery updates', 'Connect approved payment and courier services so buyers can see payment, delivery, and return progress using their order number.'],
    ],
    pilot: 'Test one mobile purchase, a failed-payment retry, a courier update, and a return before adding the full catalog.',
    measure: 'Watch checkout completion, on-time dispatch, and delivery enquiries per order.',
    prepare: 'Bring a few products with variants, your delivery zones and charges, and your payment and returns process.',
    screen: {
      title: 'Orders ready for fulfilment', context: 'Store desk · Orders',
      columns: ['Order', 'Delivery', 'Next step', 'Status'],
      rows: [['ORD-1042', 'Local courier', 'Print packing slip', 'Paid'], ['ORD-1043', 'Pickup', 'Confirm stock', 'In progress'], ['ORD-1044', 'Regional courier', 'Retry payment', 'Pending'], ['ORD-1038', 'Local courier', 'Check returned item', 'Review']],
    },
  },
  restaurant: {
    pitch: 'Take table bookings and pickup orders on your own site. Give the kitchen and front of house one clear view of what’s due next.',
    heading: 'Keep the kitchen, tables, and pickup queue in sync',
    pain: 'Staff answer the same menu questions during service, bookings overlap, and the kitchen has to read orders from messages, calls, and delivery tablets.',
    systems: [
      ['Menus, reservations, and pickup', 'Publish menus, show which items are sold out, take table reservations, and offer pickup times the kitchen can handle.'],
      ['Kitchen queue and table plan', 'Send orders with modifiers and preparation notes, track table availability, and update orders when a guest changes their mind.'],
      ['Payments and daily close', 'Record deposits or order payments, match totals to the till, and see which items drive sales or sell out early.'],
    ],
    pilot: 'Run one busy-service rehearsal from table booking and pickup order through kitchen prep, a sold-out item, and payment close.',
    measure: 'Track no-shows, time from order to ready, and orders that require manual correction.',
    prepare: 'Bring your menu, table sizes, service hours, pickup rules, and a sample till or kitchen ticket.',
    screen: {
      title: 'Live service board', context: 'Kitchen and front of house · Evening service',
      columns: ['Order / booking', 'Due', 'Next step', 'Status'],
      rows: [['Table 06 · 4 guests', '19:00', 'Confirm seating', 'Reserved'], ['Pickup P-38', '19:10', 'Pack and label', 'In progress'], ['Table 12 · Main course', '19:12', 'Send to pass', 'Ready'], ['Pickup P-39', '19:20', 'Confirm substitution', 'Review']],
    },
  },
  events: {
    pitch: 'Sell tickets on a branded event page, get guests through the door faster, and give sponsors a clear attendance report.',
    heading: 'Give guests a smoother way in',
    pain: 'Payments and guest names sit in separate lists. On event day, your team handles duplicate tickets, guest substitutions, and slow check-in while organisers still need a reliable headcount.',
    systems: [
      ['Event pages and ticket sales', 'Publish ticket tiers, capacity, schedules, and booking rules. Issue QR tickets and keep each ticket tied to its payment.'],
      ['Guest lists and check-in', 'Give door staff an attendee look-up, track scans across entrances, and route duplicates or transfers to a clear exception queue.'],
      ['Organiser and sponsor reports', 'Track sales, attendance, and ticket types. Export agreed figures and manage sponsor or VIP guest lists separately.'],
    ],
    pilot: 'Rehearse a ticket purchase, a guest-list change, a duplicate scan, and a check-in during weak connectivity at the venue.',
    measure: 'Track check-in time, ticket exceptions, and attendance by ticket type or session.',
    prepare: 'Bring ticket tiers and capacity, check-in points, your transfer policy, and a sample attendee or sponsor report.',
    screen: {
      title: 'Event check-in desk', context: 'Entrance A · Doors open',
      columns: ['Ticket', 'Type', 'Action', 'Status'],
      rows: [['T-1208', 'General', 'Open gate', 'Checked in'], ['T-1209', 'VIP', 'Send to VIP desk', 'Ready'], ['T-1213', 'General', 'Verify first scan', 'Duplicate'], ['T-1220', 'Sponsor guest', 'Check guest list', 'Review']],
    },
  },
  'beauty-wellness': {
    pitch: 'Fill your appointment book, collect deposits where needed, and keep staff calendars accurate as clients book or reschedule.',
    heading: 'Protect appointment time and bring clients back',
    pain: 'Bookings arrive in calls and messages while stylists have different hours and service lengths. A last-minute cancellation leaves a gap that could have gone to a client on the waitlist.',
    systems: [
      ['Service pages and booking', 'Show prices, service lengths, staff availability, and booking rules. Take deposits or collect booking preferences.'],
      ['Staff calendars and client records', 'Set working hours, breaks, buffers, and room or chair availability. Give staff access to the booking notes they need.'],
      ['Reminders and repeat visits', 'Send confirmations and reminders, offer a waitlist to fill open slots, and track rebookings and appointment income.'],
    ],
    pilot: 'Use one location and its busiest services. Test a booking, deposit, reschedule, waitlist offer, and staff handover.',
    measure: 'Track no-shows, filled calendar time, and how often clients book a return visit.',
    prepare: 'Bring your service list, appointment lengths, staff schedule, and cancellation or deposit policy.',
    screen: {
      title: 'Appointments and waitlist', context: 'Studio calendar · Saturday',
      columns: ['Time', 'Service', 'Assigned to', 'Status'],
      rows: [['09:00', 'Cut and style', 'Ada', 'Confirmed'], ['10:30', 'Braids', 'Kemi', 'Deposit paid'], ['12:00', 'Manicure', 'Ife', 'Waiting'], ['13:15', 'Consultation', 'Ada', 'Rescheduled']],
    },
  },
  school: {
    pitch: 'Give parents a place to see each child’s results and fees, while teachers and the school office manage uploads, attendance, and stock in one system.',
    heading: 'Connect the classroom, school office, and home',
    pain: 'Teachers submit scores in different files, the bursary checks payment screenshots, and parents call to ask for a report card or confirm a balance. Each team spends time checking a different record.',
    systems: [
      ['Admissions, registers, and results', 'Turn accepted applications into student records. Mark attendance, validate score imports, and approve report cards before publication.'],
      ['Parent accounts and bursary', 'Link families to the right children. Share published results, fee balances, receipts, and notices with the people who should see them.'],
      ['School stores and staff access', 'Track uniforms, textbooks, and lab supplies by location. Give teachers, the bursary, and stores staff access based on their roles.'],
    ],
    pilot: 'Pilot with one class for a term: enter attendance, import and approve results, record a part payment, and confirm what the linked parent can see.',
    measure: 'Track time to publish results, unresolved fee entries, and repeated requests for report cards or balances.',
    prepare: 'Bring a blank report-card template, a fee schedule, the staff roles, and a list of records you want to move.',
    screen: {
      title: 'Term results and parent access', context: 'School office · JSS 2 Blue',
      columns: ['Student', 'Results', 'Fee record', 'Next step'],
      rows: [['Amara Eze', 'Published', 'Paid', 'Visible to parent'], ['Kelechi Obi', 'Missing score', 'Part paid', 'Teacher review'], ['Oyinda Cole', 'Ready to approve', 'Paid', 'Approve results'], ['Zainab Musa', 'Draft', 'Fee due', 'Await scores']],
    },
  },
  organization: {
    pitch: 'Get found in search, follow every enquiry through to a sale, and give your team a clear owner and deadline for each job.',
    heading: 'Connect search, sales, and delivery',
    pain: 'Potential customers cannot find the right service page. Enquiries that do arrive sit in an inbox, and delivery staff are left to work out what was promised after the deal closes.',
    systems: [
      ['Service pages and search reporting', 'Build clear service and location pages, set up search reporting, and give readers a path to request a quote or book a call.'],
      ['Lead tracking and sales follow-up', 'Send enquiries to a CRM or shared pipeline, assign an owner, and record reminders, quotes, and won or lost deals.'],
      ['Team workspace and handover', 'Turn accepted quotes into tasks, approvals, and deadlines. Give managers a view of overdue work and blocked handovers.'],
    ],
    pilot: 'Choose one service. Test a visitor enquiry from the service page through sales follow-up, quote acceptance, and assignment to the delivery team.',
    measure: 'Track search visibility, enquiries by source, quote-to-sale conversion, and jobs handed over on time.',
    prepare: 'Bring your website, a sample quote, the tools you use for incoming leads, and one handover that regularly stalls.',
    screen: {
      title: 'Enquiry to delivery board', context: 'Sales and operations · This week',
      columns: ['Opportunity', 'Source', 'Owner', 'Next step'],
      rows: [['Office network refresh', 'Service page', 'Maya', 'Qualify lead'], ['Managed IT contract', 'Search enquiry', 'Tunde', 'Follow up'], ['Office relocation', 'Referral', 'Ada', 'Send quote'], ['Support renewal', 'Client portal', 'Maya', 'Assign delivery']],
    },
  },
  nonprofit: {
    pitch: 'Make it easier to give and volunteer, then pull together the records you need to show supporters where their help went.',
    heading: 'Spend less time compiling records for reports',
    pain: 'Donations, volunteer lists, and programme activity live in different spreadsheets. Staff have to match records by hand before they can thank donors or report back to a funder.',
    systems: [
      ['Campaigns, giving, and signups', 'Publish campaigns, record gifts through the channels you accept, and let volunteers select roles or dates.'],
      ['Donor and programme records', 'Track gift designations, acknowledgements, volunteer shifts, and activities by programme or location.'],
      ['Reports and data access', 'Agree which figures each funder needs, export totals by programme, and limit access to personal records based on staff roles.'],
    ],
    pilot: 'Pilot one campaign. Follow a gift through acknowledgement and allocation, record a volunteer shift, and check that totals match the funder’s report.',
    measure: 'Track time to acknowledge gifts, unfilled shifts, and time to assemble programme reports.',
    prepare: 'Bring one campaign, a sample gift record, a volunteer schedule, and a report you already send to supporters.',
    screen: {
      title: 'Campaign and programme activity', context: 'Programme office · Current campaigns',
      columns: ['Activity', 'Programme', 'Next step', 'Status'],
      rows: [['G-0281', 'Food distribution', 'Issue receipt', 'Recorded'], ['Shift V-19', 'School supplies', 'Confirm volunteers', '4 of 6 filled'], ['Report R-08', 'Learning access', 'Review totals', 'In progress'], ['G-0290', 'General fund', 'Confirm allocation', 'Review']],
    },
  },
  clinics: {
    pitch: 'Make appointments easier to arrange, give reception a clear schedule, and keep patient admin information visible to the right staff.',
    heading: 'Reduce the calls needed to manage a visit',
    pain: 'Reception has to confirm appointments by phone, repeat instructions, and shuffle a calendar when a practitioner is away. Patients may arrive at the wrong time or without the information they need.',
    systems: [
      ['Appointment requests and instructions', 'Give patients service information, appointment requests, clinic hours, and clear arrival instructions.'],
      ['Reception and practitioner schedules', 'Set availability by provider or room, handle rescheduling and waitlists, and give staff access appropriate to their roles.'],
      ['Reminders and admin integrations', 'Send reminders with agreed information and review which appointment details can connect to the systems the clinic already uses.'],
    ],
    pilot: 'Pilot one clinic schedule using sample records. Test a new request, reschedule, reminder, and access for reception and practitioners.',
    measure: 'Track missed appointments, time to confirm a request, and slots recovered through cancellations or the waitlist.',
    prepare: 'Bring one appointment schedule, appointment types and durations, and the name of the clinic system you use.',
    screen: {
      title: 'Reception appointment queue', context: 'Main clinic · Today',
      columns: ['Visit ref.', 'Slot', 'Desk action', 'Status'],
      rows: [['VIS-218', '08:30', 'Confirm arrival', 'Confirmed'], ['VIS-224', '09:00', 'Offer next slot', 'Reschedule'], ['VIS-229', '09:40', 'Send instructions', 'Requested'], ['VIS-230', '10:10', 'Check reminder', 'Confirmed']],
    },
  },
  'learning-platform': {
    pitch: 'Enroll learners, deliver courses, and show sponsors or managers who started, who finished, and who needs support.',
    heading: 'See where learners need help',
    pain: 'Registrations sit in a form, lessons are scattered across links, and trainers can only tell who finished by asking around. Learners who fall behind are easy to miss.',
    systems: [
      ['Course catalog and registration', 'Publish outlines, dates, fees, and prerequisites. Enroll learners individually or by cohort.'],
      ['Lessons, assessments, and certificates', 'Give instructors tools to release lessons, review submissions, track completion, and issue certificates under agreed rules.'],
      ['Cohort reporting and reminders', 'Show enrolment and progress by group, flag learners who need a check-in, and export the reports sponsors or managers need.'],
    ],
    pilot: 'Run one course with a small cohort. Enroll learners, release a lesson, mark an assessment, and verify completion reporting before scaling.',
    measure: 'Monitor enrolment-to-start and completion rates, submissions awaiting review, and learners who need follow-up.',
    prepare: 'Bring a course outline, a sample assessment, completion rules, and a learner report you want to produce.',
    screen: {
      title: 'Cohort progress dashboard', context: 'Digital skills · Cohort A',
      columns: ['Learner ref.', 'Progress', 'Assessment', 'Next step'],
      rows: [['L-041', '4 of 4 modules', 'Passed', 'Issue certificate'], ['L-042', '2 of 4 modules', 'Submitted', 'Review work'], ['L-043', '1 of 4 modules', 'Pending', 'Send reminder'], ['L-044', '4 of 4 modules', 'In review', 'Check results']],
    },
  },
  associations: {
    pitch: 'Make it easier for members to renew, register for events, and find their receipts without relying on the membership office for every request.',
    heading: 'Give members a reason to keep coming back',
    pain: 'Membership lists grow stale, renewals are chased by hand, and nobody knows whether event registrations came from active members or guests until the office checks.',
    systems: [
      ['Member portal and directory', 'Give members a private account for their details, benefits, and receipts. Publish a directory using the visibility choices you agree.'],
      ['Dues, renewals, and approvals', 'Track member categories, renewal dates, payment status, and approval queues. Send reminders before a membership expires.'],
      ['Events and chapter reporting', 'Take event bookings, apply member rates, and let chapter teams report on their members and attendance.'],
    ],
    pilot: 'Start with one membership category. Test a new application, renewal, receipt, and event registration using the correct member rate.',
    measure: 'Track renewals completed on time, overdue dues, and event participation among active members.',
    prepare: 'Bring membership categories, current dues and renewal rules, a sample member list, and an upcoming event.',
    screen: {
      title: 'Member renewals and events', context: 'Membership office · This month',
      columns: ['Member ref.', 'Category', 'Next step', 'Status'],
      rows: [['MEM-231', 'Professional', 'Send receipt', 'Renewed'], ['MEM-244', 'Student', 'Send reminder', 'Due soon'], ['MEM-258', 'Corporate', 'Review application', 'Pending'], ['MEM-263', 'Professional', 'Confirm event rate', 'Active']],
    },
  },
  inventory: {
    pitch: 'See what’s on hand by location, trace stock movements, and know what needs to be ordered before a job or sale gets held up.',
    heading: 'Trust your stock count when a customer is waiting',
    pain: 'The spreadsheet says stock is available, but the warehouse says it was moved, reserved, or issued. Staff lose time checking shelves and buyers reorder items they already have.',
    systems: [
      ['Item, location, and barcode records', 'Set up SKUs, units, locations, and barcode labels. Include lot or expiry tracking where the goods require it.'],
      ['Receiving, picking, and counts', 'Log receipts, transfers, issues, cycle counts, and adjustments with an accountable record of who made each change.'],
      ['Purchasing and stock reports', 'Flag low stock, approve replenishment requests, and connect agreed sales or accounting records so available and reserved stock stay clear.'],
    ],
    pilot: 'Choose a warehouse zone and test a purchase receipt, transfer, pick, and cycle count. Reconcile the results before moving more stock records.',
    measure: 'Track stock accuracy, unfilled picks, and the time it takes to find why a count changed.',
    prepare: 'Bring sample SKUs, units, storage locations, and a recent discrepancy or goods-received record.',
    screen: {
      title: 'Warehouse stock movements', context: 'Main warehouse · Zone B',
      columns: ['Reference', 'Item', 'Movement', 'Status'],
      rows: [['GRN-201', 'Pump seals', 'Received · 72', 'Posted'], ['TRF-088', 'Steel fittings', 'Transfer · 24', 'In transit'], ['PICK-652', 'Label rolls', 'Reserved · 8', 'Ready'], ['CNT-117', 'Valve kits', 'Count difference · 3', 'Review']],
    },
  },
  logistics: {
    pitch: 'Take delivery requests, assign pickups to drivers, and give customers a tracking link so they can see where their parcel is.',
    heading: 'Know who has the parcel and what happens next',
    pain: 'Dispatch spends the day chasing drivers for updates. Customers call about deliveries, and proof of delivery is scattered across photos and messages.',
    systems: [
      ['Delivery requests and tracking', 'Capture pickup and drop-off details, show the price or request a quote, and issue a shareable tracking reference.'],
      ['Dispatch and driver tools', 'Assign jobs by zone, record pickup and delivery events, and capture agreed proof of delivery or the reason a stop failed.'],
      ['Exceptions, service reporting, and billing', 'Flag delayed and failed deliveries, support reattempts, and match completed runs or cash collections to billing records.'],
    ],
    pilot: 'Run one route from pickup request to completed delivery and a failed stop. Check what the customer and dispatch can see at each step.',
    measure: 'Track deliveries made on time, proof-of-delivery coverage, and unresolved exceptions at close of day.',
    prepare: 'Bring a dispatch sheet, your delivery zones, customer tracking expectations, and examples of failed delivery reasons.',
    screen: {
      title: 'Dispatch run and exceptions', context: 'City routes · Afternoon run',
      columns: ['Parcel', 'Driver / route', 'Next action', 'Status'],
      rows: [['PKG-4208', 'Ada · Central', 'Confirm pickup', 'Assigned'], ['PKG-4211', 'Sam · West', 'Share tracking update', 'In transit'], ['PKG-4199', 'Ada · Central', 'Review proof', 'Delivered'], ['PKG-4202', 'Sam · West', 'Arrange reattempt', 'Failed stop']],
    },
  },
  property: {
    pitch: 'Publish listings your team can keep current, turn enquiries into viewings, and make sure every serious lead has an agent and a follow-up.',
    heading: 'Move from listing enquiry to booked viewing',
    pain: 'Old listings stay online, leads go to multiple agents, and viewings are arranged in separate chats. Buyers lose interest while your team checks what’s still available.',
    systems: [
      ['Searchable listings and property pages', 'Publish photos, prices, features, location details, and availability with filters by location and property type.'],
      ['Lead assignment and viewing calendars', 'Route enquiries to an agent, book viewing times, and capture what a buyer is looking for and what follow-up is due.'],
      ['Listing approvals and lead reports', 'Review changes before posting, update status across the site, and see which listings bring enquiries and completed viewings.'],
    ],
    pilot: 'Publish a small listing set, route an enquiry, book and reschedule a viewing, then mark a property unavailable and verify the public listing updates.',
    measure: 'Track enquiry response time, booked viewings, and published listings with stale availability.',
    prepare: 'Bring three sample listings, their status rules, your viewing process, and how agents currently receive leads.',
    screen: {
      title: 'Listings and viewing pipeline', context: 'Property team · This week',
      columns: ['Listing', 'Lead owner', 'Next step', 'Status'],
      rows: [['Ikeja · 2-bed flat', 'Ada', 'Confirm viewing', 'Viewing set'], ['Lekki · Office suite', 'Tunde', 'Reply to lead', 'New enquiry'], ['Yaba · Studio', 'Maya', 'Update public listing', 'Let agreed'], ['Ajah · Townhouse', 'Ada', 'Review listing photos', 'Draft']],
    },
  },
  'field-services': {
    pitch: 'Book jobs, send the right technician with the right information, and turn completed work into an invoice without waiting for paperwork.',
    heading: 'Get the right person and parts to each job',
    pain: 'A job comes in by phone with an incomplete address or fault description. A technician arrives without the right part, and someone later has to reconstruct what was done from photos and messages.',
    systems: [
      ['Service requests and quotes', 'Capture the issue, location, photos, and preferred time. Prepare quotes and confirm bookings with the customer.'],
      ['Dispatch and technician job cards', 'Assign jobs based on skills and availability, show parts and notes, and capture work done, photos, or sign-off from the field.'],
      ['Parts, invoices, and follow-ups', 'Record parts used, send agreed invoice details to accounts, and schedule warranty or maintenance follow-ups.'],
    ],
    pilot: 'Test a real job type from request to quote, technician assignment, parts used, sign-off, and invoicing.',
    measure: 'Track jobs completed on the first visit, time from request to assignment, and completed jobs awaiting invoices.',
    prepare: 'Bring a work order, a sample quote, your dispatch rules, and a list of parts technicians commonly need.',
    screen: {
      title: 'Job dispatch and closeout', context: 'Service desk · Today',
      columns: ['Job', 'Technician', 'Next action', 'Status'],
      rows: [['JOB-811 · Pump repair', 'Tunde', 'Check seal kit', 'Assigned'], ['JOB-815 · AC service', 'Ife', 'Confirm site access', 'En route'], ['JOB-797 · Installation', 'Ada', 'Send invoice details', 'Signed off'], ['JOB-820 · Leak check', 'Unassigned', 'Review fault photos', 'New']],
    },
  },
  manufacturing: {
    pitch: 'Keep quotes, materials, production, and dispatch connected so your team can see what it can promise and when an order will ship.',
    heading: 'Spot material and delivery delays before the customer does',
    pain: 'Sales promises a date based on old stock figures. Production discovers a shortage after an order is released, and dispatch does not know which finished batches belong to which customer.',
    systems: [
      ['Trade catalog and quote requests', 'Publish product information for trade buyers, collect quantities and specifications, and manage quote versions with agreed approvals.'],
      ['Work orders and material planning', 'Link orders to material requirements, reserve inputs, record production progress, and flag shortages or quality holds.'],
      ['Finished stock and dispatch', 'Record batches or serial numbers where needed, prepare dispatch documents, and share order and delivery status with sales and customers.'],
    ],
    pilot: 'Follow one product from quote through material allocation, a work order, quality release, and dispatch. Check stock balances at each handover.',
    measure: 'Track material shortages that delay jobs, on-time dispatch, and how long it takes to answer an order status request.',
    prepare: 'Bring one product specification, a materials list, a recent work order, and your dispatch paperwork.',
    screen: {
      title: 'Order-to-dispatch board', context: 'Production planning · Open orders',
      columns: ['Order', 'Product', 'Next step', 'Status'],
      rows: [['SO-481', 'Steel brackets', 'Allocate sheet stock', 'Review'], ['WO-214', 'Storage racks', 'Complete assembly', 'In production'], ['WO-219', 'Cable trays', 'Approve batch', 'Quality hold'], ['SO-476', 'Parts trays', 'Book collection', 'Ready to ship']],
    },
  },
  'hospitality-groups': {
    pitch: 'Give each branch tools it can use day to day and give head office a clear view of sales, stock, and standards across locations.',
    heading: 'Run each location locally and see the whole group',
    pain: 'Branches use different spreadsheets for sales, stock, and opening checks. Head office only discovers stock discrepancies, missed checks, or uneven performance after chasing each location.',
    systems: [
      ['Location pages and contact routing', 'Publish location details and route bookings, enquiries, or pickup requests to the right branch.'],
      ['Branch controls and day-to-day tools', 'Give local teams control of their stock, tasks, and exceptions within agreed pricing, product, and approval rules.'],
      ['Head-office reporting', 'Compare branch sales and stock movements, review operating checks, and identify locations that need follow-up.'],
    ],
    pilot: 'Start with two branches. Test a shared price change, a local stock request, a branch sales import, and a head-office review.',
    measure: 'Track branch reporting delays, unresolved stock issues, and completion of required opening or closing checks.',
    prepare: 'Bring the branch list, local and central staff roles, common reports, and one process that should work the same everywhere.',
    screen: {
      title: 'Branch performance and checks', context: 'Head office · Daily review',
      columns: ['Branch', 'Operations', 'Next action', 'Status'],
      rows: [['Central', 'Closing report submitted', 'Review cash variance', 'Review'], ['West', 'Stock count completed', 'Approve transfer', 'Pending'], ['North', 'Opening checks complete', 'Monitor peak queue', 'On track'], ['East', 'Sales file outstanding', 'Contact branch lead', 'Overdue']],
    },
  },
  banking: {
    pitch: 'Help customers submit requests and give operations teams clear review queues, approval records, and reconciliation views around the banking systems you already use.',
    heading: 'See where a request is waiting and who can move it',
    pain: 'Applications arrive through mixed channels, reviewers wait for missing documents, and operations has to assemble a separate record to explain who approved a change or why a payment did not match.',
    systems: [
      ['Customer requests and uploads', 'Collect the information your team approves, let customers check progress, and route missing-document requests back to the right customer.'],
      ['Review, approval, and audit trails', 'Assign cases by role, separate review and approval where required, and keep a record of decisions and status changes.'],
      ['Reconciliation and approved interfaces', 'Connect to authorised systems within an agreed scope. Flag unmatched records and export exception queues for operations.'],
    ],
    pilot: 'Use test data and one request type. Check intake, a missing-document correction, a two-step approval, and an exception report with your operations and security teams.',
    measure: 'Monitor approval turnaround, time spent chasing missing information, and unresolved reconciliation items.',
    prepare: 'Bring a sample request journey, the review and approval roles, and a list of systems your team can authorise for integration.',
    screen: {
      title: 'Application and exception review', context: 'Operations · Approval queue',
      columns: ['Reference', 'Type', 'Assigned to', 'Next action'],
      rows: [['REQ-602', 'Business onboarding', 'Intake', 'Check documents'], ['REQ-611', 'Account update', 'Reviewer', 'Review change'], ['REQ-618', 'Onboarding', 'Approver', 'Decision due'], ['REC-82', 'Unmatched record', 'Reconciliation', 'Check reference']],
    },
  },
  'crypto-investment': {
    pitch: 'Give investment teams and clients a clearer view of positions, statements, and approvals using data sources and permissions you choose.',
    heading: 'Explain what changed without rebuilding the report',
    pain: 'Balances, valuations, and activity come from different systems. Staff need to check stale data and resolve differences before they can publish a statement or respond to a client.',
    systems: [
      ['Private account and reporting portal', 'Show approved positions, statements, and data timestamps to the right clients. Keep the report history easy to find.'],
      ['Data imports and exception checks', 'Import from approved providers, check balances or valuations against source files, and show discrepancies or stale records for review.'],
      ['Approvals, access, and activity records', 'Use role-based access and documented approvals before publishing. Export records for the reviewers who need them.'],
    ],
    pilot: 'Use a sample portfolio and approved test data. Verify a dated position import, a discrepancy review, a statement approval, and client access.',
    measure: 'Track time to prepare statements, stale-data incidents, and unresolved reconciliation differences.',
    prepare: 'Bring a sample statement, approved data sources, valuation rules, and the roles that prepare or approve reports.',
    screen: {
      title: 'Portfolio report review', context: 'Reporting desk · Period close',
      columns: ['Account ref.', 'Data check', 'Owner', 'Next step'],
      rows: [['P-110', 'Sources matched', 'Reporting', 'Prepare statement'], ['P-112', 'Price feed stale', 'Data review', 'Verify timestamp'], ['P-119', 'Balance difference', 'Operations', 'Reconcile import'], ['P-125', 'Approved version', 'Client service', 'Publish report']],
    },
  },
  cooperatives: {
    pitch: 'Keep member contributions, dues, and statements in one record so members can check their balances and the treasurer can close the books.',
    heading: 'Give each contribution a clear member record',
    pain: 'Multiple payments arrive with incomplete references. Members call about their balances, and the treasurer has to match receipts to spreadsheets before sharing a statement.',
    systems: [
      ['Member sign-up and private records', 'Manage member details and access, update member categories, and let members read their own statements and receipts.'],
      ['Contribution records and reconciliation', 'Record dues and recurring contributions, import approved payment files, and flag unmatched or duplicate references for review.'],
      ['Treasurer approvals and reporting', 'Review adjustments, keep an audit record, and prepare summaries or statement exports for agreed periods.'],
    ],
    pilot: 'Test one member group through registration, a contribution import, a correction, and a statement that matches the treasurer’s totals.',
    measure: 'Track unmatched contributions, time to prepare statements, and member balance enquiries.',
    prepare: 'Bring a contribution schedule, sample member statements, and a payment file with the reference fields you receive.',
    screen: {
      title: 'Member contribution review', context: 'Treasurer desk · Monthly close',
      columns: ['Member', 'Record', 'Next step', 'Status'],
      rows: [['MEM-041', 'Monthly contribution', 'Issue receipt', 'Matched'], ['MEM-043', 'Dues outstanding', 'Send reminder', 'Due'], ['MEM-058', 'Transfer without ref.', 'Verify payer', 'Review'], ['MEM-060', 'Adjustment request', 'Approve change', 'Pending']],
    },
  },
  insurance: {
    pitch: 'Collect quote or claim requests with the right documents, keep applicants informed, and give handlers one queue through to a decision.',
    heading: 'Move requests forward with fewer document chases',
    pain: 'A request arrives with an incomplete document set, the handler and customer work from different status updates, and the next reviewer has to search through email to find the last decision.',
    systems: [
      ['Request pages and document uploads', 'Collect details for the quote or claim types you support, show which documents are needed, and give customers a case reference.'],
      ['Case assignment and review queues', 'Route cases by type, track missing items and response dates, and keep review decisions and handoffs on the same record.'],
      ['Status updates and system connections', 'Share approved status messages, match cases to existing policy or claims records where feasible, and export review reports.'],
    ],
    pilot: 'Test one case type with sample records. Submit it, request a missing document, assign a reviewer, and confirm the right customer can see the decision status.',
    measure: 'Track time to first review, cases waiting for documents, and requests that miss their response date.',
    prepare: 'Bring a sample request form, a required-document list, your handoff rules, and the system you use for policy or claim records.',
    screen: {
      title: 'Case intake and review', context: 'Case handlers · Open requests',
      columns: ['Case', 'Type', 'Next action', 'Status'],
      rows: [['INS-604', 'Quote request', 'Check uploaded ID', 'New'], ['INS-610', 'Claim', 'Request inspection note', 'Missing item'], ['INS-615', 'Claim', 'Assign reviewer', 'Ready'], ['INS-619', 'Policy update', 'Send status message', 'Approved']],
    },
  },
  'invoice-payments': {
    pitch: 'Give customers a clear way to pay an invoice and let your accounts team see balances, receipts, and unmatched payments without chasing screenshots.',
    heading: 'Know which invoices have been paid',
    pain: 'A customer pays by transfer but uses the wrong reference. Receipts are issued late, and accounts has to check multiple systems before sending an overdue reminder.',
    systems: [
      ['Invoice and payment pages', 'Let customers open an invoice, check the amount due, and follow an approved payment link or bank transfer instructions.'],
      ['Balances, receipts, and follow-up', 'Record full and part payments, issue receipts after confirmation, and show unpaid balances and due dates to accounts staff.'],
      ['Payment events and reconciliation', 'Match provider or bank records against invoices, flag duplicates and exceptions, and export agreed records to accounting.'],
    ],
    pilot: 'Test a payment link, a part payment, a wrong reference, and a receipt. Reconcile the invoice balance with the provider record.',
    measure: 'Watch time to match payments, outstanding invoices by age, and the number of receipt requests.',
    prepare: 'Bring a sample invoice and receipt, payment methods, part-payment rules, and a sample settlement report.',
    screen: {
      title: 'Invoice balances and payment matching', context: 'Accounts desk · Open items',
      columns: ['Invoice', 'Balance', 'Next action', 'Status'],
      rows: [['INV-441', 'NGN 0', 'Send receipt', 'Paid'], ['INV-442', 'NGN 32,000', 'Check part payment', 'Part paid'], ['INV-446', 'NGN 86,000', 'Send reminder', 'Overdue'], ['INV-448', 'NGN 14,000', 'Check transfer ref.', 'Review']],
    },
  },
  custom: {
    pitch: 'Bring us the workflow that slows your business down. We’ll map it with your team and build the smallest useful version you can test in real work.',
    heading: 'Start with one problem worth solving',
    pain: 'Your team copies the same information between tools, follows up in chat, and checks several records before it can make a decision. Buying another tool only helps if it fits the work people do.',
    systems: [
      ['Intake or customer portal', 'Design the pages and forms people need to start a request and see what happens next. Collect the details your team actually uses.'],
      ['Staff workspace and approvals', 'Build the queues, roles, and approvals around how your staff make decisions. Keep a usable history of work and handovers.'],
      ['Integrations and operating setup', 'Agree what data to move and which tools can connect. Plan hosting, staff access, backups, reporting, and ongoing support for the agreed scope.'],
    ],
    pilot: 'Pick one workflow and one team. Test the most common task, an exception, and a handover with the people who do the work before adding more scope.',
    measure: 'Agree a baseline for completion time, repeat data entry, or overdue work, then compare it after the pilot.',
    prepare: 'Bring an example request, the tools it passes through, and one recent instance where work got stuck.',
    screen: {
      title: 'Request and approvals workspace', context: 'Operations · Example workflow',
      columns: ['Request', 'Owner', 'Next step', 'Status'],
      rows: [['REQ-106', 'Intake', 'Check required details', 'New'], ['REQ-108', 'Operations', 'Review the estimate', 'In review'], ['REQ-110', 'Approver', 'Approve or return', 'Pending'], ['REQ-114', 'Delivery', 'Confirm completion', 'Assigned']],
    },
  },
};
