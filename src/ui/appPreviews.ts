import type { AppId } from '../whiteLabelApps';
import banking from '../assets/images/apps/banking.webp';
import crypto from '../assets/images/apps/crypto-investment.webp';
import shopping from '../assets/images/apps/shopping.webp';
import delivery from '../assets/images/apps/delivery.webp';
import marketplace from '../assets/images/apps/marketplace.webp';
import booking from '../assets/images/apps/booking.webp';
import inventory from '../assets/images/apps/inventory.webp';
import custom from '../assets/images/apps/custom.webp';

type AppPreview = { tone: string; image: string; alt: string };

export const appPreviews: Record<AppId, AppPreview> = {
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
};
