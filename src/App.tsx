import { useEffect, useState, type ReactNode } from 'react';
import {
  FlashProvider,
  Horizon,
  Panel,
  PanelActionGroup,
  Text,
  ThemeProvider,
  ToastProvider,
  useFlash,
  useTheme,
  useToast,
} from 'nebula-ds-react-library';
import {
  FlagIcon,
  MoonIcon,
  PlayIcon,
  RectangleStackIcon,
  SignalIcon,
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
  { id: 'play', label: 'Play', icon: <PlayIcon aria-hidden="true" /> },
  { id: 'standings', label: 'Standings', icon: <TrophyIcon aria-hidden="true" /> },
  { id: 'tracks', label: 'Tracks', icon: <FlagIcon aria-hidden="true" /> },
  { id: 'sessions', label: 'Sessions', icon: <RectangleStackIcon aria-hidden="true" /> },
];

function AppShell() {
  const { activeSession, reopenSession, importSession } = useApp();
  const { theme, setTheme } = useTheme();
  const { flash } = useFlash();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('play');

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

  return (
    <div className="hs-shell">
      <Horizon mode="orbital" backdrop />
      <Panel
        surface="elevated"
        className="hs-shell__panel"
        title={
          <div className="hs-brand">
            <Text component="span" variant="header4" className="hs-brand__title">
              HOTSEAT
            </Text>
            <Text component="span" variant="body4" className="hs-muted">
              Trackmania hotseat companion
            </Text>
          </div>
        }
        headerActions={
          <PanelActionGroup
            items={[
              ...(activeSession
                ? [
                    {
                      id: 'live',
                      label: 'Live session — open Play',
                      icon: <SignalIcon aria-hidden="true" />,
                      iconOnly: true,
                      variant: 'outlined' as const,
                      onClick: () => setTab('play'),
                    },
                  ]
                : []),
              {
                id: 'theme',
                label: theme === 'dark' ? 'Light' : 'Dark',
                icon:
                  theme === 'dark' ? (
                    <SunIcon aria-hidden="true" />
                  ) : (
                    <MoonIcon aria-hidden="true" />
                  ),
                onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
              },
            ]}
          />
        }
        leftSideActions={
          <PanelActionGroup
            orientation="vertical"
            items={TABS.map((item) => ({
              id: item.id,
              label: item.label,
              icon: item.icon,
              iconOnly: true,
              variant: tab === item.id ? ('outlined' as const) : ('standard' as const),
              rounded: 'L' as const,
              onClick: () => setTab(item.id),
            }))}
          />
        }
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
    <ThemeProvider theme="dark" stylePreset="apollo-ceramic" target="document">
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
