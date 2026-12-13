import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { getStorageStatus, readMenuData, writeMenuData } from '@/lib/storage';
import type { MenuData } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await readMenuData();
    const storage = getStorageStatus();
    return NextResponse.json(
      { ...data, _storage: storage },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load menu';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in again.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      data?: MenuData;
      commitMessage?: string;
    };

    if (!body.data || !Array.isArray(body.data.categories) || !Array.isArray(body.data.items)) {
      return NextResponse.json({ error: 'Invalid menu payload' }, { status: 400 });
    }

    await writeMenuData(body.data, body.commitMessage || 'Update menu via Admin Panel');
    const fresh = await readMenuData();
    return NextResponse.json({ ok: true, data: fresh });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save menu';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
