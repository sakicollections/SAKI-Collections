export async function onRequestGet({ request, env }) {
  if (!env || !env.SAKI_KV) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const url = new URL(request.url);
  const id = (url.searchParams.get('id') || '').trim();
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return new Response('Invalid image id', { status: 400 });
  }

  const { value, metadata } = await env.SAKI_KV.getWithMetadata(`img:${id}`, 'arrayBuffer');
  if (!value) {
    return new Response('Image not found', { status: 404 });
  }

  return new Response(value, {
    headers: {
      'Content-Type': (metadata && metadata.contentType) || 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  });
}
