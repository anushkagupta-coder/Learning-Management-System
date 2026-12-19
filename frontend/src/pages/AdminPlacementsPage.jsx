import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Briefcase,
  Compass,
  Newspaper,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';

const NEWS_TYPES = [
  'COMPANY_ANNOUNCEMENT',
  'INTERNSHIP',
  'JOB_OPENING',
  'CAMPUS_DRIVE',
  'INTERVIEW_EXPERIENCE',
];

const RESOURCE_CATEGORIES = [
  'APTITUDE',
  'DSA',
  'JAVA',
  'SQL_DBMS',
  'OPERATING_SYSTEMS',
  'COMPUTER_NETWORKS',
  'OOP',
  'HR_INTERVIEW',
  'RESUME_PREP',
  'TECHNICAL_INTERVIEW',
];

const BLUEPRINT_ROADMAPS = [
  {
    title: 'Java Backend Developer',
    jobRole: 'Backend Engineer',
    description: 'End-to-end game-like roadmap from Core Java and PostgreSQL to Spring Boot microservices and system design.',
    accentTheme: 'emerald',
    levels: [
      {
        title: 'Level 1 – Java Fundamentals',
        description: 'Master core Java syntax, OOP design, collections, and concurrency.',
        milestoneBadgeTitle: 'Java Core Explorer',
        skills: [
          { title: 'OOP Principles & Design', description: 'Encapsulation, inheritance, polymorphism, SOLID principles.', practicalAssignment: 'Build a modular Library Management domain model in Java.' },
          { title: 'Collections Framework', description: 'List, Set, Map, Queue, HashMap internals and comparators.', practicalAssignment: 'Implement an LRU cache using LinkedHashMap.' },
          { title: 'Exception Handling', description: 'Checked vs unchecked exceptions, custom exception hierarchies.', practicalAssignment: 'Create a validation exception handler for a CLI app.' },
          { title: 'Multithreading & Concurrency', description: 'Threads, Executors, CompletableFuture, synchronization.', practicalAssignment: 'Simulate a producer-consumer job queue with ExecutorService.' },
        ],
      },
      {
        title: 'Level 2 – Database Fundamentals',
        description: 'Relational modeling, SQL querying, and PostgreSQL performance.',
        milestoneBadgeTitle: 'SQL Architect',
        skills: [
          { title: 'SQL & Relational Modeling', description: 'Normalization, foreign keys, constraints, and DDL/DML.', practicalAssignment: 'Design an ER schema for a college placement portal.' },
          { title: 'PostgreSQL & Joins', description: 'Inner, left, window functions, CTEs, and aggregations.', practicalAssignment: 'Write 10 analytical queries using CTEs and window functions.' },
          { title: 'Indexing & Query Tuning', description: 'B-Tree indexes, EXPLAIN ANALYZE, avoiding N+1 queries.', practicalAssignment: 'Benchmark a 100k-row query before and after adding a composite index.' },
        ],
      },
      {
        title: 'Level 3 – Backend Development',
        description: 'Build production REST APIs secured with JWT in Spring Boot.',
        milestoneBadgeTitle: 'Spring Boot Builder',
        skills: [
          { title: 'Spring Boot & Dependency Injection', description: 'Auto-configuration, profiles, beans, and layered architecture.', practicalAssignment: 'Create a Spring Boot CRUD service with dev/prod profiles.' },
          { title: 'REST APIs & Validation', description: 'DTOs, Jakarta Bean Validation, pagination, global exception handlers.', practicalAssignment: 'Build paginated search APIs with structured error responses.' },
          { title: 'Spring Security & JWT', description: 'Stateless auth filters, BCrypt, RBAC with @PreAuthorize.', practicalAssignment: 'Implement student/admin JWT login and role-protected endpoints.' },
        ],
      },
      {
        title: 'Level 4 – Advanced Backend',
        description: 'Scale systems with caching, containers, and distributed architecture.',
        milestoneBadgeTitle: 'Systems Specialist',
        skills: [
          { title: 'Microservices Patterns', description: 'Service boundaries, API gateways, circuit breakers, async messaging.', practicalAssignment: 'Draw an event-driven architecture for order notifications.' },
          { title: 'Redis Caching', description: 'Cache-aside pattern, TTLs, rate limiting, session caching.', practicalAssignment: 'Add Redis caching to a read-heavy catalog endpoint.' },
          { title: 'Docker & System Design', description: 'Multi-stage Dockerfiles, Compose, load balancing, sharding.', practicalAssignment: 'Containerize a Spring Boot + Postgres stack with docker-compose.' },
        ],
      },
      {
        title: 'Level 5 – Interview Preparation',
        description: 'Crack coding rounds, system design, and behavioral interviews.',
        milestoneBadgeTitle: 'Placement Ready',
        skills: [
          { title: 'DSA Problem Solving', description: 'Arrays, trees, graphs, DP, sliding window, two pointers.', practicalAssignment: 'Solve 25 curated medium DSA problems on graphs and trees.' },
          { title: 'Backend Portfolio & Resume', description: 'Quantified impact bullets, clean GitHub READMEs, live demos.', practicalAssignment: 'Write a 1-page ATS-ready resume highlighting 2 backend projects.' },
          { title: 'Mock Interviews', description: 'Timed technical + HR walkthroughs with STAR stories.', practicalAssignment: 'Complete 2 peer or mentor mock interviews.' },
        ],
      },
    ],
  },
  {
    title: 'AI/ML Engineer',
    jobRole: 'Machine Learning Engineer',
    description: 'Progressive path from Python & math foundations through Deep Learning, LLMs, RAG, and MLOps.',
    accentTheme: 'indigo',
    levels: [
      {
        title: 'Level 1 – Python Fundamentals',
        description: 'Data structures, NumPy, Pandas, and clean scientific Python.',
        milestoneBadgeTitle: 'Python Pioneer',
        skills: [
          { title: 'Python & NumPy Vectorization', description: 'List comprehensions, broadcasting, matrix ops.', practicalAssignment: 'Implement cosine similarity from scratch using NumPy.' },
          { title: 'Pandas Data Wrangling', description: 'DataFrames, missing value imputation, group-by pipelines.', practicalAssignment: 'Clean and analyze a placement dataset with Pandas.' },
        ],
      },
      {
        title: 'Level 2 – Mathematics and Statistics',
        description: 'Linear algebra, multivariable calculus, probability, hypothesis testing.',
        milestoneBadgeTitle: 'Quant Thinker',
        skills: [
          { title: 'Linear Algebra & Gradients', description: 'Eigenvalues, SVD, partial derivatives, gradient descent.', practicalAssignment: 'Implement gradient descent for linear regression in pure Python.' },
          { title: 'Probability & Distributions', description: 'Bayes theorem, Gaussian/Binomial distributions, p-values.', practicalAssignment: 'Run an A/B test simulation using SciPy.' },
        ],
      },
      {
        title: 'Level 3 – Machine Learning',
        description: 'Supervised & unsupervised learning with Scikit-Learn.',
        milestoneBadgeTitle: 'ML Practitioner',
        skills: [
          { title: 'Classical ML Algorithms', description: 'Regression, Decision Trees, Random Forests, XGBoost, k-Means.', practicalAssignment: 'Train and cross-validate a student placement predictor.' },
          { title: 'Feature Engineering & Evaluation', description: 'ROC-AUC, F1, precision-recall, leakage prevention.', practicalAssignment: 'Build a reproducible Scikit-Learn Pipeline with GridSearchCV.' },
        ],
      },
      {
        title: 'Level 4 – Deep Learning',
        description: 'Neural networks, PyTorch, CNNs, and regularization.',
        milestoneBadgeTitle: 'Neural Architect',
        skills: [
          { title: 'PyTorch & Backpropagation', description: 'Tensors, autograd, custom Dataset/DataLoader, AdamW.', practicalAssignment: 'Train an MLP image classifier in PyTorch.' },
          { title: 'CNNs & Sequence Models', description: 'Convolutions, ResNets, RNNs/LSTMs, dropout, batch norm.', practicalAssignment: 'Fine-tune a pretrained ResNet on a custom image folder.' },
        ],
      },
      {
        title: 'Level 5 – NLP and Transformers',
        description: 'Attention mechanisms, BERT/GPT architectures, HuggingFace.',
        milestoneBadgeTitle: 'Transformer Specialist',
        skills: [
          { title: 'Self-Attention & Transformers', description: 'Tokenization, positional encoding, multi-head attention.', practicalAssignment: 'Fine-tune DistilBERT for academic doubt classification.' },
        ],
      },
      {
        title: 'Level 6 – LLMs and RAG',
        description: 'Prompt engineering, embeddings, vector databases, evaluation.',
        milestoneBadgeTitle: 'LLM Engineer',
        skills: [
          { title: 'Embeddings & Vector Search', description: 'Chunking strategies, pgvector/FAISS, hybrid retrieval.', practicalAssignment: 'Build a PDF Q&A prototype grounded in lecture notes.' },
          { title: 'RAG Pipelines & Guardrails', description: 'Citations, hallucination checks, structured JSON outputs.', practicalAssignment: 'Add page-level source citations to your RAG Q&A pipeline.' },
        ],
      },
      {
        title: 'Level 7 – Deployment and MLOps',
        description: 'Model serving, monitoring, drift detection, Docker.',
        milestoneBadgeTitle: 'MLOps Pro',
        skills: [
          { title: 'FastAPI Model Serving & Docker', description: 'Async inference endpoints, experiment tracking, CI/CD.', practicalAssignment: 'Serve a trained model behind FastAPI + Docker.' },
        ],
      },
    ],
  },
];

