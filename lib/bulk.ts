import Papa from 'papaparse';
import { StudyPoint } from './supabase';

export type Kind = 'devotional' | 'study';
export const PERIODS = [
  { months: 1, label: '1 month' },
  { months: 3, label: '3 months' },
  { months: 6, label: '6 months' },
  { months: 12, label: '1 year' },
] as const;

const MAX_POINTS = 5;
export const DEVOTIONAL_COLUMNS = ['date', 'title', 'scripture_ref', 'scripture_text', 'body', 'prayer', 'confession'];
export const STUDY_COLUMNS = [
  'study_date', 'topic', 'memory_verse', 'bible_reading', 'introduction',
  ...Array.from({ length: MAX_POINTS }, (_, i) => [`point${i + 1}_heading`, `point${i + 1}_content`, `point${i + 1}_scriptures`]).flat(),
  'questions', 'conclusion',
];

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s: string) => new Date(`${s}T00:00:00`);

/** First day of next month, the usual start for a batch. */
export function defaultStart() {
  const d = new Date();
  return iso(new Date(d.getFullYear(), d.getMonth() + 1, 1));
}

/** Every date a batch must cover: daily for devotionals, Sundays for study outlines. */
export function datesFor(kind: Kind, start: string, months: number): string[] {
  const from = parseIso(start);
  const to = new Date(from.getFullYear(), from.getMonth() + months, from.getDate());
  const out: string[] = [];
  for (const d = new Date(from); d < to; d.setDate(d.getDate() + 1)) {
    if (kind === 'devotional' || d.getDay() === 0) out.push(iso(d));
  }
  return out;
}

/** A CSV with the header row and every date filled in, ready to complete in Excel or Google Sheets. */
export function templateCsv(kind: Kind, start: string, months: number) {
  const cols = kind === 'devotional' ? DEVOTIONAL_COLUMNS : STUDY_COLUMNS;
  const rows = datesFor(kind, start, months).map((date) => cols.map((c, i) => (i === 0 ? date : '')));
  return Papa.unparse({ fields: cols, data: rows });
}

/** Accepts 2027-01-05, 5/1/2027 (day first, as used in Nigeria) and 05-01-2027. */
function normDate(v: string): string | null {
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return isNaN(parseIso(s).getTime()) ? null : s;
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return d.getMonth() === Number(m[2]) - 1 ? iso(d) : null;
  }
  return null;
}

export type ParseResult<T> = { rows: T[]; errors: string[]; skipped: number };

export type DevotionalRow = {
  date: string; title: string; scripture_ref: string | null; scripture_text: string | null;
  body: string; prayer: string | null; confession: string | null;
};
export type StudyRow = {
  study_date: string; topic: string; memory_verse: string | null; bible_reading: string | null;
  introduction: string | null; points: StudyPoint[]; questions: string[]; conclusion: string | null;
};

const clean = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

function readCsv(text: string) {
  const res = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_'),
  });
  return res;
}

export function parseDevotionals(text: string): ParseResult<DevotionalRow> {
  const res = readCsv(text);
  const errors: string[] = [];
  const rows: DevotionalRow[] = [];
  let skipped = 0;
  if (!res.meta.fields?.includes('date')) return { rows, errors: ['The file needs a "date" column. Use the template.'], skipped };
  res.data.forEach((r, i) => {
    const line = i + 2; // header is line 1
    const title = clean(r.title), body = clean(r.body);
    if (!title && !body) { skipped++; return; } // blank template row
    const date = normDate(r.date ?? '');
    if (!date) return errors.push(`Row ${line}: date "${r.date}" is not valid (use YYYY-MM-DD)`);
    if (!title) return errors.push(`Row ${line} (${date}): title is missing`);
    if (!body) return errors.push(`Row ${line} (${date}): message (body) is missing`);
    rows.push({
      date, title, body,
      scripture_ref: clean(r.scripture_ref), scripture_text: clean(r.scripture_text),
      prayer: clean(r.prayer), confession: clean(r.confession),
    });
  });
  const seen = new Set<string>();
  rows.forEach((r) => { if (seen.has(r.date)) errors.push(`${r.date} appears more than once`); seen.add(r.date); });
  return { rows, errors, skipped };
}

export function parseStudies(text: string): ParseResult<StudyRow> {
  const res = readCsv(text);
  const errors: string[] = [];
  const rows: StudyRow[] = [];
  let skipped = 0;
  if (!res.meta.fields?.includes('study_date')) return { rows, errors: ['The file needs a "study_date" column. Use the template.'], skipped };
  res.data.forEach((r, i) => {
    const line = i + 2;
    const topic = clean(r.topic);
    const points: StudyPoint[] = [];
    for (let p = 1; p <= MAX_POINTS; p++) {
      const heading = clean(r[`point${p}_heading`]), content = clean(r[`point${p}_content`]);
      if (heading || content) points.push({ heading: heading ?? '', content: content ?? '', scriptures: clean(r[`point${p}_scriptures`]) ?? '' });
    }
    if (!topic && points.length === 0) { skipped++; return; }
    const study_date = normDate(r.study_date ?? '');
    if (!study_date) return errors.push(`Row ${line}: study_date "${r.study_date}" is not valid (use YYYY-MM-DD)`);
    if (!topic) return errors.push(`Row ${line} (${study_date}): topic is missing`);
    rows.push({
      study_date, topic, points,
      memory_verse: clean(r.memory_verse), bible_reading: clean(r.bible_reading), introduction: clean(r.introduction),
      // Questions go in one cell, separated by | or new lines.
      questions: (r.questions ?? '').split(/\||\n/).map((q) => q.trim()).filter(Boolean),
      conclusion: clean(r.conclusion),
    });
  });
  const seen = new Set<string>();
  rows.forEach((r) => { if (seen.has(r.study_date)) errors.push(`${r.study_date} appears more than once`); seen.add(r.study_date); });
  return { rows, errors, skipped };
}

/** Dates in the chosen period that the file doesn't fill. */
export function missingDates(kind: Kind, start: string, months: number, have: string[]) {
  const got = new Set(have);
  return datesFor(kind, start, months).filter((d) => !got.has(d));
}
