import { Boxes, CalendarCheck, CircleDollarSign, Landmark, ShoppingBag, SlidersHorizontal, Store, Truck, type LucideIcon } from 'lucide-react';
import { appPath, whiteLabelAppDetails } from '../shared/apps.mjs';

export type AppId = typeof whiteLabelAppDetails[number]['id'];

const icons: Record<AppId, LucideIcon> = {
  banking: Landmark,
  'crypto-investment': CircleDollarSign,
  shopping: ShoppingBag,
  delivery: Truck,
  marketplace: Store,
  booking: CalendarCheck,
  inventory: Boxes,
  custom: SlidersHorizontal,
};

export const whiteLabelApps = whiteLabelAppDetails.map(app => ({
  ...app,
  path: appPath(app.id),
  Icon: icons[app.id],
}));
