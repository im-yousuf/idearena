import type { ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SettingsProvider } from './context/SettingsContext'
import { warmBrowserPython } from './lib/python'

// Start loading the Pyodide runtime as soon as the app opens so the game panels
// (Robot Maze / Farm Bot) are ready when a student first clicks Run.
warmBrowserPython()
import { AdminPage } from './pages/AdminPage'
import { BattleHostPage } from './pages/BattleHostPage'
import { BattleJoinPage, BattlePlayPage } from './pages/BattlePlayerPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { HelpPage } from './pages/HelpPage'
import { JoinClassPage } from './pages/JoinClassPage'
import { LandingPage } from './pages/LandingPage'
import { LearnIndexPage } from './pages/LearnIndexPage'
import { LessonRoute } from './pages/LessonWorkspacePage'
import { GamePlayPage } from './pages/GamePlayPage'
import { GamesHubPage } from './pages/GamesHubPage'
import { GalleryPage } from './pages/GalleryPage'
import { LoginPage } from './pages/LoginPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { PlaygroundPage } from './pages/PlaygroundPage'
import { ProfilePage } from './pages/ProfilePage'
import { QuizBuilderPage, QuizListPage } from './pages/QuizBuilderPage'
import { SettingsPage } from './pages/SettingsPage'
import { StudentHomePage } from './pages/StudentHomePage'
import { TeacherDashboardPage } from './pages/TeacherDashboardPage'

function Protected({ children, roles }: { children: ReactNode; roles?: Array<'student' | 'teacher' | 'admin'> }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-gutter-xl text-ink-muted">Loading…</p>
  if (!user) return <LoginPage />
  if (roles && !roles.includes(user.role)) {
    return <ComingSoonPage title="Access restricted" description="Your account does not have access to this page." phase="403" />
  }
  return <>{children}</>
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SettingsProvider>
          <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/join" element={<JoinClassPage />} />
            <Route path="/home" element={<Protected roles={['student']}><StudentHomePage /></Protected>} />
            <Route path="/teacher" element={<Protected roles={['teacher', 'admin']}><TeacherDashboardPage /></Protected>} />
            <Route path="/teacher/quizzes" element={<Protected roles={['teacher', 'admin']}><QuizListPage /></Protected>} />
            <Route path="/teacher/quizzes/:quizId" element={<Protected roles={['teacher', 'admin']}><QuizBuilderPage /></Protected>} />
            <Route path="/teacher/battle/:battleId/host" element={<Protected roles={['teacher', 'admin']}><BattleHostPage /></Protected>} />
            <Route path="/admin" element={<Protected roles={['admin']}><AdminPage /></Protected>} />
            <Route path="/learn" element={<LearnIndexPage />} />
            <Route path="/learn/:lessonNumber" element={<Protected roles={['student']}><LessonRoute /></Protected>} />
            <Route path="/demo" element={<LessonRoute demo />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/play" element={<GamesHubPage />} />
            <Route path="/gallery" element={<Protected><GalleryPage /></Protected>} />
            <Route path="/games/robot-maze" element={<GamePlayPage game="maze" />} />
            <Route path="/games/robot-maze/:levelNumber" element={<GamePlayPage game="maze" />} />
            <Route path="/games/farm-bot" element={<GamePlayPage game="farm" />} />
            <Route path="/games/farm-bot/:levelNumber" element={<GamePlayPage game="farm" />} />
            <Route path="/games/pixel-painter" element={<GamePlayPage game="pixel-painter" />} />
            <Route path="/games/pixel-painter/:levelNumber" element={<GamePlayPage game="pixel-painter" />} />
            <Route path="/games/snake-coder" element={<GamePlayPage game="snake-coder" />} />
            <Route path="/games/snake-coder/:levelNumber" element={<GamePlayPage game="snake-coder" />} />
            <Route path="/games/treasure-hunter" element={<GamePlayPage game="treasure-hunter" />} />
            <Route path="/games/treasure-hunter/:levelNumber" element={<GamePlayPage game="treasure-hunter" />} />
            <Route path="/games/password-forge" element={<GamePlayPage game="password-forge" />} />
            <Route path="/games/password-forge/:levelNumber" element={<GamePlayPage game="password-forge" />} />
            <Route path="/games/inventory-quest" element={<GamePlayPage game="inventory-quest" />} />
            <Route path="/games/inventory-quest/:levelNumber" element={<GamePlayPage game="inventory-quest" />} />
            <Route path="/games/bridge-builder" element={<GamePlayPage game="bridge-builder" />} />
            <Route path="/games/bridge-builder/:levelNumber" element={<GamePlayPage game="bridge-builder" />} />
            <Route path="/games/drone-delivery" element={<GamePlayPage game="drone-delivery" />} />
            <Route path="/games/drone-delivery/:levelNumber" element={<GamePlayPage game="drone-delivery" />} />
            <Route path="/games/code-jigsaw" element={<GamePlayPage game="code-jigsaw" />} />
            <Route path="/games/code-jigsaw/:levelNumber" element={<GamePlayPage game="code-jigsaw" />} />
            <Route path="/games/missing-piece" element={<GamePlayPage game="missing-piece" />} />
            <Route path="/games/missing-piece/:levelNumber" element={<GamePlayPage game="missing-piece" />} />
            <Route path="/games/bug-hunt" element={<GamePlayPage game="bug-hunt" />} />
            <Route path="/games/bug-hunt/:levelNumber" element={<GamePlayPage game="bug-hunt" />} />
            <Route path="/games/gatekeeper" element={<GamePlayPage game="gatekeeper" />} />
            <Route path="/games/gatekeeper/:levelNumber" element={<GamePlayPage game="gatekeeper" />} />
            <Route path="/games/output-oracle" element={<GamePlayPage game="output-oracle" />} />
            <Route path="/games/output-oracle/:levelNumber" element={<GamePlayPage game="output-oracle" />} />
            <Route path="/games/type-sorter" element={<GamePlayPage game="type-sorter" />} />
            <Route path="/games/type-sorter/:levelNumber" element={<GamePlayPage game="type-sorter" />} />
            <Route path="/games/variable-vault" element={<GamePlayPage game="variable-vault" />} />
            <Route path="/games/variable-vault/:levelNumber" element={<GamePlayPage game="variable-vault" />} />
            <Route path="/battle/join" element={<BattleJoinPage />} />
            <Route path="/battle/play" element={<BattlePlayPage />} />
            <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
            <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />
            <Route path="/notifications" element={<Protected><NotificationsPage /></Protected>} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="*" element={<ComingSoonPage title="Page not found" description="That page doesn't exist yet." phase="404" />} />
          </Route>
          </Routes>
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
