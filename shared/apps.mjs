export const appsPath = '/apps';
export const appPath = id => `${appsPath}/${id}`;

export const whiteLabelAppDetails = /** @type {const} */ ([
  {
    id: 'banking', label: 'Fintech', title: 'Fintech and banking apps',
    summary: 'Give customers a place to open an account, send money, and track payments from their phones.',
    features: [
      ['Account onboarding', 'Guide customers through sign-up, identity checks, and application updates.'],
      ['Wallets and payments', 'Show balances, let customers send money through your payment provider, and share receipts.'],
      ['Transaction history', 'Help customers search activity and get alerts when a payment status changes.'],
    ],
  },
  {
    id: 'crypto-investment', label: 'Crypto', title: 'Crypto and investing apps',
    summary: 'Help users follow their holdings, watch markets, and review account activity on the go.',
    features: [
      ['Portfolio overview', 'Display holdings and activity using data from the providers you connect.'],
      ['Watchlists and alerts', 'Let users track assets and set their own price alerts.'],
      ['Account activity', 'Give customers a clear view of their transaction history and account updates.'],
    ],
  },
  {
    id: 'shopping', label: 'Shopping', title: 'Shopping apps',
    summary: 'Give customers a branded place to browse products, pay, and track orders.',
    features: [
      ['Browse and save', 'Help shoppers find products with search, filters, and saved items.'],
      ['Mobile checkout', 'Let customers choose delivery or pickup and pay through your provider.'],
      ['Order updates', 'Show receipts, shipping status, and support options in the app.'],
    ],
  },
  {
    id: 'delivery', label: 'Delivery', title: 'Delivery apps',
    summary: 'Connect customers, dispatchers, and drivers from pickup to drop-off.',
    features: [
      ['Pickup requests', 'Collect addresses, delivery instructions, and preferred pickup times.'],
      ['Track a delivery', 'Show customers when a driver picks up or delivers an order.'],
      ['Driver tools', 'Show stop lists and let drivers log delivery notes or proof of delivery.'],
    ],
  },
  {
    id: 'marketplace', label: 'Marketplaces', title: 'Marketplace apps',
    summary: 'Bring buyers and sellers together to list, discover, and buy products or services.',
    features: [
      ['Seller profiles', 'Give sellers a place to manage listings, prices, and availability.'],
      ['Product discovery', 'Let buyers search listings, save favorites, and review seller details.'],
      ['Sales and orders', 'Track orders and support payments and payouts through your provider.'],
    ],
  },
  {
    id: 'booking', label: 'Bookings', title: 'Booking apps',
    summary: 'Help customers find an open time, book a service, and manage their appointments.',
    features: [
      ['Real-time availability', 'Show open slots by service, location, or member of staff.'],
      ['Booking changes', 'Let customers confirm, reschedule, or cancel from their phones.'],
      ['Reminders and deposits', 'Send reminders and collect deposits through your payment provider when needed.'],
    ],
  },
  {
    id: 'inventory', label: 'Inventory', title: 'Inventory scanner apps',
    summary: 'Let staff scan items, count stock, and log transfers from the shop floor or warehouse.',
    features: [
      ['Scan barcodes', 'Find an item with the phone camera and see its current location and stock count.'],
      ['Count and transfer stock', 'Record stock checks and moves while your team works away from a desk.'],
      ['Reorder alerts', 'Bring low-stock items to staff attention when counts cross your threshold.'],
    ],
  },
  {
    id: 'custom', label: 'Custom apps', title: 'Custom mobile apps',
    summary: 'Build a mobile app around the tasks your customers or team need to do.',
    features: [
      ['Screens around your workflow', 'Start with the main tasks, then map the screens and roles they need.'],
      ['Connect existing tools', 'Plan connections to your systems so people can use the app alongside their current tools.'],
      ['Plan for launch', 'Agree on the first version, test it with real users, and plan distribution and support.'],
    ],
  },
]);
