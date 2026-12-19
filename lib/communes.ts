// Comunas y regiones derivadas de las zonas de despacho de L&G Solutions (ver lib/shipping-zones.ts).
import { shippingZones, regions as zoneRegions, getZonesByRegion } from './shipping-zones';

export type Commune = { id: number; name: string; region: string };

export const communes: Commune[] = shippingZones.map((z) => ({
  id: z.id,
  name: z.comuna,
  region: z.region,
}));

/** Regiones de Chile de norte a sur. */
const REGIONS_NORTH_TO_SOUTH = [
  'Arica y Parinacota',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Coquimbo',
  'Valparaíso',
  'Metropolitana',
  "O'Higgins",
  'Maule',
  'Ñuble',
  'Biobío',
  'Araucanía',
  'Los Ríos',
  'Los Lagos',
  'Aysén',
  'Magallanes',
];

function northToSouthIndex(region: string): number {
  const i = REGIONS_NORTH_TO_SOUTH.indexOf(region);
  return i === -1 ? REGIONS_NORTH_TO_SOUTH.length : i; // una región no listada queda al final
}

export const regions: string[] = [...zoneRegions].sort((a, b) => northToSouthIndex(a) - northToSouthIndex(b));

// Orden alfabético en español: ignora tildes y pone la Ñ después de la N.
const spanish = new Intl.Collator('es', { sensitivity: 'base' });

export function getCommunesByRegion(region: string): Commune[] {
  return getZonesByRegion(region)
    .map((z) => ({ id: z.id, name: z.comuna, region: z.region }))
    .sort((a, b) => spanish.compare(a.name, b.name));
}
