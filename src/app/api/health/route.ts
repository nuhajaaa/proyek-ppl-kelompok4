import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const { count: servicesCount, error } = await supabase
      .from('services')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    if (error) {
      return NextResponse.json(
        { ok: false, supabase: 'error', message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      supabase: 'connected',
      active_services: servicesCount ?? 0,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, supabase: 'error', message: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
