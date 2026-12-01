import { Boxes, BriefcaseBusiness, CircleDollarSign, GraduationCap, Hotel, Landmark, ShoppingBasket, SlidersHorizontal } from 'lucide-react';
import { whiteLabelAppDetails } from '../shared/apps.mjs';

export const appsPath = '/apps';
const icons = { 'hotel': Hotel, 'school': GraduationCap, 'organization': BriefcaseBusiness, 'supermarket': ShoppingBasket, 'banking': Landmark, 'crypto-investment': CircleDollarSign, 'inventory': Boxes, 'custom': SlidersHorizontal };

export const whiteLabelApps = whiteLabelAppDetails.map(app => ({ ...app, Icon: icons[app.id as keyof typeof icons] ?? SlidersHorizontal }));
