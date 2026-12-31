/* Shared Cloudflare R2 (+ optional KV fallback) Storage Helper */

const CATALOG_R2_KEY = 'catalog/catalog.json';
const CATALOG_KV_KEY = 'catalog';
const IMAGE_R2_PREFIX = 'images/';
const IMAGE_KV_PREFIX = 'img:';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif'
};

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif'
};

export function getR2Bucket(env) {
  if (!env) return null;
  return env.PRODUCT_IMAGES || env.SAKI_R2 || null;
}

export function getPublicR2BaseUrl(env) {
  const raw = env && env.R2_PUBLIC_URL ? String(env.R2_PUBLIC_URL).trim() : '';
  return raw ? raw.replace(/\/+$/, '') : '';
}

export function getStorageStatus(env) {
  const r2Connected = Boolean(getR2Bucket(env));
  const kvConnected = Boolean(env && env.SAKI_KV);
  const cloudConnected = r2Connected || kvConnected;
  const mode = r2Connected ? 'r2' : kvConnected ? 'kv' : 'static';
  return {
    r2Connected,
    kvConnected,
    cloudConnected,
    mode,
    publicBaseUrl: getPublicR2BaseUrl(env)
  };
}

export async function loadCatalogFromCloud(env) {
  const r2 = getR2Bucket(env);
  if (r2) {
    try {
      const obj = await r2.get(CATALOG_R2_KEY);
      if (obj) {
        const stored = await obj.json();
        if (stored && Array.isArray(stored.products)) {
          return { data: stored, source: 'r2' };
        }
      }
    } catch {
      // fall through to KV / static seed
    }
  }

  if (env && env.SAKI_KV) {
    try {
      const stored = await env.SAKI_KV.get(CATALOG_KV_KEY, 'json');
      if (stored && Array.isArray(stored.products)) {
        return { data: stored, source: 'kv' };
      }
    } catch {
      // fall through to static seed
    }
  }

  return { data: null, source: null };
}

export async function saveCatalogToCloud(env, payload) {
  const json = JSON.stringify(payload);
  const r2 = getR2Bucket(env);

  if (r2) {
    await r2.put(CATALOG_R2_KEY, json, {
      httpMetadata: {
        contentType: 'application/json; charset=utf-8',
        cacheControl: 'no-store'
      }
    });
    return { target: 'r2' };
  }

  if (env && env.SAKI_KV) {
    await env.SAKI_KV.put(CATALOG_KV_KEY, json);
    return { target: 'kv' };
  }

  throw new Error('No cloud storage binding found');
}

export async function putImageToCloud(env, bytes, contentType) {
  const r2 = getR2Bucket(env);
  const ext = MIME_TO_EXT[contentType] || 'webp';
  const baseId = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;

  if (r2) {
    const id = `${baseId}.${ext}`;
    const key = `${IMAGE_R2_PREFIX}${id}`;
    await r2.put(key, bytes.buffer, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });

    const publicBase = getPublicR2BaseUrl(env);
    const url = publicBase
      ? `${publicBase}/${key}`
      : `/api/image?id=${encodeURIComponent(id)}`;

    return { id, key, url, target: 'r2' };
  }

  if (env && env.SAKI_KV) {
    await env.SAKI_KV.put(`${IMAGE_KV_PREFIX}${baseId}`, bytes.buffer, {
      metadata: { contentType }
    });
    return {
      id: baseId,
      key: `${IMAGE_KV_PREFIX}${baseId}`,
      url: `/api/image?id=${encodeURIComponent(baseId)}`,
      target: 'kv'
    };
  }

  throw new Error('No cloud storage binding found');
}

export async function getImageFromCloud(env, id) {
  const r2 = getR2Bucket(env);

  if (r2) {
    const obj = await r2.get(`${IMAGE_R2_PREFIX}${id}`);
    if (obj) {
      const extMatch = id.toLowerCase().match(/\.([a-z0-9]+)$/);
      const inferredType = extMatch ? EXT_TO_MIME[extMatch[1]] : null;
      return {
        body: obj.body,
        contentType: (obj.httpMetadata && obj.httpMetadata.contentType) || inferredType || 'image/webp',
        etag: obj.httpEtag || null
      };
    }
  }

  if (env && env.SAKI_KV) {
    const { value, metadata } = await env.SAKI_KV.getWithMetadata(`${IMAGE_KV_PREFIX}${id}`, 'arrayBuffer');
    if (value) {
      return {
        body: value,
        contentType: (metadata && metadata.contentType) || 'image/webp',
        etag: null
      };
    }
  }

  return null;
}
