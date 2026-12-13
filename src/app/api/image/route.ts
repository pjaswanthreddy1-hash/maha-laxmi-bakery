import { NextResponse } from 'next/server';
import { readUploadedImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const file = searchParams.get('file');
  if (!file) {
    return NextResponse.json({ error: 'Missing file parameter' }, { status: 400 });
  }

  const found = await readUploadedImage(file);
  if (!found) {
    return NextResponse.json({ error: 'Image not found' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(found.buffer), {
    headers: {
      'Content-Type': found.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
