import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  Award,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCode2,
  Flag,
  Lock,
  MapPin,
  Newspaper,
  Pin,
  PlayCircle,
  Search,
  Sparkles,
  Trophy,
  Unlock,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEWS_TYPE_LABELS = {
  COMPANY_ANNOUNCEMENT: 'Company Announcement',
  INTERNSHIP: 'Internship',
  JOB_OPENING: 'Job Opening',
  CAMPUS_DRIVE: 'Campus Drive',
  INTERVIEW_EXPERIENCE: 'Interview Experience',
};

const RESOURCE_CATEGORIES = [
  { value: 'APTITUDE', label: 'Aptitude' },
  { value: 'DSA', label: 'DSA' },
  { value: 'JAVA', label: 'Java' },
  { value: 'SQL_DBMS', label: 'SQL & DBMS' },
  { value: 'OPERATING_SYSTEMS', label: 'Operating Systems' },
  { value: 'COMPUTER_NETWORKS', label: 'Computer Networks' },
  { value: 'OOP', label: 'OOP Concepts' },
  { value: 'HR_INTERVIEW', label: 'HR Interview' },
  { value: 'RESUME_PREP', label: 'Resume Prep' },
  { value: 'TECHNICAL_INTERVIEW', label: 'Technical Questions' },
];

