import type { Question } from './types';

export type AnswerSheet = (number | null)[];

export interface QuizScore {
  correct: number;
  answered: number;
  total: number;
  percent: number;
  missedIds: string[];
}

/** Scores a quiz. Unanswered questions count as missed. */
export function scoreQuiz(questions: Question[], answers: AnswerSheet): QuizScore {
  let correct = 0;
  let answered = 0;
  const missedIds: string[] = [];
  questions.forEach((q, i) => {
    const a = answers[i];
    if (a != null) answered++;
    if (a === q.answerIndex) correct++;
    else missedIds.push(q.id);
  });
  const total = questions.length;
  return { correct, answered, total, percent: total ? Math.round((correct / total) * 100) : 0, missedIds };
}

export interface ThemeStat {
  theme: string;
  correct: number;
  total: number;
  percent: number;
}

/** Per-theme breakdown, weakest first (ties broken by more questions, then name). */
export function breakdownByTheme(questions: Question[], answers: AnswerSheet): ThemeStat[] {
  const map = new Map<string, { correct: number; total: number }>();
  questions.forEach((q, i) => {
    const s = map.get(q.theme) ?? { correct: 0, total: 0 };
    s.total++;
    if (answers[i] === q.answerIndex) s.correct++;
    map.set(q.theme, s);
  });
  return [...map.entries()]
    .map(([theme, s]) => ({ theme, ...s, percent: Math.round((s.correct / s.total) * 100) }))
    .sort((a, b) => a.percent - b.percent || b.total - a.total || a.theme.localeCompare(b.theme));
}

/** Themes scoring under the threshold, weakest first, at most `limit`. */
export function weakestFromBreakdown(stats: ThemeStat[], limit = 3, threshold = 80): ThemeStat[] {
  return stats.filter((s) => s.percent < threshold).slice(0, limit);
}

/** Exam-style grade estimate: simple percentage bands. */
export function gradeFor(percent: number): string {
  if (percent >= 90) return 'A';
  if (percent >= 80) return 'B';
  if (percent >= 70) return 'C';
  if (percent >= 60) return 'D';
  return 'F';
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
