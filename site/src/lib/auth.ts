// Simple password gate (no user accounts). ADMIN_PASSWORD is a Cloudflare secret / env var.
const enc = new TextEncoder();
async function token(pw: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('wwt-admin-session-v1'));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export const COOKIE = 'wwt_admin';
export async function isAdmin(ctx: { locals: any; cookies?: any; request: Request }): Promise<boolean> {
  const pw = ctx.locals.runtime.env.ADMIN_PASSWORD as string | undefined;
  if (!pw) return false;
  const m = /(?:^|;\s*)wwt_admin=([a-f0-9]+)/.exec(ctx.request.headers.get('cookie') ?? '');
  return !!m && safeEqual(m[1], await token(pw));
}
export async function checkPassword(ctx: { locals: any }, attempt: string): Promise<string | null> {
  const pw = ctx.locals.runtime.env.ADMIN_PASSWORD as string | undefined;
  if (!pw || !attempt) return null;
  return safeEqual(await token(attempt), await token(pw)) ? await token(pw) : null;
}
