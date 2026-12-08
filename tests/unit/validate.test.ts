import { describe, expect, it } from 'vitest';
import { FLASHCARDS, QUESTIONS, VIDEOS } from '../../src/lib/content';
import { validateContent, type ContentBundle } from '../../src/lib/validate';

const real: ContentBundle = { questions: QUESTIONS, flashcards: FLASHCARDS, videos: VIDEOS };
const clone = (): ContentBundle => JSON.parse(JSON.stringify(real));

describe('validateContent', () => {
  it('passes on the shipped content', () => {
    expect(validateContent(real)).toEqual([]);
  });
  it('meets the size requirements', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(300);
    expect(FLASHCARDS.length).toBeGreaterThanOrEqual(250);
  });
  it('catches duplicate ids', () => {
    const b = clone();
    b.flashcards[0].id = b.questions[0].id;
    expect(validateContent(b).some((e) => e.includes('Duplicate id'))).toBe(true);
  });
  it('catches wrong choice counts and bad answerIndex', () => {
    const b = clone();
    b.questions[0].choices = b.questions[0].choices.slice(0, 3);
    b.questions[1].answerIndex = 4;
    const errs = validateContent(b);
    expect(errs.some((e) => e.includes('exactly 4 choices'))).toBe(true);
    expect(errs.some((e) => e.includes('invalid answerIndex'))).toBe(true);
  });
  it('catches duplicate stems', () => {
    const b = clone();
    b.questions[1].stem = b.questions[0].stem;
    expect(validateContent(b).some((e) => e.includes('duplicate stem'))).toBe(true);
  });
  it('catches missing videoKeys and non-YouTube URLs', () => {
    const b = clone();
    b.questions[0].videoKey = 'nope';
    b.videos.topics[0].url = 'https://example.com/x';
    const errs = validateContent(b);
    expect(errs.some((e) => e.includes('videoKey "nope"'))).toBe(true);
    expect(errs.some((e) => e.includes('must start with https://www.youtube.com/'))).toBe(true);
  });
  it('enforces per-unit and per-theme minimums', () => {
    const b = clone();
    b.questions = b.questions.filter((q) => q.unit !== 1 && q.theme !== 'Wars');
    b.flashcards = b.flashcards.filter((f) => f.theme !== 'Wars');
    const errs = validateContent(b);
    expect(errs.some((e) => e.startsWith('Unit 1 has'))).toBe(true);
    expect(errs.some((e) => e.includes('Theme "Wars" has 0 questions'))).toBe(true);
    expect(errs.some((e) => e.includes('Theme "Wars" has 0 flashcards'))).toBe(true);
  });
});
