import { NextResponse } from 'next/server';
import { createCheckoutChallenge } from '@/lib/checkout-guard';

export const dynamic = 'force-dynamic';

export async function GET() {
  const challenge = createCheckoutChallenge();
  return NextResponse.json(challenge, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
