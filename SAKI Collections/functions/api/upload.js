import { verifySessionToken } from '../../lib/cf-auth.js';
import { getStorageStatus, putImageToCloud } from '../../lib/cf-storage.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

export async function onRequestPost({ request, env }) {
  const authorized = await verifySessionToken(request, env);
  if (!authorized) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const storage = getStorageStatus(env);
  if (!storage.cloudConnected) {
    return Response.json(
      {
        ok: false,
        error:
          'Cloudflare R2 bucket (PRODUCT_IMAGES) is not bound yet. Bind your "product-images" bucket as PRODUCT_IMAGES in Cloudflare Pages Settings -> Functions -> R2 bucket bindings.'
      },
      { status: 503 }
    );
  }

  const maxBytes = storage.r2Connected ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  const maxLabel = storage.r2Connected ? '10 MB' : '5 MB';

  try {
    const reqType = (request.headers.get('Content-Type') || '').toLowerCase();
    let bytes = null;
    let contentType = '';

    if (reqType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file.arrayBuffer !== 'function') {
        return Response.json({ ok: false, error: 'Missing image file' }, { status: 400 });
      }
      contentType = String(file.type || '').toLowerCase();
      if (!ALLOWED_TYPES.has(contentType)) {
        return Response.json({ ok: false, error: 'Unsupported image format. Use JPG, PNG, WebP, GIF, or AVIF.' }, { status: 400 });
      }
      if (file.size > maxBytes) {
        return Response.json({ ok: false, error: `Image must be under ${maxLabel}.` }, { status: 413 });
      }
      bytes = new Uint8Array(await file.arrayBuffer());
    } else {
      const { dataUrl } = await request.json();
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        return Response.json({ ok: false, error: 'Invalid image data' }, { status: 400 });
      }

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return Response.json({ ok: false, error: 'Malformed image encoding' }, { status: 400 });
      }

      contentType = match[1].toLowerCase();
      if (!ALLOWED_TYPES.has(contentType)) {
        return Response.json({ ok: false, error: 'Unsupported image format. Use JPG, PNG, WebP, GIF, or AVIF.' }, { status: 400 });
      }

      const binaryStr = atob(match[2]);
      if (binaryStr.length > maxBytes) {
        return Response.json({ ok: false, error: `Image must be under ${maxLabel}.` }, { status: 413 });
      }

      bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
    }

    const saved = await putImageToCloud(env, bytes, contentType);
    return Response.json({
      ok: true,
      id: saved.id,
      url: saved.url,
      storageMode: saved.target
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: (err && err.message) || 'Image upload failed' },
      { status: 500 }
    );
  }
}
