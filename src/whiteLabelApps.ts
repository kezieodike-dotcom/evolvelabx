import { Boxes, BriefcaseBusiness, CircleDollarSign, GraduationCap, Hotel, Landmark, ShoppingBasket, SlidersHorizontal } from 'lucide-react';

export const appsPath = '/apps';

export const whiteLabelApps = [
  { id: 'hotel', label: 'Hotels', title: 'Hotel management', Icon: Hotel, summary: 'Manage room bookings, check-in, housekeeping and guest requests from one place.' },
  { id: 'school', label: 'Schools', title: 'School management', Icon: GraduationCap, summary: 'Keep student records, attendance, fees and parent messages in one system.' },
  { id: 'organization', label: 'Organizations', title: 'Organization management', Icon: BriefcaseBusiness, summary: 'Give staff one place to submit requests, track approvals and see what needs attention.' },
  { id: 'supermarket', label: 'Supermarkets', title: 'Supermarket operations', Icon: ShoppingBasket, summary: 'Connect checkout, purchasing and stock records across stores.' },
  { id: 'banking', label: 'Banking', title: 'Banking operations', Icon: Landmark, summary: 'Support customer onboarding, staff approvals and reconciliation alongside your existing banking systems.' },
  { id: 'crypto-investment', label: 'Crypto & investment', title: 'Crypto & investment operations', Icon: CircleDollarSign, summary: 'Bring portfolio views, account reporting and internal approvals into a branded dashboard.' },
  { id: 'inventory', label: 'Inventory', title: 'Inventory management', Icon: Boxes, summary: 'See stock levels, transfers and reorder needs across warehouses or stores.' },
  { id: 'custom', label: 'Custom solutions', title: 'Custom solutions', Icon: SlidersHorizontal, summary: 'Build an app around your own workflows, forms, approvals and integrations.' },
];
