import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Cpu, GraduationCap, Sparkles, Terminal } from 'lucide-react';

const MESSAGES = [
  'Initializing your learning environment...',
  'Syncing your academic universe...',
  'Compiling your next achievement...',
  'Preparing your next milestone...',
  'Your next level awaits.',
];

export default function LoadingScreen({ label }) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-6">
      {/* Subtle floating academic/tech icons */}
      <motion.div
        animate={{ y: [0, -14, 0], opacity: [0.25, 0.5, 0.25] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/4 left-1/4 text-indigo-500/30"
      >
        <GraduationCap className="h-10 w-10" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 14, 0], opacity: [0.2, 0.45, 0.2] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute right-1/4 bottom-1/4 text-purple-500/30"
      >
        <BookOpen className="h-9 w-9" />
      </motion.div>
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/3 right-1/3 text-blue-500/25"
      >
        <Cpu className="h-8 w-8" />
      </motion.div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30">
          <Sparkles className="h-7 w-7" />
        </div>

        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span className="font-mono-tech">COLLEGE_CONNECT // BOOT_SEQ</span>
        </div>

        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">
          {label || MESSAGES[msgIndex]}
        </h2>

        {/* Animated progress line */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-950/10 dark:bg-white/10">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"
          />
        </div>

        <div className="mt-4 flex items-center gap-1.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
          <Terminal className="h-3.5 w-3.5 text-indigo-500" />
          <span>verifying session &amp; academic modules...</span>
        </div>
      </div>
    </div>
  );
}
