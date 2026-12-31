import { verifySessionToken } from '../../lib/cf-auth.js';
import { getStorageStatus, loadCatalogFromCloud, saveCatalogToCloud } from '../../lib/cf-storage.js';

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
  const storage = getStorageStatus(env);

  if (storage.cloudConnected) {
    const { data: stored, source } = await loadCatalogFromCloud(env);
    if (stored && Array.isArray(stored.products)) {
      return Response.json(
        {
          products: stored.products,
          settings: stored.settings || {},
          updatedAt: stored.updatedAt || null,
          r2Connected: storage.r2Connected,
          kvConnected: storage.kvConnected,
          cloudConnected: true,
          storageMode: source || storage.mode
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
  }

  const seed = await readStaticSeed(request, env);
  return Response.json(
    {
      products: Array.isArray(seed.products) ? seed.products : [],
      settings: seed.settings || {},
      r2Connected: storage.r2Connected,
      kvConnected: storage.kvConnected,
      cloudConnected: storage.cloudConnected,
      storageMode: storage.mode,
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

    const saved = await saveCatalogToCloud(env, payload);
    return Response.json({
      ok: true,
      r2Connected: storage.r2Connected,
      kvConnected: storage.kvConnected,
      cloudConnected: true,
      storageMode: saved.target,
      updatedAt: payload.updatedAt
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: (err && err.message) || 'Failed to save catalog to Cloudflare storage' },
      { status: 500 }
    );
  }
}

export async function onRequestPut(context) {
  return onRequestPost(context);
}
