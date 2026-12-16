import answersJson from '../data/answers.json';
import pool from '../../public/words.json';

export type Puzzle = {
  date: string; puzzle: number; answer: string; difficulty: string; difficulty_comment: string;
  hint1: string; hint2: string; hint3: string; hint4: string; hint5: string; hint6: string; hint7: string;
  definition: string; part_of_speech: string; example: string;
  publish_at?: string;            // ISO UTC go-live time. Missing = legacy entry that goes live on its date.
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
// "Today" is fixed at build time (site timezone), then every deploy recomputes it.
export function todayIn(tz = 'America/New_York'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export const siteToday = (): string => todayIn((typeof process !== 'undefined' && process.env?.SITE_TZ) || 'America/New_York');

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

// ---------- data: src/data/answers.json is the single source of truth ----------
export const ALL: Puzzle[] = (answersJson as Puzzle[]).slice().sort((x, y) => (x.date < y.date ? 1 : -1)); // newest first
// An entry is live once its publish_at time has passed (at build time). Entries without publish_at go live on their date.
const NOW = new Date().toISOString();
export const isLive = (p: Puzzle, today: string) => (p.publish_at ? p.publish_at <= NOW : p.date <= today);
export const published = (today: string): Puzzle[] => ALL.filter((p) => isLive(p, today));       // scheduled entries stay hidden until due
export const buildTime = () => NOW;
export const toRow = (p: Puzzle): Row => ({ date: p.date, puzzle: p.puzzle, answer: p.answer, difficulty: p.difficulty });

export function getLatestTwo(today: string, list: Puzzle[] = ALL) {
  const pub = list.filter((p) => isLive(p, today)).sort((x, y) => (x.date < y.date ? 1 : -1));
  return { today: pub[0] ?? null, yesterday: pub[1] ?? null };
}
export const getRows = (today: string): Row[] => published(today).map(toRow);
export const getRange = (start: string, end: string, today: string): Row[] => published(today).filter((p) => p.date >= start && p.date <= end).map(toRow);
export function getNeighbors(date: string, today: string) {
  const pub = published(today);                         // newest first
  const i = pub.findIndex((p) => p.date === date);
  return { prev: pub[i + 1] ?? null, next: i > 0 ? pub[i - 1] : null };
}
export function getUnused(today: string): { unused: string[]; total: number } {
  const used = new Set(published(today).map((p) => p.answer));
  const all = [...new Set([...(pool as string[]), ...ALL.map((p) => p.answer)])].sort();
  return { unused: all.filter((w) => !used.has(w)), total: all.length };
}
export function getMonthsWithData(today: string): string[] {
  return [...new Set(published(today).map((p) => p.date.slice(0, 7)))].sort().reverse();
}
export const FIELDS = ['date','puzzle','answer','difficulty','difficulty_comment','hint1','hint2','hint3','hint4','hint5','hint6','hint7','definition','part_of_speech','example','publish_at'] as const;

export function validatePuzzle(raw: any): { ok: true; value: Puzzle } | { ok: false; error: string } {
  const v: any = {};
  for (const f of FIELDS) v[f] = typeof raw?.[f] === 'string' ? raw[f].trim() : raw?.[f] ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || isNaN(utc(v.date).getTime()) || utc(v.date).toISOString().slice(0, 10) !== v.date) return { ok: false, error: 'Date must be a valid date.' };
  v.puzzle = Number(v.puzzle);
  if (!Number.isInteger(v.puzzle) || v.puzzle < 1) return { ok: false, error: 'Puzzle number must be a positive whole number.' };
  v.answer = String(v.answer).toUpperCase();
  if (!/^[A-Z]{5}$/.test(v.answer)) return { ok: false, error: 'Answer must be exactly 5 letters (A-Z).' };
  if (!(DIFFICULTIES as readonly string[]).includes(v.difficulty)) return { ok: false, error: 'Pick a difficulty from the list.' };
  if (v.publish_at) { const t = Date.parse(String(v.publish_at)); if (isNaN(t)) return { ok: false, error: 'Go-live time is not a valid date/time.' }; v.publish_at = new Date(t).toISOString(); }
  for (const f of FIELDS) if (typeof v[f] === 'string' && v[f].length > 2000) return { ok: false, error: `${f} is too long.` };
  return { ok: true, value: v as Puzzle };
}
