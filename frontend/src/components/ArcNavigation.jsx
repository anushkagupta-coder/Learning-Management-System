import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookMarked,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  Lock,
  MessageSquare,
  Newspaper,
  PartyPopper,
  Trophy,
} from 'lucide-react';

export const ARC_MODULES = [
  {
    id: 'papers',
    label: 'Previous Year Papers',
    shortTag: 'MOD_01',
    icon: FileText,
    ready: true,
    accent: 'from-indigo-500 to-blue-500',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    shortTag: 'MOD_02',
    icon: CalendarDays,
    ready: true,
    accent: 'from-violet-500 to-purple-500',
  },
  {
    id: 'streaks',
    label: 'Learning Streaks',
    shortTag: 'MOD_03',
    icon: Flame,
    ready: false,
    accent: 'from-amber-500 to-orange-500',
  },
  {
    id: 'placements',
    label: 'Placements',
    shortTag: 'MOD_04',
    icon: Briefcase,
    ready: false,
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'community',
    label: 'Community',
    shortTag: 'MOD_05',
    icon: MessageSquare,
    ready: false,
    accent: 'from-pink-500 to-rose-500',
  },
  {
    id: 'notes',
    label: 'Notes Library',
    shortTag: 'MOD_06',
    icon: BookMarked,
    ready: false,
    accent: 'from-sky-500 to-indigo-500',
  },
  {
    id: 'news',
    label: 'News & Updates',
    shortTag: 'MOD_07',
    icon: Newspaper,
    ready: false,
    accent: 'from-cyan-500 to-blue-500',
  },
  {
    id: 'tests',
    label: 'Mock Tests',
    shortTag: 'MOD_08',
    icon: Trophy,
    ready: false,
    accent: 'from-fuchsia-500 to-purple-600',
  },
  {
    id: 'timetable',
    label: 'Timetable',
    shortTag: 'MOD_02',
    icon: Clock,
    ready: true,
    accent: 'from-teal-500 to-emerald-500',
  },
  {
    id: 'events',
    label: 'Campus Events',
    shortTag: 'MOD_10',
    icon: PartyPopper,
    ready: false,
    accent: 'from-orange-500 to-red-500',
  },
];

export default function ArcNavigation({ activeModule, onSelectModule }) {
  const scrollRef = useRef(null);
  const cardRefs = useRef([]);
  const [pointerX, setPointerX] = useState(null);
  const [cardPositions, setCardPositions] = useState([]);

  const updatePositions = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const center = containerRect.left + containerRect.width / 2;

    const next = cardRefs.current.map((el) => {
      if (!el) return { centerX: 0, normOffset: 0 };
      const rect = el.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const normOffset = Math.max(-1.4, Math.min(1.4, (cardCenter - center) / (containerRect.width * 0.5)));
      return { centerX: cardCenter, normOffset };
    });
    setCardPositions(next);
  }, []);

  useEffect(() => {
    updatePositions();
    window.addEventListener('resize', updatePositions);
    return () => window.removeEventListener('resize', updatePositions);
  }, [updatePositions]);

  const scrollByAmount = (delta) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Interactive Arc Navigation"
      className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 pt-4 pb-6 shadow-sm backdrop-blur-xl"
    >
      {/* Subtle semicircular arc guide backdrop */}
      <div className="pointer-events-none absolute inset-x-10 top-6 h-24 rounded-[100%] border-t border-dashed border-indigo-500/20" />

      <div className="mb-2 flex items-center justify-between px-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
          <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--text-secondary)] uppercase">
            ARC_NAV // MODULE_ORBIT
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByAmount(-240)}
            aria-label="Scroll modules left"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:border-indigo-500/50 hover:text-indigo-500"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(240)}
            aria-label="Scroll modules right"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:border-indigo-500/50 hover:text-indigo-500"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={updatePositions}
        onMouseMove={(e) => setPointerX(e.clientX)}
        onMouseLeave={() => setPointerX(null)}
        className="no-scrollbar relative flex items-center gap-3 overflow-x-auto px-6 pt-5 pb-6 scroll-smooth"
      >
        {ARC_MODULES.map((mod, idx) => {
          const Icon = mod.icon;
          const isActive = activeModule === mod.id;
          const pos = cardPositions[idx] || { centerX: 0, normOffset: 0 };

          // Semicircular arc: center cards sit slightly higher, outer cards dip gently & tilt
          const arcDrop = Math.pow(pos.normOffset, 2) * 20;
          const arcTilt = pos.normOffset * 4.5;

          // Cursor proximity scaling (hover-capable pointer)
          let proximityBoost = 0;
          if (pointerX !== null && pos.centerX > 0) {
            const distance = Math.abs(pointerX - pos.centerX);
            const radius = 170;
            if (distance < radius) {
              proximityBoost = (1 - distance / radius) * 0.16;
            }
          }

          const targetScale = isActive ? 1.12 : 0.94 + proximityBoost;

          return (
            <motion.button
              key={mod.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectModule(mod)}
              animate={{
                y: isActive ? arcDrop - 6 : arcDrop,
                rotate: isActive ? 0 : arcTilt,
                scale: targetScale,
              }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className={`group relative flex w-36 shrink-0 flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                isActive
                  ? 'z-20 border-indigo-500 bg-gradient-to-br from-indigo-600/15 via-purple-600/10 to-transparent shadow-[0_0_26px_rgba(99,102,241,0.35)] dark:border-indigo-400'
                  : 'z-10 border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 hover:border-indigo-400/50'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${mod.accent} text-white shadow-sm`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                {mod.ready ? (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                    LIVE
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-500/15 px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--text-secondary)]">
                    <Lock className="h-2.5 w-2.5" />
                    SOON
                  </span>
                )}
              </div>

              <div className="mt-3 w-full">
                <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">{mod.shortTag}</p>
                <p className="mt-0.5 truncate text-xs font-semibold text-[var(--text-primary)]">
                  {mod.label}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
