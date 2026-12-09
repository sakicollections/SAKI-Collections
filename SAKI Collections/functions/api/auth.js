import { createSessionToken, getAdminSecret, verifyPassword } from '../../lib/cf-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const password = body && body.password ? String(body.password) : '';

    if (!verifyPassword(password, env)) {
      return Response.json({ ok: false, error: 'Invalid admin password' }, { status: 401 });
    }

    const token = await createSessionToken(getAdminSecret(env));
    return Response.json({
      ok: true,
      token,
      kvConnected: Boolean(env && env.SAKI_KV),
      defaultPasswordActive: !(env && env.ADMIN_PASSWORD)
    });
  } catch {
    return Response.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }
}
