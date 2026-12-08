import { describe, expect, it } from 'vitest';
import { FLASHCARDS, QUESTIONS, VIDEOS } from '../../src/lib/content';
import { heimlerSearchUrl, isYouTubeUrl, makeVideoLookup } from '../../src/lib/videos';
import { THEME_NAMES } from '../../src/lib/themes';

const lookup = makeVideoLookup(VIDEOS);

describe('video lookup', () => {
  it('finds a topic by key', () => {
    const t = lookup.topic('jay-treaty');
    expect(t?.title).toMatch(/Jay Treaty/);
    expect(t?.url).toBe('https://www.youtube.com/results?search_query=heimler%27s+history+jay+treaty+pinckney+treaty');
  });
  it('includes Heimler topic numbers where they apply', () => {
    expect(lookup.topic('world-stage')?.heimler).toBe('4.4 America on the World Stage');
  });
  it('resolves every question and flashcard videoKey', () => {
    for (const item of [...QUESTIONS, ...FLASHCARDS]) expect(lookup.topic(item.videoKey), item.id).toBeDefined();
  });
  it('has a video for every theme', () => {
    for (const th of THEME_NAMES) expect(lookup.forTheme(th), th).toBeDefined();
  });
  it('maps each unit to its period playlist', () => {
    expect(lookup.playlist(1)?.url).toBe('https://youtube.com/playlist?list=PLEHRHjICEfDUkwlhx0SFi4-dgPI82_Wn3');
    expect(lookup.playlist(5)?.url).toBe('https://youtube.com/playlist?list=PLEHRHjICEfDUUtmhaZpPb-ND-fqr3t-SI');
  });
  it('falls back to a search URL for unknown keys', () => {
    expect(lookup.topicOrSearch('stamp-act').url).toBe('https://www.youtube.com/results?search_query=heimler%27s+history+stamp+act');
  });
});

describe('URL helpers', () => {
  it('builds search URLs in the required format', () => {
    expect(heimlerSearchUrl('Bacon’s Rebellion')).toBe('https://www.youtube.com/results?search_query=heimler%27s+history+bacon+s+rebellion');
  });
  it('accepts only YouTube URLs', () => {
    expect(isYouTubeUrl('https://www.youtube.com/watch')).toBe(true);
    expect(isYouTubeUrl('https://youtube.com/playlist?list=x')).toBe(true);
    expect(isYouTubeUrl('http://youtube.com/')).toBe(false);
    expect(isYouTubeUrl('https://example.com/youtube.com/')).toBe(false);
  });
  it('every URL in videos.json is a YouTube URL', () => {
    const urls = [VIDEOS.channel.url, ...VIDEOS.playlists.map((p) => p.url), ...VIDEOS.topics.map((t) => t.url), ...VIDEOS.essayHelp.map((e) => e.url)];
    urls.forEach((u) => expect(isYouTubeUrl(u), u).toBe(true));
  });
});
