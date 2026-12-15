// Comunas y regiones derivadas de las zonas de despacho de L&G Solutions (ver lib/shipping-zones.ts).
import { shippingZones, regions as zoneRegions, getZonesByRegion } from './shipping-zones';

export type Commune = { id: number; name: string; region: string };

export const communes: Commune[] = shippingZones.map((z) => ({
  id: z.id,
  name: z.comuna,
  region: z.region,
}));

export const regions: string[] = zoneRegions;

export function getCommunesByRegion(region: string): Commune[] {
  return getZonesByRegion(region).map((z) => ({ id: z.id, name: z.comuna, region: z.region }));
}
