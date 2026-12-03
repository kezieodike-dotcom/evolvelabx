import type { publicApps } from '../siteContent';
import banking from '../assets/images/apps/banking.webp';
import crypto from '../assets/images/apps/crypto-investment.webp';
import shopping from '../assets/images/apps/shopping.webp';
import delivery from '../assets/images/apps/delivery.webp';
import marketplace from '../assets/images/apps/marketplace.webp';
import booking from '../assets/images/apps/booking.webp';
import inventory from '../assets/images/apps/inventory.webp';
import custom from '../assets/images/apps/custom.webp';

import school from '../assets/images/apps/school.webp';
import clinics from '../assets/images/apps/clinics.webp';
import learning from '../assets/images/apps/learning-platform.webp';
import fieldServices from '../assets/images/apps/field-services.webp';
import membership from '../assets/images/apps/associations.webp';

type AppPreview = { tone: string; image: string; alt: string; caption?: string };

const mockups = {
  banking: {
    tone: 'software', image: banking, alt: 'Banking app mockup showing a naira wallet, payment shortcuts, and recent transactions.',
  },
  'crypto-investment': {
    tone: 'automation', image: crypto, alt: 'Crypto app mockup showing a portfolio chart and a list of holdings.',
  },
  shopping: {
    tone: 'training', image: shopping, alt: 'Shopping app mockup showing a storefront with bags and other products.',
  },
  delivery: {
    tone: 'consulting', image: delivery, alt: 'Delivery app mockup showing a route map and an estimated arrival time.',
  },
  marketplace: {
    tone: 'automation', image: marketplace, alt: 'Marketplace app mockup showing products from independent sellers.',
  },
  booking: {
    tone: 'software', image: booking, alt: 'Booking app mockup showing a calendar and available appointment times.',
  },
  inventory: {
    tone: 'training', image: inventory, alt: 'Inventory app mockup showing a barcode scanner and stock counts.',
  },
  custom: {
    tone: 'consulting', image: custom, alt: 'Custom workflow app mockup showing open requests and pending approvals.',
  },
  'school': {
    tone: 'consulting', image: school,
    alt: 'School portal app mockup with a family overview and a published report showing subject marks.',
    caption: 'Family overview and term report',
  },
  'clinics': {
    tone: 'software', image: clinics,
    alt: 'Clinic app mockup showing an upcoming visit and the confirmed date and time after rescheduling.',
    caption: 'Upcoming visit and rescheduling confirmation',
  },
  'learning-platform': {
    tone: 'automation', image: learning,
    alt: 'Learning app mockup showing course progress and a submitted final exercise awaiting trainer review.',
    caption: 'Course progress and final exercise',
  },
  'field-services': {
    tone: 'training', image: fieldServices,
    alt: 'Field-service app mockup showing assigned repair visits and a completed job sheet ready for review.',
    caption: 'Assigned jobs and service report',
  },
  'associations': {
    tone: 'consulting', image: membership,
    alt: 'Membership app mockup showing a digital member pass and a confirmed dues renewal with its new expiry date.',
    caption: 'Member pass and renewal receipt',
  },
};

export function previewFor(app: ReturnType<typeof publicApps>[number]): AppPreview {
  return mockups[app.id];
}
