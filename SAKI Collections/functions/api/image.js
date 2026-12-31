import { getImageFromCloud, getStorageStatus } from '../../lib/cf-storage.js';

export async function onRequestGet({ request, env }) {
  const storage = getStorageStatus(env);
  if (!storage.cloudConnected) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const url = new URL(request.url);
  const id = (url.searchParams.get('id') || '').trim();
  if (!id || !/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?$/.test(id)) {
    return new Response('Invalid image id', { status: 400 });
  }

  const img = await getImageFromCloud(env, id);
  if (!img) {
    return new Response('Image not found', { status: 404 });
  }

  const headers = {
    'Content-Type': img.contentType || 'image/webp',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Access-Control-Allow-Origin': '*'
  };
  if (img.etag) {
    headers.ETag = img.etag;
  }

  return new Response(img.body, { headers });
}
