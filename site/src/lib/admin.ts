// Admin helpers: password check + committing src/data/answers.json to GitHub.
// Publishing = commit to answers.json -> Cloudflare Pages auto-redeploys from the repo.
import { FIELDS, validatePuzzle, type Puzzle } from './puzzles';

export function env(ctx: { locals: any }): Record<string, string | undefined> {
  return ctx.locals?.runtime?.env ?? (import.meta as any).env ?? {};
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export const passwordOk = (ctx: { locals: any }, attempt: unknown) => {
  const pw = env(ctx).ADMIN_PASSWORD;
  return !!pw && typeof attempt === 'string' && safeEqual(attempt, pw);
};

const b64enc = (s: string) => { const u = new TextEncoder().encode(s); let bin = ''; u.forEach((c) => (bin += String.fromCharCode(c))); return btoa(bin); };
const b64dec = (s: string) => { const bin = atob(s.replace(/\n/g, '')); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); };

function cfg(ctx: { locals: any }) {
  const e = env(ctx);
  if (!e.GITHUB_TOKEN || !e.GITHUB_REPO) throw new Error('Publishing is not configured: set GITHUB_TOKEN and GITHUB_REPO (owner/repo) in Cloudflare Pages.');
  return { api: e.GITHUB_API || 'https://api.github.com', token: e.GITHUB_TOKEN, repo: e.GITHUB_REPO, branch: e.GITHUB_BRANCH || 'main', path: e.ANSWERS_PATH || 'src/data/answers.json' };
}
let lastTarget = '';
const gh = (c: ReturnType<typeof cfg>, init: RequestInit = {}) =>
  (lastTarget = `${c.repo}@${c.branch}:${c.path}`, fetch(`${c.api}/repos/${c.repo}/contents/${c.path}${init.method === 'PUT' ? '' : '?ref=' + encodeURIComponent(c.branch)}`, { ...init, headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'wordle-word-today-admin', 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) } }));

async function parse(r: Response) {
  if (!r.ok) {
    let why = ''; try { why = ((await r.json()) as any).message || ''; } catch {}
    throw new Error(`GitHub read failed (${r.status}${why ? ': ' + why : ''}). Looked for "${lastTarget}". A 404 usually means a wrong ANSWERS_PATH (e.g. your project is in a "site/" folder, so use site/src/data/answers.json), a wrong GITHUB_BRANCH/GITHUB_REPO, or a token without access to this repo.`);
  }
  const j: any = await r.json();
  return { list: JSON.parse(b64dec(j.content)) as Puzzle[], sha: j.sha as string };
}
export async function loadAnswers(ctx: { locals: any }) {
  const c = cfg(ctx);
  return parse(await gh(c));
}
export async function saveAnswers(ctx: { locals: any }, list: Puzzle[], sha: string, message: string) {
  const c = cfg(ctx);
  const sorted = list.slice().sort((a, b) => (a.date < b.date ? 1 : -1));        // newest first
  const clean = sorted.map((p) => { const o: any = {}; for (const f of FIELDS) { const val = (p as any)[f]; if (f === 'publish_at' && !val) continue; o[f] = val; } return o; });
  const r = await gh(c, { method: 'PUT', body: JSON.stringify({ message, content: b64enc(JSON.stringify(clean, null, 2) + '\n'), sha, branch: c.branch }) });
  if (r.status === 409 || r.status === 422) throw new Error('answers.json changed while you were editing. Reload the admin and try again.');
  if (!r.ok) throw new Error(`GitHub write failed (${r.status}). The token needs "Contents: read and write" on the repo.`);
}

export function clashes(list: Puzzle[], p: Puzzle, originalDate?: string): string | null {
  const c = list.find((x) => x.date !== (originalDate ?? '') && (x.date === p.date || x.puzzle === p.puzzle));
  return c ? `Another entry already uses that ${c.date === p.date ? 'date' : 'puzzle number'} (${c.date}). Edit that entry from the list instead.` : null;
}
export { validatePuzzle };
