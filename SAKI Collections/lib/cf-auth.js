/* Shared HMAC-SHA256 Admin Token Helper for Cloudflare Pages Functions */

const DEFAULT_FALLBACK_PASS = 'SAKI@2026';

export function getAdminSecret(env) {
  return (env && env.ADMIN_PASSWORD && String(env.ADMIN_PASSWORD).trim()) || DEFAULT_FALLBACK_PASS;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

async function hmacSign(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

export async function createSessionToken(secret) {
  const payload = btoa(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000
    })
  );
  const sig = await hmacSign(payload, secret);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !token.includes('.')) return false;

  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;

  const secret = getAdminSecret(env);
  const expectedSig = await hmacSign(payload, secret);
  if (!timingSafeEqualStr(sig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(atob(payload));
    return Boolean(decoded && decoded.role === 'admin' && Number(decoded.exp) > Date.now());
  } catch {
    return false;
  }
}

export function verifyPassword(inputPassword, env) {
  return timingSafeEqualStr(String(inputPassword || ''), getAdminSecret(env));
}
