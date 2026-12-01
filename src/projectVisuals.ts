import { BriefcaseBusiness, Building2, CalendarDays, CircleDollarSign, ClipboardList, Code, Factory, GraduationCap, HandCoins, HeartHandshake, Hotel, Landmark, Package, Receipt, Scissors, ShieldCheck, ShoppingBag, ShoppingBasket, Stethoscope, Store, Truck, Users, Utensils, Wrench, type LucideIcon } from 'lucide-react';
import shopPhoto from './assets/images/industries/retail.webp';
import teamPhoto from './assets/images/industries/corporate.webp';
import charityPhoto from './assets/images/industries/nonprofits.webp';
import schoolPhoto from './assets/images/industries/education.webp';
import warehousePhoto from './assets/images/projects/warehouse.webp';
import restaurantPhoto from './assets/images/projects/restaurant.webp';
import salonPhoto from './assets/images/projects/salon.webp';
import propertyPhoto from './assets/images/projects/property.webp';
import eventsPhoto from './assets/images/projects/events.webp';
import clinicPhoto from './assets/images/projects/clinic.webp';
import financePhoto from './assets/images/projects/finance.webp';
import investmentPhoto from './assets/images/projects/investment.webp';
import repairsPhoto from './assets/images/projects/repairs.webp';
import { images } from './media';

export const projectIcons: Record<string, LucideIcon> = {
  hotel: Hotel, supermarket: ShoppingBasket, 'online-store': ShoppingBag, restaurant: Utensils,
  events: CalendarDays, 'beauty-wellness': Scissors, school: GraduationCap, organization: BriefcaseBusiness,
  nonprofit: HeartHandshake, clinics: Stethoscope, 'learning-platform': ClipboardList, associations: Users,
  inventory: Package, logistics: Truck, property: Building2, 'field-services': Wrench, manufacturing: Factory,
  'hospitality-groups': Store, banking: Landmark, 'crypto-investment': CircleDollarSign, cooperatives: HandCoins,
  insurance: ShieldCheck, 'invoice-payments': Receipt, custom: Code,
};

type ProjectPhoto = { src: string; credit?: { by: string; url: string } };

function unsplash(src: string, by: string, slug: string): ProjectPhoto {
  return { src, credit: { by, url: `https://unsplash.com/photos/${slug}` } };
}

const retail = unsplash(shopPhoto, 'Tyler Davis', 'racks-of-womens-clothing-displayed-in-a-boutique-O8lxsc1RwCQ');
const office = unsplash(teamPhoto, 'Cherrydeck', 'people-collaborating-in-modern-office-workspace-UpsEF48wAgk');
const nonprofit = unsplash(charityPhoto, 'Joel Muniz', 'people-packing-food-in-plastic-bags-qvzjG2pF4bE');
const classroom = unsplash(schoolPhoto, 'Quilia', 'students-in-classroom-with-teacher-presenting-zFSo6bnZJTw');
const warehouse = unsplash(warehousePhoto, 'Russ Murray', 'a-warehouse-is-filled-with-shelves-and-boxes-M7G_m5XJ-go');
const events = unsplash(eventsPhoto, 'Carlos Gil', 'diverse-audience-attentively-listening-at-a-conference-event-CvG2lnWbm8s');
const finance = unsplash(financePhoto, 'Neil Fernandez', 'laptop-and-phone-displaying-financial-data-_rAKDw1Fd54');

export const projectPhotos: Record<string, ProjectPhoto> = {
  hotel: { src: images.hospitality },
  supermarket: { src: images.commerce },
  'online-store': retail,
  restaurant: unsplash(restaurantPhoto, 'Unsplash', 'cozy-cafe-interior-with-leather-chairs-and-round-tables-ngkGVEqRKW8'),
  events,
  'beauty-wellness': unsplash(salonPhoto, 'Barney Goodman', 'an-empty-barbershop-interior-with-several-chairs-and-mirrors-AXurvQTtO3Y'),
  school: classroom,
  organization: office,
  nonprofit,
  clinics: unsplash(clinicPhoto, 'Szabolcs Antal', 'empty-hospital-hallway-with-rows-of-chairs-TcFOSqNi8T0'),
  'learning-platform': classroom,
  associations: events,
  inventory: warehouse,
  logistics: warehouse,
  property: unsplash(propertyPhoto, 'Maximilian Bungart', 'exterior-of-a-modern-apartment-building-with-balconies-1iGG6k4Ci4E'),
  'field-services': unsplash(repairsPhoto, 'Unsplash', 'workshop-tools-are-scattered-on-a-work-table-f0T-eGanP_4'),
  manufacturing: warehouse,
  'hospitality-groups': { src: images.hospitality },
  banking: finance,
  'crypto-investment': unsplash(investmentPhoto, 'Mehedi Hasan', 'people-working-on-laptops-with-financial-charts-at-night-T1snPsRIvfk'),
  cooperatives: office,
  insurance: finance,
  'invoice-payments': finance,
  custom: { src: images.software },
};

// Short, silent excerpts of Pexels footage. Related project types share a scene.
export const projectHeroClips = {
  hotel: '/media/software/hotel-hero.mp4',
  retail: '/media/software/project-heroes/retail.mp4', // Pexels 10901926
  restaurant: '/media/software/project-heroes/restaurant.mp4', // Pexels 8626269
  events: '/media/software/project-heroes/events.mp4', // Pexels 8716877
  salon: '/media/software/project-heroes/salon.mp4', // Pexels 8830247
  school: '/media/software/project-heroes/school.mp4', // Pexels 8342240
  business: '/media/software/project-heroes/business.mp4',
  nonprofit: '/media/software/project-heroes/nonprofit.mp4', // Pexels 6893988
  clinic: '/media/software/project-heroes/clinic.mp4', // Pexels 8413527
  warehouse: '/media/software/project-heroes/warehouse.mp4', // Pexels 4281405
  property: '/media/software/project-heroes/property.mp4', // Pexels 7347753
  workshop: '/media/software/project-heroes/workshop.mp4', // Pexels 29731533
  finance: '/media/software/project-heroes/finance.mp4',
};

export const projectHeroScenes: Record<string, keyof typeof projectHeroClips> = {
  hotel: 'hotel', supermarket: 'retail', 'online-store': 'retail', restaurant: 'restaurant',
  events: 'events', 'beauty-wellness': 'salon', school: 'school', organization: 'business',
  nonprofit: 'nonprofit', clinics: 'clinic', 'learning-platform': 'school', associations: 'events',
  inventory: 'warehouse', logistics: 'warehouse', property: 'property', 'field-services': 'workshop',
  manufacturing: 'workshop', 'hospitality-groups': 'retail', banking: 'finance', 'crypto-investment': 'finance',
  cooperatives: 'finance', insurance: 'business', 'invoice-payments': 'finance', custom: 'business',
};
