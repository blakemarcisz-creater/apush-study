import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation, Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Home from './pages/Home';
import Diagnostic from './pages/Diagnostic';
import Flashcards from './pages/Flashcards';
import { CardsIcon, HomeIcon, MoonIcon, MuteIcon, SunIcon, TestIcon, VolumeIcon } from './components/Icons';
import { saveJSON } from './lib/storage';
import { isMuted, setMuted } from './lib/sound';

const NAV = [
  { to: '/', label: 'Home', Icon: HomeIcon },
  { to: '/diagnostic', label: 'Diagnostic', Icon: TestIcon },
  { to: '/flashcards', label: 'Flashcards', Icon: CardsIcon },
];

function useDarkMode() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    saveJSON('theme', dark ? 'dark' : 'light');
  }, [dark]);
  return [dark, setDark] as const;
}

export default function App() {
  const location = useLocation();
  const [dark, setDark] = useDarkMode();
  const [muted, setMutedState] = useState(isMuted());
  useEffect(() => window.scrollTo(0, 0), [location.pathname]);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2 focus:text-black">
        Skip to content
      </a>
      <header
        className="sticky z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90"
        style={{ top: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
          <Link to="/" className="mr-auto flex items-center gap-2 rounded-lg font-extrabold tracking-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">US</span>
            <span>APUSH Review</span>
          </Link>
          <nav aria-label="Main" className="hidden gap-1 sm:flex">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60 ${
                    isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <button type="button" onClick={toggleMute} className="btn-ghost h-11 w-11 !px-0" aria-label={muted ? 'Turn sound effects on' : 'Mute sound effects'} aria-pressed={!muted}>
            {muted ? <MuteIcon /> : <VolumeIcon />}
          </button>
          <button type="button" onClick={() => setDark(!dark)} className="btn-ghost h-11 w-11 !px-0" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl px-4 pb-28 pt-4 sm:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/diagnostic" element={<Diagnostic />} />
              <Route path="/flashcards" element={<Flashcards />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>

      <nav
        aria-label="Bottom"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-indigo-400/60 ${
                  isActive ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'
                }`
              }
            >
              <Icon width={22} height={22} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </MotionConfig>
  );
}
