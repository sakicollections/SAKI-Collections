import { createSessionToken, getAdminSecret, verifyPassword } from '../../lib/cf-auth.js';
import { getStorageStatus } from '../../lib/cf-storage.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const password = body && body.password ? String(body.password) : '';

    if (!verifyPassword(password, env)) {
      return Response.json({ ok: false, error: 'Invalid admin password' }, { status: 401 });
    }

    const token = await createSessionToken(getAdminSecret(env));
    const storage = getStorageStatus(env);
    return Response.json({
      ok: true,
      token,
      r2Connected: storage.r2Connected,
      kvConnected: storage.kvConnected,
      cloudConnected: storage.cloudConnected,
      storageMode: storage.mode,
      defaultPasswordActive: !(env && env.ADMIN_PASSWORD)
    });
  } catch {
    return Response.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }
}
