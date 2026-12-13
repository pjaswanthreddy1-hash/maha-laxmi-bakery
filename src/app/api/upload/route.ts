import { NextResponse } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { saveUploadedImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { dataUrl, name } = (await request.json()) as {
      dataUrl?: string;
      name?: string;
    };

    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Invalid image data' }, { status: 400 });
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: 'Unsupported image format (use JPG, PNG, or WebP)' }, { status: 400 });
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const base64 = match[2];

    // Guard against huge uploads (keep under ~2MB base64)
    if (base64.length > 2_800_000) {
      return NextResponse.json({ error: 'Image is too large. Please pick a smaller image.' }, { status: 413 });
    }

    const slug = (name || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'item';

    const filename = `${slug}-${Date.now()}.${ext}`;
    const url = await saveUploadedImage(filename, base64);
    return NextResponse.json({ ok: true, url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to upload image';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
