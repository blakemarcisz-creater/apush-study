export type Unit = 1 | 2 | 3 | 4 | 5;

export interface Question {
  id: string;
  unit: number;
  theme: string;
  topic: string;
  difficulty: number;
  stem: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  videoKey: string;
}

export interface Flashcard {
  id: string;
  unit: number;
  theme: string;
  front: string;
  back: string;
  year?: number;
  videoKey: string;
}

export interface VideoTopic {
  key: string;
  title: string;
  heimler: string | null;
  unit: number;
  theme?: string;
  kind: 'theme' | 'topic';
  url: string;
}

export interface Playlist {
  unit: number;
  title: string;
  heimlerTopics: string;
  url: string;
}

export interface EssayLink {
  key: string;
  title: string;
  url: string;
}

export interface VideosFile {
  channel: { title: string; url: string };
  playlists: Playlist[];
  topics: VideoTopic[];
  themes: Record<string, string>;
  essayHelp: EssayLink[];
}
