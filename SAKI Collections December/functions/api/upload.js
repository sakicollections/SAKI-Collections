import { verifySessionToken } from '../../lib/cf-auth.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export async function onRequestPost({ request, env }) {
  const authorized = await verifySessionToken(request, env);
  if (!authorized) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!env || !env.SAKI_KV) {
    return Response.json(
      { ok: false, error: 'Cloudflare KV (SAKI_KV) is not bound yet.' },
      { status: 503 }
    );
  }

  try {
    const { dataUrl } = await request.json();
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return Response.json({ ok: false, error: 'Invalid image data' }, { status: 400 });
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return Response.json({ ok: false, error: 'Malformed image encoding' }, { status: 400 });
    }

    const contentType = match[1].toLowerCase();
    if (!ALLOWED_TYPES.has(contentType)) {
      return Response.json({ ok: false, error: 'Unsupported image format. Use JPG, PNG, or WebP.' }, { status: 400 });
    }

    const binaryStr = atob(match[2]);
    if (binaryStr.length > 5 * 1024 * 1024) {
      return Response.json({ ok: false, error: 'Image must be under 5 MB.' }, { status: 413 });
    }

    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const id = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
    await env.SAKI_KV.put(`img:${id}`, bytes.buffer, {
      metadata: { contentType }
    });

    return Response.json({ ok: true, id, url: `/api/image?id=${encodeURIComponent(id)}` });
  } catch {
    return Response.json({ ok: false, error: 'Image upload failed' }, { status: 500 });
  }
}
