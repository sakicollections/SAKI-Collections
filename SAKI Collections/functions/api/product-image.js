/* Cloudflare Pages Function: Serves a product's primary image over HTTP
   so WhatsApp / Instagram link previews (og:image) show the actual product photo
   even when stored as a base64 data URI in catalog.json or Cloudflare KV. */

function getDefaultFallbackImage(collection) {
  switch (collection) {
    case 'Sarees':
      return '/assets/images/saree-silk1.jpg';
    case 'Rakhi':
      return '/assets/images/rakhi.jpg';
    case 'Celebrations':
      return '/assets/images/celebrations.jpg';
    case 'Kids & Toys':
      return '/assets/images/kids-toys.jpg';
    default:
      return '/assets/images/bridal.jpg';
  }
}

function getPrimaryImage(product) {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    const first = product.images.find((u) => typeof u === 'string' && u.trim());
    if (first) return first.trim();
  }
  if (typeof product?.image === 'string' && product.image.trim()) {
    return product.image.trim();
  }
  return '';
}

async function loadProductById(id, requestUrl, env) {
  if (!id) return null;

  let products = [];

  if (env && env.SAKI_KV) {
    try {
      const stored = await env.SAKI_KV.get('catalog', 'json');
      if (stored && Array.isArray(stored.products)) {
        products = stored.products;
      }
    } catch {
      // fall through
    }
  }

  if (!products.length && env && env.ASSETS) {
    try {
      const seedRes = await env.ASSETS.fetch(new URL('/data/catalog.json', requestUrl));
      if (seedRes.ok) {
        const seed = await seedRes.json();
        if (seed && Array.isArray(seed.products)) {
          products = seed.products;
        }
      }
    } catch {
      // ignore
    }
  }

  return (
    products.find(
      (p) => p && (p.id === id || (p.code && String(p.code).trim() === id))
    ) || null
  );
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const id = (url.searchParams.get('id') || '').trim();

  if (!id) {
    return new Response('Missing product id', { status: 400 });
  }

  const product = await loadProductById(id, request.url, env);
  if (!product) {
    return new Response('Product not found', { status: 404 });
  }

  const primary = getPrimaryImage(product);

  if (primary.startsWith('data:image/')) {
    const match = primary.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      const contentType = match[1].toLowerCase();
      const base64 = match[2];
      const binaryStr = atob(base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      return new Response(bytes.buffer, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  }

  if (primary) {
    const targetUrl = new URL(primary, `${url.origin}/`).href;
    return Response.redirect(targetUrl, 302);
  }

  return Response.redirect(new URL(getDefaultFallbackImage(product.collection), url.origin).href, 302);
}
