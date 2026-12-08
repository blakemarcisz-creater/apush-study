import type { VideoTopic } from '../lib/types';
import { PlayIcon } from './Icons';

interface Props {
  topic: VideoTopic;
  /** Prominent = filled red button (used when an answer was wrong). */
  prominent?: boolean;
  showTitle?: boolean;
  className?: string;
}

/** "▶ Watch on Heimler's History" — always opens YouTube in a new tab. */
export function VideoButton({ topic, prominent, showTitle, className = '' }: Props) {
  const label = topic.heimler ?? topic.title;
  return (
    <a
      href={topic.url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="heimler-link"
      aria-label={`Watch on Heimler's History: ${label} (opens YouTube in a new tab)`}
      className={`btn text-sm ${
        prominent
          ? 'bg-red-700 text-white hover:bg-red-800'
          : 'border border-red-700 bg-white text-red-800 hover:bg-red-50 dark:border-red-400 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-950'
      } ${className}`}
    >
      <PlayIcon width={16} height={16} />
      <span className="text-left">
        Watch on Heimler&apos;s History
        {showTitle && <span className="block text-xs font-normal opacity-90">{label}</span>}
      </span>
    </a>
  );
}
