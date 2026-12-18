import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import LoadingScreen from './components/LoadingScreen';
import AppShell from './components/AppShell';
import ArcNavigation from './components/ArcNavigation';
import LoginPage from './pages/LoginPage';
import DashboardOverview from './pages/DashboardOverview';
import QuestionPapersPage from './pages/QuestionPapersPage';
import CalendarPage from './pages/CalendarPage';
import TimetablePage from './pages/TimetablePage';
import AdminAcademicsPage from './pages/AdminAcademicsPage';
import AdminPapersPage from './pages/AdminPapersPage';
import AdminSchedulePage from './pages/AdminSchedulePage';

export default function App() {
  const { isAuthenticated, initializing, isAdmin } = useAuth();
  const [activeView, setActiveView] = useState('overview');
  const [upcomingNotice, setUpcomingNotice] = useState(null);

  if (initializing) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const handleArcSelect = (mod) => {
    if (mod.ready) {
      setUpcomingNotice(null);
      setActiveView(mod.id);
    } else {
      setUpcomingNotice(mod);
    }
  };

  const arcActiveId =
    activeView === 'admin-papers'
      ? 'papers'
      : activeView === 'admin-schedule'
        ? 'calendar'
        : activeView;

  return (
    <AppShell
      activeView={activeView}
      onNavigate={(view) => {
        setUpcomingNotice(null);
        setActiveView(view);
      }}
    >
      <ArcNavigation activeModule={arcActiveId} onSelectModule={handleArcSelect} />

      {upcomingNotice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-indigo-500" />
            <span>
              <strong>{upcomingNotice.label}</strong> ({upcomingNotice.shortTag}) is scheduled in an upcoming
              phase. Currently building cleanly module by module — <strong>Modules 1 &amp; 2</strong> are live!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setUpcomingNotice(null)}
            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeView === 'overview' && (
        <DashboardOverview
          onOpenPapers={() => setActiveView('papers')}
          onOpenCalendar={() => setActiveView('calendar')}
          onOpenTimetable={() => setActiveView('timetable')}
          onOpenAdmin={() => setActiveView('admin-academics')}
        />
      )}
      {activeView === 'papers' && <QuestionPapersPage />}
      {activeView === 'calendar' && <CalendarPage />}
      {activeView === 'timetable' && <TimetablePage />}
      {activeView === 'admin-academics' && isAdmin && <AdminAcademicsPage />}
      {activeView === 'admin-papers' && isAdmin && <AdminPapersPage />}
      {activeView === 'admin-schedule' && isAdmin && <AdminSchedulePage />}
    </AppShell>
  );
}
