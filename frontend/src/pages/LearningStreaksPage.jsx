import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Flame,
  Lock,
  Plus,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ACTIVITY_TYPES = [
  { value: 'STUDY_SESSION', label: 'Study Session', xp: 25 },
  { value: 'TOPIC_REVISION', label: 'Topic Revision', xp: 20 },
  { value: 'PAPER_SOLVED', label: 'Solved Question Paper', xp: 30 },
  { value: 'QUIZ_COMPLETED', label: 'Completed Quiz', xp: 35 },
  { value: 'ROADMAP_SKILL', label: 'Roadmap Skill Practice', xp: 30 },
];

const CRITERIA_LABELS = {
  STREAK_DAYS: 'Day Streak',
  TOTAL_ACTIVE_DAYS: 'Active Days',
  TOTAL_ACTIVITIES: 'Activities Completed',
  TOTAL_XP: 'Total XP',
  QUIZ_COUNT: 'Quizzes Completed',
};

export default function LearningStreaksPage() {
  const { isAdmin, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [activityForm, setActivityForm] = useState({
    activityType: 'STUDY_SESSION',
    title: '',
    durationMinutes: '45',
    notes: '',
  });
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalForm, setGoalForm] = useState({ dailyGoalActivities: 2, dailyGoalXp: 40 });
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [unlockedToast, setUnlockedToast] = useState([]);

  const { data: summary, isLoading } = useQuery({
    queryKey: ['gamification-me'],
    queryFn: async () => (await apiClient.get('/gamification/me')).data,
  });

  const logMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/gamification/activities', {
          activityType: activityForm.activityType,
          title: activityForm.title.trim(),
          durationMinutes: activityForm.durationMinutes ? Number(activityForm.durationMinutes) : null,
          notes: activityForm.notes.trim() || null,
        })
      ).data,
    onSuccess: (res) => {
      setActivityForm({ activityType: 'STUDY_SESSION', title: '', durationMinutes: '45', notes: '' });
      setFeedback({
        type: 'success',
        message: `Logged "${res.activity?.title}" (+${res.activity?.xpEarned || 0} XP). Current streak: ${res.currentStreakDays} day(s)!`,
      });
      if (res.newlyUnlocked?.length > 0) {
        setUnlockedToast(res.newlyUnlocked);
      }
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
      refreshUser();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to log learning activity.',
      });
    },
  });

  const goalMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.put('/gamification/goal', {
          dailyGoalActivities: Number(goalForm.dailyGoalActivities),
          dailyGoalXp: Number(goalForm.dailyGoalXp),
        })
      ).data,
    onSuccess: () => {
      setGoalOpen(false);
      setFeedback({ type: 'success', message: 'Daily learning goal updated.' });
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Could not update daily goal.',
      });
    },
  });

  const openGoalEditor = () => {
    setGoalForm({
      dailyGoalActivities: summary?.dailyGoalActivities ?? 2,
      dailyGoalXp: summary?.dailyGoalXp ?? 40,
    });
    setGoalOpen((prev) => !prev);
  };

  if (isLoading || !summary) {
    return (
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
        Loading your learning streaks and XP progress...
      </div>
    );
  }

  const levelPct = Math.min(100, Math.round((summary.xpIntoLevel / summary.xpForNextLevel) * 100));
  const activityGoalPct = Math.min(
    100,
    Math.round((summary.todayActivitiesCount / Math.max(1, summary.dailyGoalActivities)) * 100)
  );
  const xpGoalPct = Math.min(
    100,
    Math.round((summary.todayXpEarned / Math.max(1, summary.dailyGoalXp)) * 100)
  );
  const maxWeekXp = Math.max(40, ...summary.weeklyProgress.map((d) => d.xpEarned));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-amber-500/12 via-orange-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-amber-600 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              <span>MOD_03 // LEARNING STREAKS &amp; GAMIFICATION</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Consistency Engine &amp; Milestones
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Streaks count meaningful study actions—paper previews, solved sets, quizzes, and roadmap skills. Your
              progress is private to you.
            </p>
          </div>

          <button
            type="button"
            onClick={openGoalEditor}
            className="inline-flex items-center gap-2 self-start rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold transition hover:border-amber-500/50"
          >
            <Target className="h-4 w-4 text-amber-500" />
            <span>{goalOpen ? 'Close Goal Editor' : 'Customize Daily Goal'}</span>
          </button>
        </div>

        {goalOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goalMutation.mutate();
            }}
            className="mt-5 grid gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Daily Activities Target</label>
              <input
                type="number"
                min={1}
                max={20}
                value={goalForm.dailyGoalActivities}
                onChange={(e) => setGoalForm({ ...goalForm, dailyGoalActivities: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Daily XP Target</label>
              <input
                type="number"
                min={10}
                max={500}
                step={5}
                value={goalForm.dailyGoalXp}
                onChange={(e) => setGoalForm({ ...goalForm, dailyGoalXp: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={goalMutation.isPending}
              className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
            >
              {goalMutation.isPending ? 'Saving...' : 'Save Daily Goal'}
            </button>
          </form>
        )}
      </section>

      {isAdmin && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-700 dark:text-indigo-200">
          You are viewing the student gamification preview with your own account. To create or manage achievement
          badges for students, open <strong>Badge Manager</strong> in the sidebar.
        </div>
      )}

      {feedback.message && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {unlockedToast.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-xs"
        >
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-500" />
            <div>
              <p className="font-bold text-amber-700 dark:text-amber-200">
                Achievement Unlocked: {unlockedToast.map((a) => a.title).join(', ')}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Bonus XP added automatically to your level progression!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUnlockedToast([])}
            className="font-semibold text-amber-700 hover:underline dark:text-amber-300"
          >
            Dismiss
          </button>
        </motion.div>
      )}

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">Current Streak</p>
            <Flame className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">
            {summary.currentStreakDays} <span className="text-sm font-medium text-[var(--text-secondary)]">days</span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Longest: {summary.longestStreakDays} days</p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">Level &amp; XP</p>
            <Sparkles className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">
            LVL {summary.currentLevel}
            <span className="ml-2 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
              {summary.totalXp} XP
            </span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
              style={{ width: `${levelPct}%` }}
            />
          </div>
          <p className="mt-1 font-mono-tech text-[10px] text-[var(--text-secondary)]">
            {summary.xpIntoLevel} / {summary.xpForNextLevel} XP to Level {summary.currentLevel + 1}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">Today&apos;s Goal</p>
            {summary.dailyGoalCompleted ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            ) : (
              <Target className="h-5 w-5 text-violet-500" />
            )}
          </div>
          <p className="mt-2 font-display text-xl font-extrabold">
            {summary.todayActivitiesCount}/{summary.dailyGoalActivities} activities • {summary.todayXpEarned}/
            {summary.dailyGoalXp} XP
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className={`h-full rounded-full transition-all ${
                summary.dailyGoalCompleted ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.max(activityGoalPct, xpGoalPct)}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {summary.dailyGoalCompleted ? 'Daily target achieved!' : 'Keep going to hit today’s target.'}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">Lifetime Totals</p>
            <Zap className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">{summary.totalActivitiesCompleted}</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Across {summary.totalActiveDays} active learning day(s)
          </p>
        </div>
      </div>

      {/* Log Learning Activity + 7-Day Weekly Progress */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Plus className="h-4 w-4 text-amber-500" />
            <span>Log Meaningful Learning Activity</span>
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Record completed study sessions, solved papers, or revisions to maintain your streak and earn XP.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              logMutation.mutate();
            }}
            className="mt-4 space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Activity Type</label>
              <select
                value={activityForm.activityType}
                onChange={(e) => setActivityForm({ ...activityForm, activityType: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label} (+{t.xp} XP)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">What did you complete?</label>
              <input
                type="text"
                minLength={3}
                maxLength={180}
                required
                placeholder="e.g., Solved OS Deadlocks PYQ & revised Banker's Algo"
                value={activityForm.title}
                onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Duration (mins)</label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={activityForm.durationMinutes}
                  onChange={(e) => setActivityForm({ ...activityForm, durationMinutes: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Quick Notes (optional)</label>
                <input
                  type="text"
                  maxLength={500}
                  placeholder="Key takeaways..."
                  value={activityForm.notes}
                  onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={logMutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-60"
            >
              <Flame className="h-4 w-4" />
              <span>{logMutation.isPending ? 'Logging Activity...' : 'Log Activity & Claim XP'}</span>
            </button>
          </form>
        </section>

        <section className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <span>30-Day Streak Calendar</span>
              </h2>
              <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">LAST 30 DAYS</span>
            </div>

            <div className="mt-4 grid grid-cols-10 gap-2 sm:grid-cols-15">
              {summary.streakCalendar.map((day) => {
                const intensity =
                  day.activityCount === 0
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                    : day.activityCount === 1
                      ? 'bg-amber-500/35 border-amber-500/40'
                      : day.activityCount === 2
                        ? 'bg-amber-500/65 border-amber-500/70'
                        : 'bg-orange-500 border-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.4)]';
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.activityCount} activities (${day.xpEarned} XP)`}
                    className={`flex aspect-square items-center justify-center rounded-lg border font-mono-tech text-[10px] ${intensity}`}
                  >
                    {day.date.slice(-2)}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">7-Day Weekly XP Output</h3>
              <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {summary.weeklyProgress.reduce((acc, d) => acc + d.xpEarned, 0)} XP THIS WEEK
              </span>
            </div>
            <div className="mt-3 grid grid-cols-7 items-end gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
              {summary.weeklyProgress.map((d) => {
                const hPct = d.xpEarned === 0 ? 6 : Math.max(14, Math.round((d.xpEarned / maxWeekXp) * 100));
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1.5">
                    <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {d.xpEarned > 0 ? `${d.xpEarned}` : '0'}
                    </span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        className={`w-6 rounded-t-lg transition-all ${
                          d.xpEarned > 0 ? 'bg-gradient-to-t from-amber-500 to-orange-400' : 'bg-slate-400/20'
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Achievements & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Award className="h-4 w-4 text-amber-500" />
              <span>Achievement Badges</span>
            </h2>
            <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
              {summary.achievements.filter((a) => a.unlocked).length} / {summary.achievements.length} UNLOCKED
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {summary.achievements.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No achievement badges configured yet. Admins can define badges from Badge Manager.
              </p>
            ) : (
              summary.achievements.map((badge) => (
                <div
                  key={badge.id}
                  className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 ${
                    badge.unlocked
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        badge.unlocked ? 'bg-amber-500 text-slate-950' : 'bg-slate-500/15 text-[var(--text-secondary)]'
                      }`}
                    >
                      {badge.unlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{badge.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{badge.description}</p>
                      <p className="mt-1 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                        Goal: {badge.thresholdValue} {CRITERIA_LABELS[badge.criteriaType] || badge.criteriaType} • +
                        {badge.xpReward} XP
                      </p>
                    </div>
                  </div>
                  {badge.unlocked && (
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                      UNLOCKED
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <BookOpen className="h-4 w-4 text-indigo-500" />
            <span>Recent Learning Activity Log</span>
          </h2>

          <div className="mt-4 space-y-2.5">
            {summary.recentActivities.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                No activities logged yet. Preview a paper or log your first study session to start your streak!
              </p>
            ) : (
              summary.recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{act.title}</p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {act.activityDate} • {act.activityType.replaceAll('_', ' ')}
                      {act.durationMinutes ? ` • ${act.durationMinutes}m` : ''}
                    </p>
                    {act.notes && <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{act.notes}</p>}
                  </div>
                  <span className="shrink-0 rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono-tech text-xs font-bold text-amber-600 dark:text-amber-300">
                    +{act.xpEarned} XP
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
