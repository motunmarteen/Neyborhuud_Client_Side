/**
 * The visitor's country as Vercel sees their connection (diaspora mode, owner 2026-12-03).
 * The app passes it to the API as X-NH-Country so a post written from abroad goes to the
 * person's home area in Nigeria. Private: never shown to other people.
 */
import { NextResponse, type NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET(req: NextRequest) {
  const raw = (req.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  return NextResponse.json({ country }, { headers: { 'Cache-Control': 'private, no-store' } });
}
