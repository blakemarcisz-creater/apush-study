/** The 15 study themes. These exact strings are used as filters and in content files. */
export const THEME_NAMES = [
  'Colonial Period',
  'Religions',
  'Revolutionary Period',
  'Debate',
  'Territorial Expansion',
  'Foreign Affairs',
  'Native American Timeline',
  'Supreme Court',
  'African American Timeline',
  "Nullification / States' Rights vs Nationalism",
  'Political Parties',
  'Presidents',
  'Wars',
  'Reforms',
  'Rebellions',
] as const;

export type ThemeName = (typeof THEME_NAMES)[number];

export interface UnitInfo {
  unit: number;
  title: string;
  chapters: string;
  years: string;
  topics: string[];
  /** Tailwind classes, written out in full so the JIT compiler keeps them. */
  color: {
    solid: string; // filled button / badge (white text, AA contrast)
    soft: string; // tinted background + readable text
    text: string; // accent text on page background
    ring: string; // focus ring / border
    bar: string; // progress bar fill
  };
}

export const UNITS: UnitInfo[] = [
  {
    unit: 1, title: 'A New World', chapters: 'Ch. 1', years: '1491–1607',
    topics: ['A New World'],
    color: { solid: 'bg-emerald-700 text-white', soft: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100', text: 'text-emerald-700 dark:text-emerald-300', ring: 'border-emerald-600 dark:border-emerald-400', bar: 'bg-emerald-600 dark:bg-emerald-400' },
  },
  {
    unit: 2, title: 'Colonial America', chapters: 'Ch. 2–4', years: '1607–1763',
    topics: ['Beginnings of English America, 1607–1660', 'Creating Anglo-America, 1660–1750', 'Slavery, Freedom, and the Struggle for Empire, to 1763'],
    color: { solid: 'bg-amber-700 text-white', soft: 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100', text: 'text-amber-700 dark:text-amber-300', ring: 'border-amber-600 dark:border-amber-400', bar: 'bg-amber-600 dark:bg-amber-400' },
  },
  {
    unit: 3, title: 'Revolution & Republic', chapters: 'Ch. 5–8', years: '1763–1815',
    topics: ['The American Revolution, 1763–1783', 'The Revolution Within', 'Founding a Nation, 1783–1791', 'Securing the Republic, 1791–1815'],
    color: { solid: 'bg-sky-700 text-white', soft: 'bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-100', text: 'text-sky-700 dark:text-sky-300', ring: 'border-sky-600 dark:border-sky-400', bar: 'bg-sky-600 dark:bg-sky-400' },
  },
  {
    unit: 4, title: 'Markets & Democracy', chapters: 'Ch. 9–11', years: '1800–1840',
    topics: ['The Market Revolution, 1800–1840', 'Democracy in America, 1815–1840', 'The Peculiar Institution'],
    color: { solid: 'bg-violet-700 text-white', soft: 'bg-violet-50 text-violet-900 dark:bg-violet-950 dark:text-violet-100', text: 'text-violet-700 dark:text-violet-300', ring: 'border-violet-600 dark:border-violet-400', bar: 'bg-violet-600 dark:bg-violet-400' },
  },
  {
    unit: 5, title: 'Reform, War & Reconstruction', chapters: 'Ch. 12–15', years: '1820–1877',
    topics: ['An Age of Reform, 1820–1840', 'A House Divided, 1840–1861', 'A New Birth of Freedom, 1851–1865', '“What Is Freedom?”: Reconstruction, 1865–1877'],
    color: { solid: 'bg-rose-700 text-white', soft: 'bg-rose-50 text-rose-900 dark:bg-rose-950 dark:text-rose-100', text: 'text-rose-700 dark:text-rose-300', ring: 'border-rose-600 dark:border-rose-400', bar: 'bg-rose-600 dark:bg-rose-400' },
  },
];

export const unitInfo = (unit: number): UnitInfo => UNITS[Math.min(Math.max(unit, 1), 5) - 1];

/** Short labels for tight spaces like chips on a phone. */
export const THEME_SHORT: Record<string, string> = {
  "Nullification / States' Rights vs Nationalism": 'Nullification / States’ Rights',
  'Native American Timeline': 'Native Americans',
  'African American Timeline': 'African Americans',
};
export const themeLabel = (t: string) => THEME_SHORT[t] ?? t;
