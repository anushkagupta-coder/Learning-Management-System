import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, GraduationCap, History, Pencil, Plus, Search, Users, X } from 'lucide-react';
import { apiClient } from '../api/client';

const EMPTY_STUDENT = {
  fullName: '',
  email: '',
  password: '',
  rollNumber: '',
  departmentId: '',
  semesterId: '',
};

const EMPTY_FACULTY = {
  fullName: '',
  email: '',
  password: '',
  employeeCode: '',
  designation: 'Assistant Professor',
  departmentId: '',
  assignedSubjectIds: [],
};

export default function AdminUsersAnalyticsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('analytics');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentForm, setStudentForm] = useState(EMPTY_STUDENT);
  const [editingStudent, setEditingStudent] = useState(null);
  const [facultyForm, setFacultyForm] = useState(EMPTY_FACULTY);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data: catalog } = useQuery({
    queryKey: ['academics-catalog'],
    queryFn: async () => (await apiClient.get('/academics/catalog')).data,
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin-platform-analytics'],
    queryFn: async () => (await apiClient.get('/admin/analytics')).data,
    enabled: tab === 'analytics',
  });

  const { data: auditPage } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await apiClient.get('/admin/audit-logs', { params: { size: 25 } })).data,
    enabled: tab === 'analytics',
  });

  const { data: students = [] } = useQuery({
    queryKey: ['admin-students-list', studentSearch],
    queryFn: async () =>
      (await apiClient.get('/admin/users/students', { params: { q: studentSearch.trim() || undefined } })).data,
    enabled: tab === 'students',
  });

  const { data: facultyList = [] } = useQuery({
    queryKey: ['admin-faculty-list'],
    queryFn: async () => (await apiClient.get('/admin/users/faculty')).data,
    enabled: tab === 'faculty',
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-students-list'] });
    queryClient.invalidateQueries({ queryKey: ['admin-faculty-list'] });
    queryClient.invalidateQueries({ queryKey: ['admin-platform-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const saveStudentMutation = useMutation({
    mutationFn: async () => {
      if (editingStudent) {
        return (
          await apiClient.put(`/admin/users/students/${editingStudent.userId}`, {
            fullName: studentForm.fullName.trim(),
            rollNumber: studentForm.rollNumber.trim(),
            departmentId: studentForm.departmentId ? Number(studentForm.departmentId) : null,
            semesterId: studentForm.semesterId ? Number(studentForm.semesterId) : null,
          })
        ).data;
      }
      return (
        await apiClient.post('/admin/users/students', {
          fullName: studentForm.fullName.trim(),
          email: studentForm.email.trim(),
          password: studentForm.password,
          rollNumber: studentForm.rollNumber.trim(),
          departmentId: studentForm.departmentId ? Number(studentForm.departmentId) : null,
          semesterId: studentForm.semesterId ? Number(studentForm.semesterId) : null,
        })
      ).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingStudent ? 'Student updated.' : 'Student created.' });
      setStudentForm(EMPTY_STUDENT);
      setEditingStudent(null);
      invalidate();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save student.' }),
  });

  const saveFacultyMutation = useMutation({
    mutationFn: async () => {
      if (editingFaculty) {
        return (
          await apiClient.put(`/admin/users/faculty/${editingFaculty.userId}`, {
            fullName: facultyForm.fullName.trim(),
            designation: facultyForm.designation.trim(),
            departmentId: facultyForm.departmentId ? Number(facultyForm.departmentId) : null,
            assignedSubjectIds: facultyForm.assignedSubjectIds,
          })
        ).data;
      }
      return (
        await apiClient.post('/admin/users/faculty', {
          fullName: facultyForm.fullName.trim(),
          email: facultyForm.email.trim(),
          password: facultyForm.password,
          employeeCode: facultyForm.employeeCode.trim(),
          designation: facultyForm.designation.trim(),
          departmentId: facultyForm.departmentId ? Number(facultyForm.departmentId) : null,
          assignedSubjectIds: facultyForm.assignedSubjectIds,
        })
      ).data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', message: editingFaculty ? 'Faculty updated.' : 'Faculty account created.' });
      setFacultyForm(EMPTY_FACULTY);
      setEditingFaculty(null);
      invalidate();
    },
    onError: (err) => setFeedback({ type: 'error', message: err.response?.data?.message || 'Could not save faculty.' }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ userId, active }) => apiClient.patch(`/admin/users/${userId}/status`, { active }),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Account status updated.' });
      invalidate();
    },
  });

  const toggleSubjectId = (subId) => {
    setFacultyForm((prev) => {
      const exists = prev.assignedSubjectIds.includes(subId);
      return {
        ...prev,
        assignedSubjectIds: exists
          ? prev.assignedSubjectIds.filter((id) => id !== subId)
          : [...prev.assignedSubjectIds, subId],
      };
    });
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="font-mono-tech text-[11px] font-semibold text-purple-600 uppercase dark:text-purple-300">
            ADMIN // DIRECTORY, ANALYTICS &amp; AUDIT
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold">
            Users, Faculty, Analytics &amp; Audit Logs
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: 'Analytics & Audit', icon: BarChart3 },
            { id: 'students', label: 'Students', icon: Users },
            { id: 'faculty', label: 'Faculty', icon: GraduationCap },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold ${
                  tab === t.id
                    ? 'bg-purple-600 text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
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

      {/* TAB 1: ANALYTICS & AUDIT LOGS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          {analytics && (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Students', `${analytics.activeStudents}/${analytics.totalStudents}`],
                ['Faculty', analytics.totalFaculty],
                ['Papers / Notes', `${analytics.totalQuestionPapers} / ${analytics.totalStudyNotes}`],
                ['AI Jobs', analytics.totalAiJobs],
                ['Mock Attempts', analytics.totalMockAttempts],
                ['Event RSVPs', analytics.totalEventRegistrations],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm"
                >
                  <p className="font-mono-tech text-[10px] text-[var(--text-secondary)] uppercase">{label}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold">{val}</p>
                </div>
              ))}
            </div>
          )}

          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <History className="h-4 w-4 text-purple-500" />
              <span>Recent Administrative Audit Trail</span>
            </h2>
            <div className="mt-4 space-y-2">
              {(auditPage?.content || []).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="rounded-md bg-purple-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-purple-600 dark:text-purple-300">
                      {log.action}
                    </span>
                    <span className="ml-2 font-semibold">{log.details}</span>
                  </div>
                  <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {log.actorEmail} • {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: STUDENT RECORDS */}
      {tab === 'students' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveStudentMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <Plus className="h-4 w-4 text-purple-500" />
                <span>{editingStudent ? 'Edit Student' : 'Add Student'}</span>
              </h2>
              {editingStudent && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingStudent(null);
                    setStudentForm(EMPTY_STUDENT);
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={studentForm.fullName}
              onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            {!editingStudent && (
              <>
                <input
                  type="email"
                  required
                  placeholder="Student Email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Initial Password"
                  value={studentForm.password}
                  onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </>
            )}
            <input
              type="text"
              required
              placeholder="Roll Number (1–500)"
              value={studentForm.rollNumber}
              onChange={(e) => setStudentForm({ ...studentForm, rollNumber: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm uppercase"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={studentForm.departmentId}
                onChange={(e) => setStudentForm({ ...studentForm, departmentId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="">Department</option>
                {(catalog?.departments || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                value={studentForm.semesterId}
                onChange={(e) => setStudentForm({ ...studentForm, semesterId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="">Semester</option>
                {(catalog?.semesters || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              {editingStudent ? 'Update Student' : 'Create Student'}
            </button>
          </form>

          <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-8">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                placeholder="Search students by name, email, or roll..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm"
              />
            </div>

            {students.map((st) => (
              <div
                key={st.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold">
                    {st.fullName} <span className="font-mono-tech text-xs text-indigo-500">({st.rollNumber})</span>
                  </p>
                  <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    {st.email} • {st.departmentName || 'No Dept'} • LVL {st.currentLevel} ({st.xpPoints} XP)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStudent(st);
                      setStudentForm({
                        fullName: st.fullName,
                        email: st.email,
                        password: '',
                        rollNumber: st.rollNumber,
                        departmentId: st.departmentId ? String(st.departmentId) : '',
                        semesterId: st.semesterId ? String(st.semesterId) : '',
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatusMutation.mutate({ userId: st.userId, active: !st.active })}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                      st.active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {st.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FACULTY ACCOUNTS */}
      {tab === 'faculty' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveFacultyMutation.mutate();
            }}
            className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">
                {editingFaculty ? 'Edit Faculty Account' : 'Create Faculty Account'}
              </h2>
              {editingFaculty && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaculty(null);
                    setFacultyForm(EMPTY_FACULTY);
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="Faculty Full Name"
              value={facultyForm.fullName}
              onChange={(e) => setFacultyForm({ ...facultyForm, fullName: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            {!editingFaculty && (
              <>
                <input
                  type="email"
                  required
                  placeholder="Faculty Email"
                  value={facultyForm.email}
                  onChange={(e) => setFacultyForm({ ...facultyForm, email: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Initial Password"
                  value={facultyForm.password}
                  onChange={(e) => setFacultyForm({ ...facultyForm, password: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Employee Code (e.g., FAC-101)"
                  value={facultyForm.employeeCode}
                  onChange={(e) => setFacultyForm({ ...facultyForm, employeeCode: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm uppercase"
                />
              </>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Designation"
                value={facultyForm.designation}
                onChange={(e) => setFacultyForm({ ...facultyForm, designation: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              />
              <select
                value={facultyForm.departmentId}
                onChange={(e) => setFacultyForm({ ...facultyForm, departmentId: e.target.value })}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="">Department</option>
                {(catalog?.departments || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold">Assign Subjects (optional)</p>
              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                {(catalog?.subjects || []).map((s) => {
                  const active = facultyForm.assignedSubjectIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSubjectId(s.id)}
                      className={`rounded-lg px-2 py-1 font-mono-tech text-[10px] font-semibold ${
                        active ? 'bg-teal-600 text-white' : 'bg-[var(--bg-surface)]'
                      }`}
                    >
                      {s.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              {editingFaculty ? 'Update Faculty' : 'Create Faculty Account'}
            </button>
          </form>

          <div className="space-y-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-7">
            <h2 className="font-display text-base font-bold">Faculty Directory ({facultyList.length})</h2>
            {facultyList.map((f) => (
              <div
                key={f.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold">
                    {f.fullName}{' '}
                    <span className="font-mono-tech text-xs text-teal-600 dark:text-teal-300">({f.employeeCode})</span>
                  </p>
                  <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    {f.email} • {f.designation} {f.departmentName ? `• ${f.departmentName}` : ''}
                  </p>
                  {f.assignedSubjects?.length > 0 && (
                    <p className="mt-1 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      Subjects: {f.assignedSubjects.map((s) => s.code).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaculty(f);
                      setFacultyForm({
                        fullName: f.fullName,
                        email: f.email,
                        password: '',
                        employeeCode: f.employeeCode,
                        designation: f.designation,
                        departmentId: f.departmentId ? String(f.departmentId) : '',
                        assignedSubjectIds: (f.assignedSubjects || []).map((s) => s.id),
                      });
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatusMutation.mutate({ userId: f.userId, active: !f.active })}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                      f.active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {f.active ? 'Active' : 'Inactive'}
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
