import { verifySessionToken } from '../../lib/cf-auth.js';

async function readStaticSeed(request, env) {
  try {
    if (env && env.ASSETS) {
      const seedUrl = new URL('/data/catalog.json', request.url);
      const res = await env.ASSETS.fetch(seedUrl);
      if (res.ok) {
        return await res.json();
      }
    }
  } catch {
    // ignore
  }
  return { products: [], settings: {} };
}

export async function onRequestGet({ request, env }) {
  const hasKV = Boolean(env && env.SAKI_KV);

  if (hasKV) {
    try {
      const stored = await env.SAKI_KV.get('catalog', 'json');
      if (stored && Array.isArray(stored.products)) {
        return Response.json(
          {
            products: stored.products,
            settings: stored.settings || {},
            updatedAt: stored.updatedAt || null,
            kvConnected: true
          },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }
    } catch {
      // fall through to static seed
    }
  }

  const seed = await readStaticSeed(request, env);
  return Response.json(
    {
      products: Array.isArray(seed.products) ? seed.products : [],
      settings: seed.settings || {},
      kvConnected: hasKV,
      seededFromStatic: true
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function onRequestPost({ request, env }) {
  const authorized = await verifySessionToken(request, env);
  if (!authorized) {
    return Response.json({ ok: false, error: 'Unauthorized. Please log in again.' }, { status: 401 });
  }

  if (!env || !env.SAKI_KV) {
    return Response.json(
      {
        ok: false,
        error: 'Cloudflare KV namespace (SAKI_KV) is not bound yet. Bind SAKI_KV in Cloudflare Pages Settings -> Functions.'
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.products)) {
      return Response.json({ ok: false, error: 'Invalid catalog payload' }, { status: 400 });
    }

    const payload = {
      products: body.products,
      settings: body.settings || {},
      updatedAt: new Date().toISOString()
    };

    await env.SAKI_KV.put('catalog', JSON.stringify(payload));
    return Response.json({ ok: true, kvConnected: true, updatedAt: payload.updatedAt });
  } catch {
    return Response.json({ ok: false, error: 'Failed to save catalog to Cloudflare KV' }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  return onRequestPost(context);
}
