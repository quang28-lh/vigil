import React, { Suspense, lazy, useEffect } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { VigilProvider, useVigil } from './store/VigilContext';
import { ExperienceProvider } from './store/ExperienceContext';
import { CommandPalette } from './components/common/CommandPalette';
import { AlarmReasonBar } from './components/common/AlarmReasonBar';
import { ReactionTest } from './components/common/ReactionTest';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DemoControlBar } from './components/layout/DemoControlBar';
import { CameraConsentModal } from './components/common/CameraConsentModal';
import { RestScreenOverlay } from './components/common/RestScreenOverlay';
import { OverviewPage } from './pages/OverviewPage';

// Lazy-load secondary pages for fast initial paint & clean chunk splitting
const MonitoringPage = lazy(() =>
  import('./pages/MonitoringPage').then((m) => ({ default: m.MonitoringPage })),
);
const AlertsPage = lazy(() =>
  import('./pages/AlertsPage').then((m) => ({ default: m.AlertsPage })),
);
const RestManagementPage = lazy(() =>
  import('./pages/RestManagementPage').then((m) => ({ default: m.RestManagementPage })),
);
const HandoverPage = lazy(() =>
  import('./pages/HandoverPage').then((m) => ({ default: m.HandoverPage })),
);
const PsychologyPage = lazy(() =>
  import('./pages/PsychologyPage').then((m) => ({ default: m.PsychologyPage })),
);
const IdeationPage = lazy(() =>
  import('./pages/IdeationPage').then((m) => ({ default: m.IdeationPage })),
);
const TestingPage = lazy(() =>
  import('./pages/TestingPage').then((m) => ({ default: m.TestingPage })),
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);

const PageLoadingFallback: React.FC = () => (
  <div className="vigil-card p-8 text-center text-sm text-[var(--vigil-text-muted)]">
    Đang tải mô-đun giao diện...
  </div>
);

const ActivePageRenderer: React.FC = () => {
  const { activePage } = useVigil();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activePage]);

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'monitoring':
        return <MonitoringPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'rest':
        return <RestManagementPage />;
      case 'handover':
        return <HandoverPage />;
      case 'psychology':
        return <PsychologyPage />;
      case 'ideation':
        return <IdeationPage />;
      case 'testing':
        return <TestingPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'about':
        return <AboutPage />;
    }
  };

  return (
    <motion.div
      key={activePage}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, ease: 'easeOut' }}
    >
      <Suspense fallback={<PageLoadingFallback />}>{renderPage()}</Suspense>
    </motion.div>
  );
};

const AppShell: React.FC = () => {
  const {
    setSidebarCollapsed,
    autoDemoActive,
    autoDemoPaused,
    pauseAutoDemo,
    resumeAutoDemo,
    nextAutoDemoStep,
    prevAutoDemoStep,
    sessionRecoveryNotice,
  } = useVigil();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSidebarCollapsed((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === 'p' && autoDemoActive) {
        e.preventDefault();
        if (autoDemoPaused) resumeAutoDemo();
        else pauseAutoDemo();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        nextAutoDemoStep();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        prevAutoDemoStep();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    autoDemoActive,
    autoDemoPaused,
    nextAutoDemoStep,
    pauseAutoDemo,
    prevAutoDemoStep,
    resumeAutoDemo,
    setSidebarCollapsed,
  ]);

  return (
    <div className="flex min-h-screen w-full bg-[var(--vigil-bg)] text-[var(--vigil-text)] overflow-x-clip">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <DemoControlBar />
        <main className="flex-1 px-4 py-5 max-md:pb-24 lg:px-6">
          <div className="mx-auto max-w-[1680px]">
            {sessionRecoveryNotice && <div role="status" className="vigil-card mb-4 border-amber-500/60 p-4 text-sm leading-relaxed">{sessionRecoveryNotice}</div>}
            <AlarmReasonBar />
            <ActivePageRenderer />
          </div>
        </main>
      </div>
      <MobileTabBar />
      <CommandPalette />
      <ReactionTest />
      <CameraConsentModal />
      <RestScreenOverlay />
    </div>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <VigilProvider>
        <ExperienceProvider>
          <AppShell />
        </ExperienceProvider>
      </VigilProvider>
    </MotionConfig>
  );
}

export default App;