const EMPTY_NEWS = {
  title: '',
  companyName: '',
  newsType: 'CAMPUS_DRIVE',
  summary: '',
  content: '',
  eligibilityCriteria: '',
  packageOrStipend: '',
  location: '',
  applicationDeadline: '',
  externalUrl: '',
  departmentId: '',
  pinned: false,
};

const EMPTY_RES = {
  title: '',
  category: 'DSA',
  difficulty: 'INTERMEDIATE',
  description: '',
  resourceUrl: '',
  contentNotes: '',
  estimatedMinutes: '45',
};

const EMPTY_PATH = { title: '', jobRole: '', description: '', accentTheme: 'emerald', published: true };
const EMPTY_LEVEL = { title: '', description: '', milestoneBadgeTitle: '', requiredSkillsCount: '' };
const EMPTY_SKILL = {
  title: '',
  description: '',
  videoUrl: '',
  docsUrl: '',
  practicalAssignment: '',
  xpReward: '30',
};

export default function AdminPlacementsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('roadmaps');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Roadmap state
  const [pathForm, setPathForm] = useState(EMPTY_PATH);
  const [editingPath, setEditingPath] = useState(null);
  const [selectedPathId, setSelectedPathId] = useState(null);
  const [levelForm, setLevelForm] = useState(EMPTY_LEVEL);
  const [editingLevel, setEditingLevel] = useState(null);
  const [skillLevelId, setSkillLevelId] = useState(null);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL);
  const [editingSkill, setEditingSkill] = useState(null);

  // News state
  const [newsForm, setNewsForm] = useState(EMPTY_NEWS);
  const [editingNews, setEditingNews] = useState(null);

  // Resource state
  const [resForm, setResForm] = useState(EMPTY_RES);
  const [editingRes, setEditingRes] = useState(null);

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: roadmaps = [] } = useQuery({
    queryKey: ['admin-placement-roadmaps'],
    queryFn: async () => (await apiClient.get('/admin/placements/roadmaps')).data,
  });

  const { data: newsList = [] } = useQuery({
    queryKey: ['admin-placement-news'],
    queryFn: async () => (await apiClient.get('/placements/news')).data,
  });

  const { data: resources = [] } = useQuery({
    queryKey: ['admin-placement-resources'],
    queryFn: async () => (await apiClient.get('/placements/resources')).data,
  });

  const activePath = useMemo(() => {
    if (roadmaps.length === 0) return null;
    if (selectedPathId) {
      const found = roadmaps.find((p) => p.id === selectedPathId);
      if (found) return found;
    }
    return roadmaps[0];
  }, [roadmaps, selectedPathId]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-placement-roadmaps'] });
    queryClient.invalidateQueries({ queryKey: ['placement-roadmaps'] });
    queryClient.invalidateQueries({ queryKey: ['admin-placement-news'] });
    queryClient.invalidateQueries({ queryKey: ['placement-news'] });
    queryClient.invalidateQueries({ queryKey: ['admin-placement-resources'] });
    queryClient.invalidateQueries({ queryKey: ['placement-resources'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  // --- Roadmap Mutations ---

  const savePathMutation = useMutation({
    mutationFn: async () => {
      if (editingPath) {
        return (await apiClient.put(`/admin/placements/roadmaps/${editingPath.id}`, pathForm)).data;
      }
      return (await apiClient.post('/admin/placements/roadmaps', pathForm)).data;
    },
    onSuccess: (saved) => {
      setFeedback({ type: 'success', message: editingPath ? 'Career path updated.' : 'Career path created.' });
      setPathForm(EMPTY_PATH);
      setEditingPath(null);
      setSelectedPathId(saved.id);
      invalidateAll();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save path.' }),
  });

  const deletePathMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/placements/roadmaps/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Career path deleted.' });
      setSelectedPathId(null);
      invalidateAll();
    },
  });

  const saveLevelMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: levelForm.title.trim(),
        description: levelForm.description.trim() || null,
        milestoneBadgeTitle: levelForm.milestoneBadgeTitle.trim() || null,
        requiredSkillsCount: levelForm.requiredSkillsCount ? Number(levelForm.requiredSkillsCount) : null,
      };
      if (editingLevel) {
        return (await apiClient.put(`/admin/placements/roadmaps/levels/${editingLevel.id}`, payload)).data;
      }
      return (await apiClient.post(`/admin/placements/roadmaps/${activePath.id}/levels`, payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingLevel ? 'Level updated.' : 'Level added.' });
      setLevelForm(EMPTY_LEVEL);
      setEditingLevel(null);
      invalidateAll();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save level.' }),
  });

  const reorderLevelMutation = useMutation({
    mutationFn: async ({ pathId, levelIds }) =>
      (await apiClient.put(`/admin/placements/roadmaps/${pathId}/levels/reorder`, { levelIds })).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Levels reordered.' });
      invalidateAll();
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: async (levelId) => (await apiClient.delete(`/admin/placements/roadmaps/levels/${levelId}`)).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Level removed.' });
      invalidateAll();
    },
  });

  const saveSkillMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: skillForm.title.trim(),
        description: skillForm.description.trim() || null,
        videoUrl: skillForm.videoUrl.trim() || null,
        docsUrl: skillForm.docsUrl.trim() || null,
        practicalAssignment: skillForm.practicalAssignment.trim() || null,
        xpReward: Number(skillForm.xpReward || 30),
      };
      if (editingSkill) {
        return (await apiClient.put(`/admin/placements/roadmaps/skills/${editingSkill.id}`, payload)).data;
      }
      return (await apiClient.post(`/admin/placements/roadmaps/levels/${skillLevelId}/skills`, payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingSkill ? 'Skill updated.' : 'Skill added to level.' });
      setSkillForm(EMPTY_SKILL);
      setEditingSkill(null);
      setSkillLevelId(null);
      invalidateAll();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save skill.' }),
  });

  const deleteSkillMutation = useMutation({
    mutationFn: async (skillId) => (await apiClient.delete(`/admin/placements/roadmaps/skills/${skillId}`)).data,
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Skill removed.' });
      invalidateAll();
    },
  });

  const seedBlueprintsMutation = useMutation({
    mutationFn: async () => {
      const existingTitles = new Set(roadmaps.map((r) => r.title.toLowerCase()));
      let created = 0;
      for (const bp of BLUEPRINT_ROADMAPS) {
        if (existingTitles.has(bp.title.toLowerCase())) continue;
        const pathRes = (
          await apiClient.post('/admin/placements/roadmaps', {
            title: bp.title,
            jobRole: bp.jobRole,
            description: bp.description,
            accentTheme: bp.accentTheme,
            published: true,
          })
        ).data;
        created++;
        for (const lvl of bp.levels) {
          const updatedPath = (
            await apiClient.post(`/admin/placements/roadmaps/${pathRes.id}/levels`, {
              title: lvl.title,
              description: lvl.description,
              milestoneBadgeTitle: lvl.milestoneBadgeTitle,
            })
          ).data;
          const createdLevel = updatedPath.levels[updatedPath.levels.length - 1];
          for (const sk of lvl.skills) {
            await apiClient.post(`/admin/placements/roadmaps/levels/${createdLevel.id}/skills`, {
              title: sk.title,
              description: sk.description,
              practicalAssignment: sk.practicalAssignment,
              xpReward: 30,
            });
          }
        }
      }
      return created;
    },
    onSuccess: (count) => {
      setFeedback({
        type: 'success',
        message:
          count > 0
            ? `Loaded ${count} blueprint career roadmap(s) (Java Backend & AI/ML Engineer).`
            : 'Blueprint career roadmaps already exist.',
      });
      invalidateAll();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Seed failed.' }),
  });

  // --- News Mutations ---

  const saveNewsMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...newsForm,
        departmentId: newsForm.departmentId ? Number(newsForm.departmentId) : null,
        applicationDeadline: newsForm.applicationDeadline || null,
      };
      if (editingNews) {
        return (await apiClient.put(`/admin/placements/news/${editingNews.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/placements/news', payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingNews ? 'Placement news updated.' : 'Placement news published.' });
      setNewsForm(EMPTY_NEWS);
      setEditingNews(null);
      invalidateAll();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save news.' }),
  });

  const deleteNewsMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/placements/news/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Placement news deleted.' });
      invalidateAll();
    },
  });

  // --- Resource Mutations ---

  const saveResMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...resForm,
        estimatedMinutes: resForm.estimatedMinutes ? Number(resForm.estimatedMinutes) : null,
      };
      if (editingRes) {
        return (await apiClient.put(`/admin/placements/resources/${editingRes.id}`, payload)).data;
      }
      return (await apiClient.post('/admin/placements/resources', payload)).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingRes ? 'Resource updated.' : 'Resource added.' });
      setResForm(EMPTY_RES);
      setEditingRes(null);
      invalidateAll();
    },
    onError: (err) =>
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to save resource.' }),
  });

  const deleteResMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/placements/resources/${id}`),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Resource deleted.' });
      invalidateAll();
    },
  });

  const moveLevel = (idx, dir) => {
    if (!activePath) return;
    const ids = activePath.levels.map((l) => l.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= ids.length) return;
    [ids[idx], ids[swapIdx]] = [ids[swapIdx], ids[idx]];
    reorderLevelMutation.mutate({ pathId: activePath.id, levelIds: ids });
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="font-mono-tech text-[11px] font-semibold text-emerald-600 uppercase dark:text-emerald-300">
            ADMIN // PLACEMENT &amp; ROADMAP STUDIO
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold">Placement Manager</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Build multi-level career roadmaps, publish campus placement drives, and curate technical prep resources.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'roadmaps', label: 'Roadmaps Builder', icon: Compass },
            { id: 'news', label: 'Placement News', icon: Newspaper },
            { id: 'resources', label: 'Prep Resources', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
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

      {/* TAB 1: ROADMAP BUILDER */}
      {tab === 'roadmaps' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Career Paths & Form */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold">
                  {editingPath ? 'Edit Career Path' : 'New Career Path'}
                </h2>
                {editingPath && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPath(null);
                      setPathForm(EMPTY_PATH);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  savePathMutation.mutate();
                }}
                className="mt-3 space-y-2.5"
              >
                <input
                  type="text"
                  required
                  placeholder="Path Title (e.g., Java Backend Developer)"
                  value={pathForm.title}
                  onChange={(e) => setPathForm({ ...pathForm, title: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Target Role (e.g., Backend Engineer)"
                  value={pathForm.jobRole}
                  onChange={(e) => setPathForm({ ...pathForm, jobRole: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Path overview..."
                  value={pathForm.description}
                  onChange={(e) => setPathForm({ ...pathForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={pathForm.published}
                    onChange={(e) => setPathForm({ ...pathForm, published: e.target.checked })}
                  />
                  <span>Published to students</span>
                </label>
                <button
                  type="submit"
                  disabled={savePathMutation.isPending}
                  className="w-full rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  {editingPath ? 'Update Career Path' : 'Create Career Path'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => seedBlueprintsMutation.mutate()}
                disabled={seedBlueprintsMutation.isPending}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {seedBlueprintsMutation.isPending
                    ? 'Creating Blueprints...'
                    : 'Load Blueprint Java & AI/ML Paths'}
                </span>
              </button>
            </div>

            <div className="space-y-2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
              <p className="font-mono-tech text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                Career Paths ({roadmaps.length})
              </p>
              {roadmaps.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPathId(p.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 transition ${
                    activePath?.id === p.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{p.title}</p>
                    <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {p.totalLevels} levels • {p.totalSkills} skills
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPath(p);
                        setPathForm({
                          title: p.title,
                          jobRole: p.jobRole,
                          description: p.description,
                          accentTheme: p.accentTheme || 'emerald',
                          published: p.published,
                        });
                      }}
                      className="rounded-lg p-1.5 hover:text-indigo-500"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePathMutation.mutate(p.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Levels & Skills Editor */}
          <div className="space-y-4 lg:col-span-8">
            {!activePath ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
                Create or select a career path on the left to manage its levels and skills.
              </div>
            ) : (
              <>
                {/* Add / Edit Level Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveLevelMutation.mutate();
                  }}
                  className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold">
                      {editingLevel ? `Edit Level: ${editingLevel.title}` : `Add Level to "${activePath.title}"`}
                    </h2>
                    {editingLevel && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLevel(null);
                          setLevelForm(EMPTY_LEVEL);
                        }}
                        className="text-xs text-[var(--text-secondary)]"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Level Title (e.g., Level 1 – Java Fundamentals)"
                      value={levelForm.title}
                      onChange={(e) => setLevelForm({ ...levelForm, title: e.target.value })}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Milestone Badge Title (optional)"
                      value={levelForm.milestoneBadgeTitle}
                      onChange={(e) => setLevelForm({ ...levelForm, milestoneBadgeTitle: e.target.value })}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Short description"
                      value={levelForm.description}
                      onChange={(e) => setLevelForm({ ...levelForm, description: e.target.value })}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        placeholder="Required skills (blank = all)"
                        value={levelForm.requiredSkillsCount}
                        onChange={(e) => setLevelForm({ ...levelForm, requiredSkillsCount: e.target.value })}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={saveLevelMutation.isPending}
                        className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                      >
                        {editingLevel ? 'Update' : 'Add Level'}
                      </button>
                    </div>
                  </div>
                </form>

                {/* Levels List with Reorder & Skill Builder */}
                <div className="space-y-4">
                  {activePath.levels.map((lvl, idx) => (
                    <div
                      key={lvl.id}
                      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-tech text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                            LEVEL {lvl.levelOrder}
                          </span>
                          <h3 className="font-display text-base font-bold">{lvl.title}</h3>
                          {lvl.description && (
                            <p className="text-xs text-[var(--text-secondary)]">{lvl.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveLevel(idx, -1)}
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 disabled:opacity-40"
                            title="Move level up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activePath.levels.length - 1}
                            onClick={() => moveLevel(idx, 1)}
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 disabled:opacity-40"
                            title="Move level down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLevel(lvl);
                              setLevelForm({
                                title: lvl.title,
                                description: lvl.description || '',
                                milestoneBadgeTitle: lvl.milestoneBadgeTitle || '',
                                requiredSkillsCount: lvl.requiredSkillsCount ? String(lvl.requiredSkillsCount) : '',
                              });
                            }}
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 hover:text-indigo-500"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLevelMutation.mutate(lvl.id)}
                            className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSkill(null);
                              setSkillForm(EMPTY_SKILL);
                              setSkillLevelId(skillLevelId === lvl.id ? null : lvl.id);
                            }}
                            className="ml-1 inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Skill
                          </button>
                        </div>
                      </div>

                      {(skillLevelId === lvl.id || (editingSkill && editingSkill.levelId === lvl.id)) && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveSkillMutation.mutate();
                          }}
                          className="mt-4 grid gap-2.5 rounded-2xl border border-indigo-500/30 bg-[var(--bg-elevated)] p-4 sm:grid-cols-2"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Skill Title (e.g., Spring Boot)"
                            value={skillForm.title}
                            onChange={(e) => setSkillForm({ ...skillForm, title: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          />
                          <input
                            type="number"
                            min={5}
                            max={500}
                            placeholder="XP Reward"
                            value={skillForm.xpReward}
                            onChange={(e) => setSkillForm({ ...skillForm, xpReward: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Video Link (optional)"
                            value={skillForm.videoUrl}
                            onChange={(e) => setSkillForm({ ...skillForm, videoUrl: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Documentation Link (optional)"
                            value={skillForm.docsUrl}
                            onChange={(e) => setSkillForm({ ...skillForm, docsUrl: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Skill description"
                            value={skillForm.description}
                            onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:col-span-2"
                          />
                          <input
                            type="text"
                            placeholder="Practical assignment prompt"
                            value={skillForm.practicalAssignment}
                            onChange={(e) => setSkillForm({ ...skillForm, practicalAssignment: e.target.value })}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:col-span-2"
                          />
                          <div className="flex justify-end gap-2 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSkillLevelId(null);
                                setEditingSkill(null);
                                setSkillForm(EMPTY_SKILL);
                              }}
                              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white"
                            >
                              {editingSkill ? 'Update Skill' : 'Save Skill'}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="mt-3 space-y-2">
                        {lvl.skills.map((sk) => (
                          <div
                            key={sk.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold">{sk.title}</p>
                              {sk.practicalAssignment && (
                                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                  Assignment: {sk.practicalAssignment}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <span className="font-mono-tech text-[10px] text-amber-600 dark:text-amber-300">
                                +{sk.xpReward} XP
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSkill(sk);
                                  setSkillLevelId(lvl.id);
                                  setSkillForm({
                                    title: sk.title,
                                    description: sk.description || '',
                                    videoUrl: sk.videoUrl || '',
                                    docsUrl: sk.docsUrl || '',
                                    practicalAssignment: sk.practicalAssignment || '',
                                    xpReward: String(sk.xpReward || 30),
                                  });
                                }}
                                className="rounded-lg p-1 hover:text-indigo-500"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSkillMutation.mutate(sk.id)}
                                className="rounded-lg p-1 text-rose-500"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PLACEMENT NEWS MANAGER */}
      {tab === 'news' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveNewsMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">
                {editingNews ? 'Edit Placement News' : 'Publish Placement News'}
              </h2>
              {editingNews && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNews(null);
                    setNewsForm(EMPTY_NEWS);
                  }}
                  className="text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Headline (e.g., Acme Tech Campus Drive 2026)"
              value={newsForm.title}
              onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Company Name"
                value={newsForm.companyName}
                onChange={(e) => setNewsForm({ ...newsForm, companyName: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <select
                value={newsForm.newsType}
                onChange={(e) => setNewsForm({ ...newsForm, newsType: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                {NEWS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Short summary"
              value={newsForm.summary}
              onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              placeholder="Full announcement / interview experience / role details..."
              value={newsForm.content}
              onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Package / Stipend"
                value={newsForm.packageOrStipend}
                onChange={(e) => setNewsForm({ ...newsForm, packageOrStipend: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Location"
                value={newsForm.location}
                onChange={(e) => setNewsForm({ ...newsForm, location: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={newsForm.applicationDeadline}
                onChange={(e) => setNewsForm({ ...newsForm, applicationDeadline: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <select
                value={newsForm.departmentId}
                onChange={(e) => setNewsForm({ ...newsForm, departmentId: e.target.value })}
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
            <input
              type="text"
              placeholder="Eligibility criteria (e.g., CGPA >= 7.5, no active backlogs)"
              value={newsForm.eligibilityCriteria}
              onChange={(e) => setNewsForm({ ...newsForm, eligibilityCriteria: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="External apply URL (optional)"
              value={newsForm.externalUrl}
              onChange={(e) => setNewsForm({ ...newsForm, externalUrl: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={newsForm.pinned}
                onChange={(e) => setNewsForm({ ...newsForm, pinned: e.target.checked })}
              />
              <span>Pin to top</span>
            </label>
            <button
              type="submit"
              disabled={saveNewsMutation.isPending}
              className="w-full rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              {editingNews ? 'Update News' : 'Publish News'}
            </button>
          </form>

          <div className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
            <h2 className="font-display text-base font-bold">Published Placement Updates ({newsList.length})</h2>
            {newsList.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {n.companyName} — {n.title}
                  </p>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {n.newsType} {n.applicationDeadline ? `• Deadline ${n.applicationDeadline}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNews(n);
                      setNewsForm({
                        title: n.title,
                        companyName: n.companyName,
                        newsType: n.newsType,
                        summary: n.summary,
                        content: n.content,
                        eligibilityCriteria: n.eligibilityCriteria || '',
                        packageOrStipend: n.packageOrStipend || '',
                        location: n.location || '',
                        applicationDeadline: n.applicationDeadline || '',
                        externalUrl: n.externalUrl || '',
                        departmentId: n.departmentId ? String(n.departmentId) : '',
                        pinned: n.pinned,
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNewsMutation.mutate(n.id)}
                    className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PLACEMENT RESOURCES MANAGER */}
      {tab === 'resources' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveResMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">
                {editingRes ? 'Edit Prep Resource' : 'Add Prep Resource'}
              </h2>
              {editingRes && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingRes(null);
                    setResForm(EMPTY_RES);
                  }}
                  className="text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Resource Title (e.g., Top 50 SQL Joins & Indexing)"
              value={resForm.title}
              onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={resForm.category}
                onChange={(e) => setResForm({ ...resForm, category: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
              <select
                value={resForm.difficulty}
                onChange={(e) => setResForm({ ...resForm, difficulty: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              placeholder="Short description"
              value={resForm.description}
              onChange={(e) => setResForm({ ...resForm, description: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Study notes / key concepts (optional)"
              value={resForm.contentNotes}
              onChange={(e) => setResForm({ ...resForm, contentNotes: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Resource URL (optional)"
                value={resForm.resourceUrl}
                onChange={(e) => setResForm({ ...resForm, resourceUrl: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={5}
                max={600}
                placeholder="Estimated mins"
                value={resForm.estimatedMinutes}
                onChange={(e) => setResForm({ ...resForm, estimatedMinutes: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saveResMutation.isPending}
              className="w-full rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              {editingRes ? 'Update Resource' : 'Create Resource'}
            </button>
          </form>

          <div className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-3">
            <h2 className="font-display text-base font-bold">Curated Prep Resources ({resources.length})</h2>
            {resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{r.title}</p>
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {r.category} • {r.difficulty}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRes(r);
                      setResForm({
                        title: r.title,
                        category: r.category,
                        difficulty: r.difficulty,
                        description: r.description,
                        resourceUrl: r.resourceUrl || '',
                        contentNotes: r.contentNotes || '',
                        estimatedMinutes: r.estimatedMinutes ? String(r.estimatedMinutes) : '45',
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteResMutation.mutate(r.id)}
                    className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
