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
import LearningStreaksPage from './pages/LearningStreaksPage';
import AdminGamificationPage from './pages/AdminGamificationPage';
import PlacementsPage from './pages/PlacementsPage';
import AdminPlacementsPage from './pages/AdminPlacementsPage';
import CommunityPage from './pages/CommunityPage';
import AdminCommunityPage from './pages/AdminCommunityPage';
import NotesLibraryPage from './pages/NotesLibraryPage';
import AdminNotesPage from './pages/AdminNotesPage';
import NewsPage from './pages/NewsPage';
import AdminNewsPage from './pages/AdminNewsPage';
import MockTestsPage from './pages/MockTestsPage';
import AdminMockTestsPage from './pages/AdminMockTestsPage';
import CampusEventsPage from './pages/CampusEventsPage';
import AdminCampusEventsPage from './pages/AdminCampusEventsPage';
import ProfilePage from './pages/ProfilePage';
import FacultyWorkspacePage from './pages/FacultyWorkspacePage';
import AdminUsersAnalyticsPage from './pages/AdminUsersAnalyticsPage';

export default function App() {
  const { isAuthenticated, initializing, isAdmin, isFaculty } = useAuth();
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
        : activeView === 'admin-gamification'
          ? 'streaks'
          : activeView === 'admin-placements'
            ? 'placements'
            : activeView === 'admin-community'
              ? 'community'
              : activeView === 'admin-notes'
                ? 'notes'
                : activeView === 'admin-news'
                  ? 'news'
                  : activeView === 'admin-tests'
                    ? 'tests'
                    : activeView === 'admin-events'
                      ? 'events'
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
              phase. Currently building cleanly module by module — <strong>Modules 1–8</strong> are live!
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
          onOpenStreaks={() => setActiveView('streaks')}
          onOpenPlacements={() => setActiveView('placements')}
          onOpenCommunity={() => setActiveView('community')}
          onOpenNotes={() => setActiveView('notes')}
          onOpenNews={() => setActiveView('news')}
          onOpenTests={() => setActiveView('tests')}
          onOpenEvents={() => setActiveView('events')}
          onOpenAdmin={() => setActiveView('admin-academics')}
        />
      )}
      {activeView === 'papers' && <QuestionPapersPage />}
      {activeView === 'calendar' && <CalendarPage />}
      {activeView === 'timetable' && <TimetablePage />}
      {activeView === 'streaks' && <LearningStreaksPage />}
      {activeView === 'placements' && <PlacementsPage />}
      {activeView === 'community' && <CommunityPage />}
      {activeView === 'notes' && <NotesLibraryPage />}
      {activeView === 'news' && <NewsPage />}
      {activeView === 'tests' && <MockTestsPage />}
      {activeView === 'events' && <CampusEventsPage />}
      {activeView === 'profile' && <ProfilePage />}
      {activeView === 'faculty-workspace' && (isFaculty || isAdmin) && <FacultyWorkspacePage />}
      {activeView === 'admin-users' && isAdmin && <AdminUsersAnalyticsPage />}
      {activeView === 'admin-academics' && isAdmin && <AdminAcademicsPage />}
      {activeView === 'admin-papers' && isAdmin && <AdminPapersPage />}
      {activeView === 'admin-schedule' && isAdmin && <AdminSchedulePage />}
      {activeView === 'admin-gamification' && isAdmin && <AdminGamificationPage />}
      {activeView === 'admin-placements' && isAdmin && <AdminPlacementsPage />}
      {activeView === 'admin-community' && isAdmin && <AdminCommunityPage />}
      {activeView === 'admin-notes' && isAdmin && <AdminNotesPage />}
      {activeView === 'admin-news' && isAdmin && <AdminNewsPage />}
      {activeView === 'admin-tests' && isAdmin && <AdminMockTestsPage />}
      {activeView === 'admin-events' && isAdmin && <AdminCampusEventsPage />}
    </AppShell>
  );
}
