import { useEffect, useState, type ReactNode } from 'react';
import {
  FlashProvider,
  Horizon,
  Menu,
  Panel,
  PanelActionGroup,
  Text,
  ThemeProvider,
  ToastProvider,
  useBreakpoint,
  useFlash,
  useTheme,
  useToast,
} from 'nebula-ds-react-library';
import {
  Bars3Icon,
  CheckIcon,
  FlagIcon,
  MoonIcon,
  PlayIcon,
  RectangleStackIcon,
  SunIcon,
  TrophyIcon,
} from '@heroicons/react/24/solid';
import { extractCode, fetchCloudSession, isShareCode } from './lib/cloud';
import { AppProvider } from './state/AppProvider';
import { useApp } from './state/appContext';
import { SetupScreen } from './components/SetupScreen';
import { SessionView } from './components/SessionView';
import { StandingsView } from './components/StandingsView';
import { TracksView } from './components/TracksView';
import { SessionsView } from './components/SessionsView';

type Tab = 'play' | 'standings' | 'tracks' | 'sessions';

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'play', label: 'Play', icon: <PlayIcon width={16} height={16} aria-hidden="true" /> },
  {
    id: 'standings',
    label: 'Standings',
    icon: <TrophyIcon width={16} height={16} aria-hidden="true" />,
  },
  { id: 'tracks', label: 'Tracks', icon: <FlagIcon width={16} height={16} aria-hidden="true" /> },
  {
    id: 'sessions',
    label: 'Sessions',
    icon: <RectangleStackIcon width={16} height={16} aria-hidden="true" />,
  },
];

function AppShell() {
  const { activeSession, activeTrack, sessionPlayers, reopenSession, importSession } = useApp();
  const { theme, setTheme } = useTheme();
  const { isMobile } = useBreakpoint();
  const { flash } = useFlash();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('play');

  const timerRunning = Boolean(activeTrack && !activeTrack.completedAt && activeTrack.timerStartedAt);
  const activePlayerName =
    timerRunning && activeTrack?.activePlayerId
      ? sessionPlayers.find((player) => player.id === activeTrack.activePlayerId)?.name
      : null;

  // Deep link: /?session=<code> loads a shared session once, then cleans the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('session');
    if (!raw) return;

    params.delete('session');
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}`);

    const code = extractCode(raw);
    if (!code || !isShareCode(code)) {
      flash('error');
      toast.error({ title: 'Invalid share link' });
      return;
    }

    void (async () => {
      try {
        const { payload, code: resolved } = await fetchCloudSession(code);
        importSession(payload, resolved);
        flash('success');
        toast.success({ title: 'Session loaded', description: payload.session.name });
      } catch (error) {
        flash('error');
        toast.error({
          title: 'Could not load the session',
          description: error instanceof Error ? error.message : undefined,
        });
      }
    })();
  }, [importSession, flash, toast]);

  const openSession = (sessionId: string) => {
    reopenSession(sessionId);
    setTab('play');
  };

  const liveStatus = timerRunning ? (
    <span className="hs-live" role="status" aria-live="polite">
      <span className="hs-dot hs-dot--live" aria-hidden="true" />
      <Text component="span" variant="caption" className="hs-live__text">
        Live{activePlayerName ? ` · ${activePlayerName}` : ''}
      </Text>
    </span>
  ) : activeSession ? (
    <span className="hs-live hs-live--paused">
      <span className="hs-dot" aria-hidden="true" />
      <Text component="span" variant="caption" className="hs-muted">
        Paused
      </Text>
    </span>
  ) : null;

  const themeLabel = theme === 'dark' ? 'Light' : 'Dark';
  const themeIcon =
    theme === 'dark' ? (
      <SunIcon width={16} height={16} aria-hidden="true" />
    ) : (
      <MoonIcon width={16} height={16} aria-hidden="true" />
    );

  const mobileMenuItems = [
    ...TABS.map((item) => ({
      value: item.id,
      text: item.label,
      leftIcon: item.icon,
      rightIcon:
        tab === item.id ? <CheckIcon width={16} height={16} aria-hidden="true" /> : undefined,
    })),
    {
      value: 'theme',
      text: `${themeLabel} theme`,
      leftIcon: themeIcon,
    },
  ];

  const handleMobileMenu = (value: string) => {
    if (value === 'theme') {
      setTheme(theme === 'dark' ? 'light' : 'dark');
      return;
    }
    setTab(value as Tab);
  };

  return (
    <div className="hs-shell">
      <Horizon mode="orbital" backdrop />

      {isMobile ? (
        <header className="hs-header hs-header--compact">
          <div className="hs-brand">
            <Text component="span" variant="header4" className="hs-brand__title">
              HOTSEAT
            </Text>
          </div>

          <div className="hs-header__actions">
            {liveStatus}
            <Menu
              iconOnly
              icon={<Bars3Icon aria-hidden="true" />}
              triggerAriaLabel="Open navigation menu"
              size="S"
              variant="standard"
              rounded="R"
              mode="sheet"
              title="Hotseat menu"
              items={mobileMenuItems}
              onSelect={handleMobileMenu}
            />
          </div>
        </header>
      ) : (
        <header className="hs-header">
          <div className="hs-brand">
            <Text component="span" variant="header4" className="hs-brand__title">
              HOTSEAT
            </Text>
            <Text component="span" variant="body4" className="hs-muted">
              Trackmania hotseat companion
            </Text>
          </div>

          <nav className="hs-nav" aria-label="Sections">
            <PanelActionGroup
              stackShape="pill"
              items={TABS.map((item) => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
                variant: tab === item.id ? ('outlined' as const) : ('standard' as const),
                onClick: () => setTab(item.id),
              }))}
            />
          </nav>

          <div className="hs-header__actions">
            {liveStatus}
            <PanelActionGroup
              items={[
                {
                  id: 'theme',
                  label: themeLabel,
                  icon: themeIcon,
                  variant: 'standard',
                  onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
                },
              ]}
            />
          </div>
        </header>
      )}

      <Panel
        surface="elevated"
        accentBorder={timerRunning}
        className="hs-shell__panel"
      >
        <main className="hs-main">
          {tab === 'play' && (activeSession ? <SessionView /> : <SetupScreen />)}
          {tab === 'standings' && <StandingsView />}
          {tab === 'tracks' && <TracksView />}
          {tab === 'sessions' && <SessionsView onOpenSession={openSession} />}
        </main>
      </Panel>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider theme="dark" target="document">
      <FlashProvider>
        <ToastProvider placement="bottom-end">
          <AppProvider>
            <AppShell />
          </AppProvider>
        </ToastProvider>
      </FlashProvider>
    </ThemeProvider>
  );
}
