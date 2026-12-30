import { getRedis } from './redis';

export type SavedClient = {
  /** Identificador único del cliente: el RUT de la empresa, sin puntos y con guión (ej. "76543210-K"). */
  rut: string;
  razonSocial: string;
  giro: string;
  contacto: string;
  telefono: string;
  correo: string;
  direccion: string;
  comunaId: number;
  comunaName: string;
  region: string;
  updatedAt: string;
};

const CLIENTS_KEY = 'brr:clients';

/** Quita puntos y espacios, mantiene el guión. "76.543.210-K" -> "76543210-K". */
export function normalizeRut(rut: string): string {
  return rut.replace(/\./g, '').replace(/\s+/g, '').toUpperCase();
}

function requireClientsRedis() {
  const redis = getRedis();
  if (!redis) throw new Error('El almacenamiento de clientes no está configurado en el servidor.');
  return redis;
}

export async function listClients(): Promise<SavedClient[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = await redis.hgetall<Record<string, SavedClient>>(CLIENTS_KEY);
  if (!all) return [];
  return Object.values(all).sort((a, b) => a.razonSocial.localeCompare(b.razonSocial, 'es'));
}

export async function getClient(rut: string): Promise<SavedClient | null> {
  const redis = getRedis();
  if (!redis) return null;
  const key = normalizeRut(rut);
  if (!key) return null;
  const client = await redis.hget<SavedClient>(CLIENTS_KEY, key);
  return client ?? null;
}

export type SaveClientInput = Omit<SavedClient, 'updatedAt' | 'rut'> & { rut: string };

/** Crea o actualiza un cliente guardado, identificado por su RUT. Sin RUT no se guarda (no hay con qué volver a encontrarlo). */
export async function saveClient(input: SaveClientInput): Promise<SavedClient | null> {
  const rut = normalizeRut(input.rut);
  if (!rut) return null;

  const client: SavedClient = { ...input, rut, updatedAt: new Date().toISOString() };
  await requireClientsRedis().hset(CLIENTS_KEY, { [rut]: client });
  return client;
}
