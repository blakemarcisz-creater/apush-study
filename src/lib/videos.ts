import type { Playlist, VideoTopic, VideosFile } from './types';

export const YT_PREFIXES = ['https://www.youtube.com/', 'https://youtube.com/'];

export const isYouTubeUrl = (url: string) => YT_PREFIXES.some((p) => url.startsWith(p));

/** Builds a Heimler's History YouTube search URL from topic words. */
export function heimlerSearchUrl(words: string): string {
  const q = words
    .toLowerCase()
    .replace(/[^a-z0-9\s.]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join('+');
  return `https://www.youtube.com/results?search_query=heimler%27s+history+${q}`;
}

export function makeVideoLookup(file: VideosFile) {
  const byKey = new Map(file.topics.map((t) => [t.key, t]));
  return {
    topic(key: string): VideoTopic | undefined {
      return byKey.get(key);
    },
    /** Topic for a key, falling back to a search for the key's words so a link always works. */
    topicOrSearch(key: string): VideoTopic {
      return (
        byKey.get(key) ?? {
          key,
          title: key.replace(/-/g, ' '),
          heimler: null,
          unit: 0,
          kind: 'topic',
          url: heimlerSearchUrl(key.replace(/-/g, ' ')),
        }
      );
    },
    forTheme(theme: string): VideoTopic | undefined {
      const key = file.themes[theme];
      return key ? byKey.get(key) : undefined;
    },
    playlist(unit: number): Playlist | undefined {
      return file.playlists.find((p) => p.unit === unit);
    },
    topicsForUnit(unit: number): VideoTopic[] {
      return file.topics.filter((t) => t.kind === 'topic' && t.unit === unit);
    },
    themeTopics(): VideoTopic[] {
      return file.topics.filter((t) => t.kind === 'theme');
    },
  };
}

export type VideoLookup = ReturnType<typeof makeVideoLookup>;
