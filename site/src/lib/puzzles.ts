import type { D1Database } from '@cloudflare/workers-types';

export type Puzzle = {
  date: string; puzzle: number; answer: string; difficulty: string; difficulty_comment: string;
  hint1: string; hint2: string; hint3: string; hint4: string; hint5: string; hint6: string; hint7: string;
  definition: string; part_of_speech: string; example: string;
};
export type Row = Pick<Puzzle, 'date' | 'puzzle' | 'answer' | 'difficulty'>;

export const SITE = 'https://wordleword.today';
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Hard+', 'Very Hard'] as const;
export const HINT_LABELS = [
  'How many vowels?', 'What letter does it start with?', 'What letter does it end with?',
  'Does it repeat any letters?', "What's the second letter?", 'What does it mean?', 'Bonus clue',
];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// ---------- environment ----------
export function getDB(Astro: { locals: any }): D1Database { return Astro.locals.runtime.env.DB; }
export function getEnv(Astro: { locals: any }): Record<string, any> { return Astro.locals.runtime.env; }
export function todayIn(tz = 'America/New_York'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function siteToday(Astro: { locals: any }) { return todayIn(getEnv(Astro).SITE_TZ || 'America/New_York'); }

// ---------- date helpers (all UTC-safe, dates are 'YYYY-MM-DD') ----------
const utc = (d: string) => new Date(d + 'T00:00:00Z');
export const parts = (d: string) => { const [y, m, day] = d.split('-').map(Number); return { y, m, day }; };
export function addDays(d: string, n: number) { const x = utc(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
export function diffDays(a: string, b: string) { return Math.round((utc(a).getTime() - utc(b).getTime()) / 86400000); }
export function fmtLong(d: string) { const { y, m, day } = parts(d); return `${DAYS[utc(d).getUTCDay()]}, ${MONTHS[m - 1]} ${day}, ${y}`; }
export function fmtMedium(d: string) { const { y, m, day } = parts(d); return `${MONTHS[m - 1]} ${day}, ${y}`; }
export function fmtShort(d: string) { const { y, m, day } = parts(d); return `${MONTHS[m - 1].slice(0, 3)} ${day}, ${y}`; }
export function monthName(d: string) { return MONTHS[parts(d).m - 1]; }
export const answerSlug = (d: string) => { const { y, m, day } = parts(d); return `${MONTHS[m - 1]}-${day}-${y}`; };
export const answerUrl = (d: string) => `/wordle-answer-${answerSlug(d)}`;
export const monthSlug = (d: string) => `${monthName(d)}-${parts(d).y}`;
export const monthUrl = (d: string) => `/wordle-answers-${monthSlug(d)}`;
export const wordUrl = (w: string) => `/wordle-word-${w.toUpperCase()}`;
export function parseAnswerSlug(s: string): string | null {
  const m = /^([A-Za-z]+)-(\d{1,2})-(\d{4})$/.exec(s); if (!m) return null;
  const mi = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()); if (mi < 0) return null;
  const iso = `${m[3]}-${String(mi + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return fmtMedium(iso) === `${MONTHS[mi]} ${Number(m[2])}, ${m[3]}` ? iso : null; // rejects Feb 31 etc.
}
export function parseMonthSlug(s: string): { start: string; end: string; label: string } | null {
  const m = /^([A-Za-z]+)-(\d{4})$/.exec(s); if (!m) return null;
  const mi = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()); if (mi < 0) return null;
  const start = `${m[2]}-${String(mi + 1).padStart(2, '0')}-01`;
  const end = addDays(mi === 11 ? `${Number(m[2]) + 1}-01-01` : `${m[2]}-${String(mi + 2).padStart(2, '0')}-01`, -1);
  return { start, end, label: `${MONTHS[mi]} ${m[2]}` };
}

// ---------- difficulty ----------
export const METER: Record<string, number> = { Easy: 25, Medium: 50, Hard: 70, 'Hard+': 82, 'Very Hard': 95 };
export function badgeClass(d: string) {
  switch (d) {
    case 'Easy': return 'bg-[#DCEBDD] text-[var(--forest)]';
    case 'Hard': return 'bg-[var(--yellow-soft)]';
    case 'Hard+': return 'bg-[var(--yellow)]';
    case 'Very Hard': return 'bg-[#F1D4D4] text-[var(--red)]';
    default: return 'bg-[var(--cream-2)]';
  }
}

// ---------- letter analysis ----------
export function letterStats(word: string) {
  const w = word.toUpperCase();
  const vowels = [...w].filter((c) => 'AEIOU'.includes(c));
  const consonants = [...w].filter((c) => !'AEIOU'.includes(c));
  const counts: Record<string, number> = {}; [...w].forEach((c) => (counts[c] = (counts[c] || 0) + 1));
  const repeated = Object.keys(counts).filter((c) => counts[c] > 1);
  return { vowels, consonants, repeated, hasY: w.includes('Y') };
}
export function evaluate(guess: string, answer: string) {
  const res: ('correct' | 'present' | 'absent')[] = Array(5).fill('absent');
  const counts: Record<string, number> = {};
  [...answer].forEach((c) => (counts[c] = (counts[c] || 0) + 1));
  [...guess].forEach((c, i) => { if (c === answer[i]) { res[i] = 'correct'; counts[c]--; } });
  [...guess].forEach((c, i) => { if (res[i] !== 'correct' && counts[c] > 0) { res[i] = 'present'; counts[c]--; } });
  return res;
}
export function starterHelp(answer: string, starters: string[]) {
  return starters
    .map((w) => { const r = evaluate(w, answer); return { w, r, score: r.reduce((s, x) => s + (x === 'correct' ? 2 : x === 'present' ? 1 : 0), 0) }; })
    .filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
}
export const hintOf = (p: Puzzle, i: number) => (p as any)[`hint${i + 1}`] as string;

// ---------- queries (public queries only ever see puzzles dated <= today) ----------
const COLS = '*';
export async function getLatestTwo(db: D1Database, today: string): Promise<{ today: Puzzle | null; yesterday: Puzzle | null }> {
  const { results } = await db.prepare(`SELECT ${COLS} FROM puzzles WHERE date <= ? ORDER BY date DESC LIMIT 2`).bind(today).all<Puzzle>();
  return { today: results[0] ?? null, yesterday: results[1] ?? null };
}
export async function getRows(db: D1Database, today: string): Promise<Row[]> {
  const { results } = await db.prepare('SELECT date, puzzle, answer, difficulty FROM puzzles WHERE date <= ? ORDER BY date DESC').bind(today).all<Row>();
  return results;
}
export async function getRange(db: D1Database, start: string, end: string, today: string): Promise<Row[]> {
  const hi = end < today ? end : today;
  const { results } = await db.prepare('SELECT date, puzzle, answer, difficulty FROM puzzles WHERE date >= ? AND date <= ? ORDER BY date DESC').bind(start, hi).all<Row>();
  return results;
}
export async function getByDate(db: D1Database, date: string, today: string): Promise<Puzzle | null> {
  if (date > today) return null;
  return (await db.prepare('SELECT * FROM puzzles WHERE date = ?').bind(date).first<Puzzle>()) ?? null;
}
export async function getByWord(db: D1Database, word: string, today: string): Promise<Puzzle[]> {
  const { results } = await db.prepare('SELECT * FROM puzzles WHERE answer = ? AND date <= ? ORDER BY date DESC').bind(word.toUpperCase(), today).all<Puzzle>();
  return results;
}
export async function getNeighbors(db: D1Database, date: string, today: string) {
  const prev = await db.prepare('SELECT date, puzzle FROM puzzles WHERE date < ? ORDER BY date DESC LIMIT 1').bind(date).first<{ date: string; puzzle: number }>();
  const next = await db.prepare('SELECT date, puzzle FROM puzzles WHERE date > ? AND date <= ? ORDER BY date ASC LIMIT 1').bind(date, today).first<{ date: string; puzzle: number }>();
  return { prev, next };
}
export async function getUnused(db: D1Database, today: string): Promise<{ unused: string[]; total: number }> {
  const { results } = await db.prepare('SELECT word FROM word_pool WHERE word NOT IN (SELECT answer FROM puzzles WHERE date <= ?) ORDER BY word').bind(today).all<{ word: string }>();
  const t = await db.prepare('SELECT COUNT(*) AS n FROM word_pool').first<{ n: number }>();
  return { unused: results.map((r) => r.word), total: t?.n ?? 0 };
}
export async function getMonthsWithData(db: D1Database, today: string): Promise<string[]> {
  const { results } = await db.prepare('SELECT DISTINCT substr(date,1,7) AS ym FROM puzzles WHERE date <= ? ORDER BY ym DESC').bind(today).all<{ ym: string }>();
  return results.map((r) => r.ym);
}
// ---------- admin ----------
export async function adminList(db: D1Database): Promise<Puzzle[]> {
  const { results } = await db.prepare('SELECT * FROM puzzles ORDER BY date DESC').all<Puzzle>();
  return results;
}
export const FIELDS = ['date','puzzle','answer','difficulty','difficulty_comment','hint1','hint2','hint3','hint4','hint5','hint6','hint7','definition','part_of_speech','example'] as const;

export function validatePuzzle(raw: any): { ok: true; value: Puzzle } | { ok: false; error: string } {
  const v: any = {};
  for (const f of FIELDS) v[f] = typeof raw?.[f] === 'string' ? raw[f].trim() : raw?.[f] ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || fmtMedium(v.date).includes('NaN') || isNaN(utc(v.date).getTime())) return { ok: false, error: 'Date must be a valid date.' };
  v.puzzle = Number(v.puzzle);
  if (!Number.isInteger(v.puzzle) || v.puzzle < 1) return { ok: false, error: 'Puzzle number must be a positive whole number.' };
  v.answer = String(v.answer).toUpperCase();
  if (!/^[A-Z]{5}$/.test(v.answer)) return { ok: false, error: 'Answer must be exactly 5 letters (A-Z).' };
  if (!DIFFICULTIES.includes(v.difficulty)) return { ok: false, error: 'Pick a difficulty from the list.' };
  for (const f of FIELDS) if (typeof v[f] === 'string' && v[f].length > 2000) return { ok: false, error: `${f} is too long.` };
  return { ok: true, value: v as Puzzle };
}
export async function savePuzzle(db: D1Database, p: Puzzle, originalDate?: string): Promise<string | null> {
  const clash = await db.prepare('SELECT date FROM puzzles WHERE (puzzle = ? OR date = ?) AND date != ?').bind(p.puzzle, p.date, originalDate ?? '').first<{ date: string }>();
  if (clash) return `Another entry already uses that ${clash.date === p.date ? 'date' : 'puzzle number'} (${clash.date}). Edit that entry from the list instead.`;
  const cols = FIELDS.join(','), qs = FIELDS.map(() => '?').join(',');
  const vals = FIELDS.map((f) => (p as any)[f]);
  if (originalDate) {
    const exists = await db.prepare('SELECT date FROM puzzles WHERE date = ?').bind(originalDate).first();
    if (!exists) return 'The entry you were editing no longer exists.';
    await db.prepare(`UPDATE puzzles SET ${FIELDS.map((f) => `${f}=?`).join(',')}, updated_at=datetime('now') WHERE date=?`).bind(...vals, originalDate).run();
  } else {
    await db.prepare(`INSERT INTO puzzles (${cols}) VALUES (${qs})`).bind(...vals).run();
  }
  await db.prepare('INSERT OR IGNORE INTO word_pool (word) VALUES (?)').bind(p.answer).run();
  return null;
}
