import questionsJson from '../../content/questions.json';
import flashcardsJson from '../../content/flashcards.json';
import videosJson from '../../content/videos.json';
import type { Flashcard, Question, VideosFile } from './types';
import { makeVideoLookup } from './videos';

export const QUESTIONS = questionsJson as Question[];
export const FLASHCARDS = flashcardsJson as Flashcard[];
export const VIDEOS = videosJson as VideosFile;
export const videoLookup = makeVideoLookup(VIDEOS);

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
