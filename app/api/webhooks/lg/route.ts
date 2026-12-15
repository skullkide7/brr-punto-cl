import { NextRequest, NextResponse } from 'next/server';
import { verifyLgWebhookSignature } from '@/lib/lg-client';
import { getRedis } from '@/lib/redis';

const EVENTS_KEY = 'brr:lg-webhook-events';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-lg-firma');

  if (!verifyLgWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ ok: false, error: 'Firma inválida.' }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
  }

  const redis = getRedis();
  if (redis) {
    await redis.lpush(EVENTS_KEY, JSON.stringify({ receivedAt: new Date().toISOString(), ...payload }));
    await redis.ltrim(EVENTS_KEY, 0, 999);
  }

  return NextResponse.json({ ok: true });
}
