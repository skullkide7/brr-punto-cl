import type { NextRequest } from 'next/server';

/** URL pública del sitio para los retornos de Flow. SITE_URL la fija; si no, se usa la del request. */
export function getSiteUrl(request: NextRequest): string {
  return (process.env.SITE_URL ?? request.nextUrl.origin).replace(/\/$/, '');
}
