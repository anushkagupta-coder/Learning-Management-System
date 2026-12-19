import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  PartyPopper,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function AppShell({ activeView, onNavigate, children }) {
  const { user, isAdmin, isFaculty, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'papers', label: 'Previous Year Papers', icon: FileText, badge: 'MOD 1' },
    { id: 'calendar', label: 'Academic Calendar', icon: CalendarDays, badge: 'MOD 2' },
    { id: 'timetable', label: 'Timetable', icon: Clock, badge: 'MOD 2' },
    { id: 'streaks', label: 'Learning Streaks', icon: Flame, badge: 'MOD 3' },
    { id: 'placements', label: 'Placements & Roadmaps', icon: Briefcase, badge: 'MOD 4' },
    { id: 'community', label: 'Community Forum', icon: MessageSquare, badge: 'MOD 5' },
    { id: 'notes', label: 'Notes & AI Studio', icon: BookMarked, badge: 'MOD 6' },
    { id: 'news', label: 'News & Updates', icon: Newspaper, badge: 'MOD 7' },
    { id: 'tests', label: 'Mock Tests', icon: Trophy, badge: 'MOD 8' },
    { id: 'events', label: 'Campus Events', icon: PartyPopper, badge: 'MOD 10' },
    { id: 'profile', label: 'My Profile', icon: UserCircle2 },
    ...(isFaculty || isAdmin
      ? [{ id: 'faculty-workspace', label: 'Faculty Hub', icon: GraduationCap, badge: 'FACULTY' }]
      : []),
    ...(isAdmin
      ? [
          { id: 'admin-users', label: 'Users, Analytics & Audit', icon: BarChart3, badge: 'ADMIN' },
          { id: 'admin-academics', label: 'Academic Setup', icon: Building2, badge: 'ADMIN' },
          { id: 'admin-papers', label: 'Paper Manager', icon: ShieldCheck, badge: 'ADMIN' },
          { id: 'admin-schedule', label: 'Schedule Manager', icon: CalendarDays, badge: 'ADMIN' },
          { id: 'admin-gamification', label: 'Badge Manager', icon: Award, badge: 'ADMIN' },
          { id: 'admin-placements', label: 'Placement Manager', icon: Briefcase, badge: 'ADMIN' },
          { id: 'admin-community', label: 'Community Moderation', icon: ShieldAlert, badge: 'ADMIN' },
          { id: 'admin-notes', label: 'Notes Manager', icon: BookMarked, badge: 'ADMIN' },
          { id: 'admin-news', label: 'News Publisher', icon: Newspaper, badge: 'ADMIN' },
          { id: 'admin-tests', label: 'Mock Test Manager', icon: Trophy, badge: 'ADMIN' },
          { id: 'admin-events', label: 'Event Manager', icon: PartyPopper, badge: 'ADMIN' },
        ]
      : []),
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold tracking-tight">College Connect</p>
            <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">v1.0 // ALL_MODULES</p>
          </div>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Primary Sidebar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono-tech text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{user?.fullName}</p>
          <p className="truncate text-[11px] text-[var(--text-secondary)]">{user?.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
              {isAdmin ? 'ADMIN' : isFaculty ? user?.employeeCode || 'FACULTY' : user?.rollNumber || 'STUDENT'}
            </span>
            {user?.xpPoints != null && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-amber-600 dark:text-amber-300">
                <Sparkles className="h-2.5 w-2.5" />
                {user.xpPoints} XP • LVL {user.currentLevel}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-68 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1 text-[var(--text-secondary)]"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-[var(--border-subtle)] p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                {isAdmin
                  ? 'PORTAL // ADMIN_CONSOLE'
                  : isFaculty
                    ? 'PORTAL // FACULTY_HUB'
                    : 'PORTAL // STUDENT_HUB'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.departmentName && (
              <span className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] sm:inline-flex">
                {user.departmentName} • Sem {user.semesterNumber}
              </span>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
