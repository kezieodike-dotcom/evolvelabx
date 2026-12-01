import type { DashboardPreviewData } from './CapabilityPreview';

type AppPreview = DashboardPreviewData & { tone: string; category: string };

export const appPreviews: Record<string, AppPreview | undefined> = {
  hotel: {
    tone: 'consulting', category: 'Hospitality',
    label: 'Hotel workspace', heading: 'Today at the front desk', detail: 'Bookings and housekeeping',
    metrics: [['Check-ins', '08'], ['Rooms ready', '12']],
    rows: [['204', 'Room check-in', 'Ready'], ['106', 'Housekeeping', 'In progress', true]],
  },
  school: {
    tone: 'software', category: 'Education',
    label: 'School workspace', heading: 'School office dashboard', detail: 'Attendance and admissions',
    metrics: [['Class registers', '18'], ['New applications', '06']],
    rows: [['JSS 1', 'Morning register', 'Submitted'], ['ADM-26', 'New admission', 'Review', true]],
  },
  organization: {
    tone: 'automation', category: 'Team operations',
    label: 'Staff workspace', heading: 'Requests and approvals', detail: 'Work from across your team',
    metrics: [['New requests', '09'], ['Approved this week', '21']],
    rows: [['REQ-25', 'Equipment request', 'Approved'], ['REQ-26', 'Travel request', 'Review', true]],
  },
  supermarket: {
    tone: 'training', category: 'Retail',
    label: 'Store workspace', heading: 'Store operations', detail: 'Checkout and stock across branches',
    metrics: [['Open tills', '04'], ['Stock alerts', '07']],
    rows: [['TILL 02', 'Daily sales', 'Synced'], ['SKU-31', 'Rice stock', 'Low stock', true]],
  },
  banking: {
    tone: 'software', category: 'Banking',
    label: 'Banking workspace', heading: 'Customer review queue', detail: 'Onboarding and approvals',
    metrics: [['New applications', '08'], ['Checks complete', '15']],
    rows: [['APP-42', 'Account request', 'Review', true], ['APP-39', 'Document check', 'Complete']],
  },
  'crypto-investment': {
    tone: 'automation', category: 'Crypto and investment',
    label: 'Investment workspace', heading: 'Portfolio reviews', detail: 'Reporting and internal approvals',
    metrics: [['Portfolios', '12'], ['Reports ready', '04']],
    rows: [['PF-08', 'Monthly report', 'Ready'], ['PF-12', 'Statement review', 'Pending', true]],
  },
  inventory: {
    tone: 'training', category: 'Inventory',
    label: 'Inventory workspace', heading: 'Stock across locations', detail: 'Transfers and reorder alerts',
    metrics: [['Locations', '03'], ['Items to reorder', '06']],
    rows: [['TR-18', 'Stock transfer', 'Received'], ['SKU-52', 'Packaging stock', 'Reorder', true]],
  },
  custom: {
    tone: 'consulting', category: 'Custom software',
    label: 'Custom workspace', heading: 'Your operations dashboard', detail: 'Requests, approvals, and reports',
    metrics: [['Open tasks', '06'], ['Tasks finished', '14']],
    rows: [['TASK-09', 'Customer request', 'Assigned'], ['TASK-12', 'Team approval', 'Pending', true]],
  },
};
