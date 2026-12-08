import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { contentSummary, validateContent, type ContentBundle } from '../src/lib/validate';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const read = (name: string) => JSON.parse(readFileSync(join(dir, name), 'utf8'));

const bundle: ContentBundle = {
  questions: read('questions.json'),
  flashcards: read('flashcards.json'),
  videos: read('videos.json'),
};

const errors = validateContent(bundle);
console.table(contentSummary(bundle));
console.log(
  `Totals: ${bundle.questions.length} questions, ${bundle.flashcards.length} flashcards, ` +
    `${bundle.videos.topics.length} video topics`,
);
if (errors.length) {
  console.error(`\n✖ ${errors.length} content problem(s):`);
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log('✔ Content is valid');
