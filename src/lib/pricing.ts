import { PROPERTY_TIERS, SERVICE_ADDONS, SERVICES_CATALOG } from '../data/catalog';
import type { PropertyTier, ServiceItem } from '../types/booking';

/** Service price scaled by sofa size, rounded to the nearest ₹10. */
export function scaledServicePrice(service: Pick<ServiceItem, 'basePrice'>, tier: Pick<PropertyTier, 'multiplier'>): number {
  return Math.round((service.basePrice * tier.multiplier) / 10) * 10;
}

export interface Quote {
  services: Array<{ id: string; name: string; price: number }>;
  addOns: Array<{ id: string; name: string; price: number }>;
  servicesTotal: number;
  addOnsTotal: number;
  total: number;
}

/**
 * Compute a quote from ids. Unknown ids are ignored, so callers that need
 * strictness (the server) must validate ids first.
 */
export function computeQuote(serviceIds: string[], tierId: string, addOnIds: string[]): Quote {
  const tier = PROPERTY_TIERS.find((t) => t.id === tierId) ?? PROPERTY_TIERS[0];
  const services = SERVICES_CATALOG.filter((s) => serviceIds.includes(s.id)).map((s) => ({
    id: s.id,
    name: s.name,
    price: scaledServicePrice(s, tier),
  }));
  const addOns = SERVICE_ADDONS.filter((a) => addOnIds.includes(a.id)).map((a) => ({
    id: a.id,
    name: a.name,
    price: a.price,
  }));
  const servicesTotal = services.reduce((sum, s) => sum + s.price, 0);
  const addOnsTotal = addOns.reduce((sum, a) => sum + a.price, 0);
  return { services, addOns, servicesTotal, addOnsTotal, total: servicesTotal + addOnsTotal };
}

/** Allowed tip presets; the server also accepts any whole amount up to MAX_TIP. */
export const TIP_OPTIONS = [0, 50, 100, 200];
export const MAX_TIP = 5000;