export default function PlacementsPage() {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('roadmaps');
  const [selectedPathId, setSelectedPathId] = useState(null);
  const [expandedSkillId, setExpandedSkillId] = useState(null);
  const [skillNotes, setSkillNotes] = useState({});
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // News filters
  const [newsType, setNewsType] = useState('');
  const [newsDeptId, setNewsDeptId] = useState('');
  const [newsQuery, setNewsQuery] = useState('');
  const [expandedNewsId, setExpandedNewsId] = useState(null);

  // Resource filters
  const [resCategory, setResCategory] = useState('');
  const [resDifficulty, setResDifficulty] = useState('');
  const [resQuery, setResQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: roadmaps = [], isLoading: roadmapsLoading } = useQuery({
    queryKey: ['placement-roadmaps'],
    queryFn: async () => (await apiClient.get('/placements/roadmaps')).data,
  });

  const activePath = useMemo(() => {
    if (roadmaps.length === 0) return null;
    if (selectedPathId) {
      const found = roadmaps.find((p) => p.id === selectedPathId);
      if (found) return found;
    }
    return roadmaps.find((p) => p.enrolled) || roadmaps[0];
  }, [roadmaps, selectedPathId]);

  const { data: newsList = [], isLoading: newsLoading } = useQuery({
    queryKey: ['placement-news', newsType, newsDeptId, newsQuery],
    queryFn: async () =>
      (
        await apiClient.get('/placements/news', {
          params: {
            newsType: newsType || undefined,
            departmentId: newsDeptId || undefined,
            q: newsQuery.trim() || undefined,
          },
        })
      ).data,
    enabled: tab === 'news',
  });

  const { data: resources = [], isLoading: resLoading } = useQuery({
    queryKey: ['placement-resources', resCategory, resDifficulty, resQuery, bookmarkedOnly],
    queryFn: async () =>
      (
        await apiClient.get('/placements/resources', {
          params: {
            category: resCategory || undefined,
            difficulty: resDifficulty || undefined,
            q: resQuery.trim() || undefined,
            bookmarkedOnly,
          },
        })
      ).data,
    enabled: tab === 'resources',
  });

  const enrollMutation = useMutation({
    mutationFn: async (pathId) => (await apiClient.post(`/placements/roadmaps/${pathId}/enroll`)).data,
    onSuccess: (updated) => {
      setSelectedPathId(updated.id);
      setFeedback({ type: 'success', message: `Enrolled in "${updated.title}"! Level 1 is now unlocked.` });
      queryClient.invalidateQueries({ queryKey: ['placement-roadmaps'] });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not enroll in roadmap.' });
    },
  });

  const toggleSkillMutation = useMutation({
    mutationFn: async ({ skill, completed }) => {
      if (completed) {
        return (await apiClient.delete(`/placements/roadmaps/skills/${skill.id}/complete`)).data;
      }
      return (
        await apiClient.post(`/placements/roadmaps/skills/${skill.id}/complete`, {
          submissionNote: skillNotes[skill.id] || null,
        })
      ).data;
    },
    onSuccess: (_data, vars) => {
      setFeedback({
        type: 'success',
        message: vars.completed
          ? `Unmarked "${vars.skill.title}".`
          : `Completed "${vars.skill.title}"! Progress & XP updated.`,
      });
      queryClient.invalidateQueries({ queryKey: ['placement-roadmaps'] });
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
      refreshUser();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not update skill progress.' });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ id, bookmarked }) => {
      if (bookmarked) {
        await apiClient.delete(`/placements/resources/${id}/bookmark`);
      } else {
        await apiClient.post(`/placements/resources/${id}/bookmark`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['placement-resources'] });
    },
  });

  const studyMutation = useMutation({
    mutationFn: async (res) => {
      await apiClient.post(`/placements/resources/${res.id}/study`);
      return res;
    },
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        message: `Logged revision for "${res.title}" (+20 XP toward today's streak)!`,
      });
      queryClient.invalidateQueries({ queryKey: ['gamification-me'] });
      refreshUser();
    },
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-emerald-500/12 via-teal-500/10 to-transparent p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 font-mono-tech text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
              <Briefcase className="h-3.5 w-3.5" />
              <span>MOD_04 // PLACEMENT PREPARATION &amp; CAREER QUESTS</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Placement Hub &amp; Interactive Career Roadmaps
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Level up through game-like career journeys, track campus placement drives, and master core interview topics.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'roadmaps', label: 'Career Roadmaps', icon: Compass },
              { id: 'news', label: 'Placement News', icon: Newspaper },
              { id: 'resources', label: 'Prep Resources', icon: BookOpen },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFeedback({ type: '', message: '' });
                    setTab(item.id);
                  }}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500/40'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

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

      {/* TAB 1: INTERACTIVE GAME-LIKE CAREER ROADMAPS */}
      {tab === 'roadmaps' && (
        <div className="space-y-6">
          {roadmapsLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading career roadmaps...
            </div>
          ) : roadmaps.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No career roadmaps published yet. Administrators can create roadmaps in <strong>Placement Manager</strong>.
            </div>
          ) : (
            <>
              {/* Career Path Selector Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {roadmaps.map((path) => {
                  const selected = activePath?.id === path.id;
                  return (
                    <button
                      key={path.id}
                      type="button"
                      onClick={() => setSelectedPathId(path.id)}
                      className={`flex flex-col justify-between rounded-3xl border p-5 text-left transition ${
                        selected
                          ? 'border-emerald-500 bg-gradient-to-br from-emerald-500/12 via-teal-500/5 to-transparent shadow-[0_0_24px_rgba(16,185,129,0.18)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                            {path.jobRole}
                          </span>
                          {path.enrolled ? (
                            <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                              ENROLLED • {path.progressPercent}%
                            </span>
                          ) : (
                            <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                              {path.totalLevels} LEVELS
                            </span>
                          )}
                        </div>
                        <h2 className="mt-3 font-display text-lg font-extrabold">{path.title}</h2>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{path.description}</p>
                      </div>

                      <div className="mt-4">
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                            style={{ width: `${path.progressPercent}%` }}
                          />
                        </div>
                        <p className="mt-1.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                          {path.completedSkills}/{path.totalSkills} skills • {path.completedLevels}/{path.totalLevels}{' '}
                          levels cleared
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Game Map Journey */}
              {activePath && (
                <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
                  <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                          QUEST MAP // {activePath.jobRole}
                        </span>
                        <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                          {activePath.completedSkills} / {activePath.totalSkills} Skills Mastered
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-extrabold">{activePath.title}</h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">{activePath.description}</p>
                    </div>

                    {!activePath.enrolled ? (
                      <button
                        type="button"
                        onClick={() => enrollMutation.mutate(activePath.id)}
                        disabled={enrollMutation.isPending}
                        className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:brightness-105 disabled:opacity-60"
                      >
                        <Flag className="h-4 w-4" />
                        <span>{enrollMutation.isPending ? 'Enrolling...' : 'Enroll & Unlock Level 1'}</span>
                      </button>
                    ) : (
                      <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5">
                        <Trophy className="h-5 w-5 text-emerald-500" />
                        <div>
                          <p className="font-mono-tech text-[10px] text-[var(--text-secondary)] uppercase">
                            Quest Progress
                          </p>
                          <p className="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-300">
                            {activePath.progressPercent}% Complete
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Visual Winding Road of Levels */}
                  <div className="relative mt-8 space-y-8 pl-6 sm:pl-10">
                    {/* Vertical Glowing Road Spine */}
                    <div className="pointer-events-none absolute top-4 bottom-4 left-3 w-1 rounded-full bg-[var(--bg-elevated)] sm:left-5">
                      <div
                        className="w-full rounded-full bg-gradient-to-b from-emerald-500 via-teal-400 to-indigo-500 transition-all duration-500"
                        style={{ height: `${activePath.progressPercent}%` }}
                      />
                    </div>

                    {activePath.levels.map((level, idx) => {
                      const isLocked = !level.unlocked;
                      const isDone = level.completed;

                      return (
                        <motion.div
                          key={level.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.04 }}
                          className={`relative rounded-3xl border p-5 transition ${
                            isDone
                              ? 'border-emerald-500/45 bg-emerald-500/8'
                              : isLocked
                                ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 opacity-75'
                                : 'border-indigo-500/45 bg-indigo-500/5 shadow-sm'
                          }`}
                        >
                          {/* Milestone Node on the Road */}
                          <div
                            className={`absolute top-6 -left-7 flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono-tech text-xs font-bold sm:-left-9 ${
                              isDone
                                ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.6)]'
                                : isLocked
                                  ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                                  : 'border-indigo-400 bg-indigo-600 text-white shadow-[0_0_14px_rgba(99,102,241,0.6)]'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              level.levelOrder
                            )}
                          </div>

                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-tech text-[11px] font-bold text-[var(--text-secondary)]">
                                  CHECKPOINT {level.levelOrder}
                                </span>
                                {level.milestoneBadgeTitle && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                                    <Award className="h-3 w-3" />
                                    {level.milestoneBadgeTitle}
                                  </span>
                                )}
                                {isLocked ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                    <Lock className="h-2.5 w-2.5" />
                                    {activePath.enrolled
                                      ? 'Complete previous level to unlock'
                                      : 'Enroll to start'}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                                    <Unlock className="h-2.5 w-2.5" />
                                    {isDone ? 'MILESTONE CLEARED' : 'UNLOCKED'}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 font-display text-lg font-bold">{level.title}</h3>
                              {level.description && (
                                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{level.description}</p>
                              )}
                            </div>

                            <div className="shrink-0 text-left sm:text-right">
                              <p className="font-mono-tech text-xs font-bold">
                                {level.completedSkillsCount} / {level.totalSkillsCount} Skills
                              </p>
                              <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                Need {level.effectiveRequiredCount} to unlock next
                              </p>
                            </div>
                          </div>

                          {/* Skills Grid inside Level */}
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {level.skills.map((skill) => {
                              const isExpanded = expandedSkillId === skill.id;
                              return (
                                <div
                                  key={skill.id}
                                  className={`rounded-2xl border p-3.5 transition ${
                                    skill.completed
                                      ? 'border-emerald-500/45 bg-[var(--bg-surface)]'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedSkillId(isExpanded ? null : skill.id)}
                                      className="min-w-0 flex-1 text-left"
                                    >
                                      <p className="text-sm font-bold">{skill.title}</p>
                                      {skill.description && (
                                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                                          {skill.description}
                                        </p>
                                      )}
                                    </button>
                                    <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-amber-600 dark:text-amber-300">
                                      +{skill.xpReward} XP
                                    </span>
                                  </div>

                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedSkillId(isExpanded ? null : skill.id)}
                                      className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                                    >
                                      {isExpanded ? 'Hide resources' : 'Resources & assignment'}
                                    </button>

                                    <button
                                      type="button"
                                      disabled={isLocked || toggleSkillMutation.isPending}
                                      onClick={() =>
                                        toggleSkillMutation.mutate({ skill, completed: skill.completed })
                                      }
                                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                        skill.completed
                                          ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                          : 'bg-indigo-600 text-white hover:bg-indigo-500'
                                      }`}
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      <span>{skill.completed ? 'Completed' : 'Mark Complete'}</span>
                                    </button>
                                  </div>

                                  {isExpanded && (
                                    <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                                      <div className="flex flex-wrap gap-2">
                                        {skill.videoUrl && (
                                          <a
                                            href={skill.videoUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold hover:border-indigo-500/40"
                                          >
                                            <PlayCircle className="h-3.5 w-3.5 text-rose-500" />
                                            Video Lesson
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        )}
                                        {skill.docsUrl && (
                                          <a
                                            href={skill.docsUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold hover:border-indigo-500/40"
                                          >
                                            <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                                            Documentation
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        )}
                                      </div>

                                      {skill.practicalAssignment && (
                                        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5">
                                          <p className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold text-amber-700 uppercase dark:text-amber-300">
                                            <FileCode2 className="h-3.5 w-3.5" />
                                            Practical Assignment
                                          </p>
                                          <p className="mt-1 text-xs">{skill.practicalAssignment}</p>
                                        </div>
                                      )}

                                      {!isLocked && !skill.completed && (
                                        <input
                                          type="text"
                                          placeholder="Optional note or repo link for your assignment..."
                                          value={skillNotes[skill.id] || ''}
                                          onChange={(e) =>
                                            setSkillNotes({ ...skillNotes, [skill.id]: e.target.value })
                                          }
                                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs"
                                        />
                                      )}

                                      {skill.submissionNote && (
                                        <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                                          Your note: {skill.submissionNote}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: PLACEMENT NEWS & DRIVES */}
      {tab === 'news' && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                placeholder="Search company, role, or summary..."
                value={newsQuery}
                onChange={(e) => setNewsQuery(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
              />
            </div>

            <select
              value={newsType}
              onChange={(e) => setNewsType(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All News Categories</option>
              {Object.entries(NEWS_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={newsDeptId}
              onChange={(e) => setNewsDeptId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All Departments</option>
              {(catalog?.departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {newsLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading placement updates...
            </div>
          ) : newsList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No placement news matching your filters yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {newsList.map((item) => {
                const open = expandedNewsId === item.id;
                return (
                  <article
                    key={item.id}
                    className={`rounded-3xl border p-5 shadow-sm transition ${
                      item.pinned
                        ? 'border-emerald-500/45 bg-emerald-500/5'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                          {NEWS_TYPE_LABELS[item.newsType] || item.newsType}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-emerald-600 dark:text-emerald-300">
                          <Building2 className="h-3.5 w-3.5" />
                          {item.companyName}
                        </span>
                      </div>
                      {item.pinned && <Pin className="h-4 w-4 shrink-0 text-emerald-500" />}
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold">{item.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.summary}</p>

                    <div className="mt-3 flex flex-wrap gap-3 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {item.packageOrStipend && <span>CTC/Stipend: {item.packageOrStipend}</span>}
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {item.location}
                        </span>
                      )}
                      {item.applicationDeadline && (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                          <CalendarClock className="h-3 w-3" />
                          Deadline: {item.applicationDeadline}
                        </span>
                      )}
                    </div>

                    {open && (
                      <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                        <p className="whitespace-pre-line text-[var(--text-primary)]">{item.content}</p>
                        {item.eligibilityCriteria && (
                          <p className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-[var(--text-secondary)]">
                            <strong>Eligibility:</strong> {item.eligibilityCriteria}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setExpandedNewsId(open ? null : item.id)}
                        className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                      >
                        {open ? 'Show less' : 'Read full details'}
                      </button>

                      {item.externalUrl && (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <span>Apply / View</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PLACEMENT RESOURCES */}
      {tab === 'resources' && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                placeholder="Search DSA, Java, SQL, HR..."
                value={resQuery}
                onChange={(e) => setResQuery(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
              />
            </div>

            <select
              value={resCategory}
              onChange={(e) => setResCategory(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All Topics</option>
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={resDifficulty}
              onChange={(e) => setResDifficulty(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              <option value="">All Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={bookmarkedOnly}
                onChange={(e) => setBookmarkedOnly(e.target.checked)}
              />
              <span>Bookmarked Only</span>
            </label>
          </div>

          {resLoading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
              Loading placement resources...
            </div>
          ) : resources.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
              No placement preparation resources found.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {resources.map((res) => (
                <article
                  key={res.id}
                  className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-teal-600 dark:text-teal-300">
                        {res.category.replaceAll('_', ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => bookmarkMutation.mutate(res)}
                        className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-amber-500"
                        title={res.bookmarked ? 'Remove bookmark' : 'Bookmark resource'}
                      >
                        <Bookmark className={`h-4 w-4 ${res.bookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                      </button>
                    </div>

                    <h3 className="mt-2 font-display text-base font-bold">{res.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{res.description}</p>
                    {res.contentNotes && (
                      <p className="mt-2 rounded-xl bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-secondary)]">
                        {res.contentNotes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {res.difficulty} {res.estimatedMinutes ? `• ${res.estimatedMinutes}m` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      {res.resourceUrl && (
                        <a
                          href={res.resourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold hover:border-indigo-500/40"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => studyMutation.mutate(res)}
                        disabled={studyMutation.isPending}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                      >
                        <Sparkles className="h-3 w-3" />
                        Log Study
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
