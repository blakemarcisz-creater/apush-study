import type { Flashcard, Question, VideosFile } from './types';
import { THEME_NAMES } from './themes';
import { isYouTubeUrl } from './videos';

export interface ContentBundle {
  questions: Question[];
  flashcards: Flashcard[];
  videos: VideosFile;
}

export const MIN_PER_UNIT = 40;
export const MIN_Q_PER_THEME = 12;
export const MIN_CARDS_PER_THEME = 10;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Returns a list of human-readable problems; an empty list means the content is valid. */
export function validateContent({ questions, flashcards, videos }: ContentBundle): string[] {
  const errors: string[] = [];
  const themes = new Set<string>(THEME_NAMES);

  // Unique ids across every content type.
  const ids = new Map<string, number>();
  [...questions, ...flashcards].forEach((item) => ids.set(item.id, (ids.get(item.id) ?? 0) + 1));
  ids.forEach((n, id) => {
    if (n > 1) errors.push(`Duplicate id "${id}" (${n} times)`);
  });

  const topicKeys = new Set<string>();
  videos.topics.forEach((t) => {
    if (topicKeys.has(t.key)) errors.push(`Duplicate video topic key "${t.key}"`);
    topicKeys.add(t.key);
  });

  const stems = new Map<string, string>();
  for (const q of questions) {
    if (!Array.isArray(q.choices) || q.choices.length !== 4) errors.push(`${q.id}: must have exactly 4 choices`);
    else {
      if (q.choices.some((c) => typeof c !== 'string' || !c.trim())) errors.push(`${q.id}: empty choice`);
      if (new Set(q.choices.map(norm)).size !== 4) errors.push(`${q.id}: duplicate choices`);
    }
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) errors.push(`${q.id}: invalid answerIndex ${q.answerIndex}`);
    if (![1, 2, 3].includes(q.difficulty)) errors.push(`${q.id}: difficulty must be 1–3`);
    if (![1, 2, 3, 4, 5].includes(q.unit)) errors.push(`${q.id}: unit must be 1–5`);
    if (!themes.has(q.theme)) errors.push(`${q.id}: unknown theme "${q.theme}"`);
    if (!q.stem?.trim() || !q.explanation?.trim() || !q.topic?.trim()) errors.push(`${q.id}: missing stem, topic, or explanation`);
    if (!topicKeys.has(q.videoKey)) errors.push(`${q.id}: videoKey "${q.videoKey}" not found in videos.json`);
    const key = norm(q.stem ?? '');
    if (stems.has(key)) errors.push(`${q.id}: duplicate stem (same as ${stems.get(key)})`);
    else stems.set(key, q.id);
  }

  for (const f of flashcards) {
    if (!f.front?.trim() || !f.back?.trim()) errors.push(`${f.id}: missing front or back`);
    if (![1, 2, 3, 4, 5].includes(f.unit)) errors.push(`${f.id}: unit must be 1–5`);
    if (!themes.has(f.theme)) errors.push(`${f.id}: unknown theme "${f.theme}"`);
    if (!topicKeys.has(f.videoKey)) errors.push(`${f.id}: videoKey "${f.videoKey}" not found in videos.json`);
    if (f.year != null && !Number.isInteger(f.year)) errors.push(`${f.id}: year must be an integer`);
  }

  for (let u = 1; u <= 5; u++) {
    const n = questions.filter((q) => q.unit === u).length;
    if (n < MIN_PER_UNIT) errors.push(`Unit ${u} has ${n} questions (needs ≥ ${MIN_PER_UNIT})`);
  }
  for (const th of THEME_NAMES) {
    const nq = questions.filter((q) => q.theme === th).length;
    const nf = flashcards.filter((f) => f.theme === th).length;
    if (nq < MIN_Q_PER_THEME) errors.push(`Theme "${th}" has ${nq} questions (needs ≥ ${MIN_Q_PER_THEME})`);
    if (nf < MIN_CARDS_PER_THEME) errors.push(`Theme "${th}" has ${nf} flashcards (needs ≥ ${MIN_CARDS_PER_THEME})`);
    const vk = videos.themes[th];
    if (!vk || !topicKeys.has(vk)) errors.push(`Theme "${th}" has no video topic in videos.json`);
  }

  const urls: [string, string][] = [
    ['channel', videos.channel.url],
    ...videos.playlists.map((p): [string, string] => [`playlist unit ${p.unit}`, p.url]),
    ...videos.topics.map((t): [string, string] => [`topic ${t.key}`, t.url]),
    ...videos.essayHelp.map((e): [string, string] => [`essay ${e.key}`, e.url]),
  ];
  urls.forEach(([where, url]) => {
    if (!isYouTubeUrl(url)) errors.push(`${where}: URL must start with https://www.youtube.com/ or https://youtube.com/ (got ${url})`);
  });
  for (let u = 1; u <= 5; u++) if (!videos.playlists.some((p) => p.unit === u)) errors.push(`No playlist for unit ${u}`);

  return errors;
}

export function contentSummary({ questions, flashcards }: ContentBundle) {
  return [1, 2, 3, 4, 5].map((u) => ({
    unit: u,
    questions: questions.filter((q) => q.unit === u).length,
    flashcards: flashcards.filter((f) => f.unit === u).length,
  }));
}
