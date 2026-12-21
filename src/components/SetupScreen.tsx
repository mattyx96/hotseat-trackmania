import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import {
  Button,
  Grid,
  GridItem,
  IconButton,
  Input,
  Panel,
  PanelActionGroup,
  Text,
  useFlash,
  useToast,
} from 'nebula-ds-react-library';
import {
  ArrowDownTrayIcon,
  ArrowUturnLeftIcon,
  ClockIcon,
  FlagIcon,
  PlusIcon,
  RocketLaunchIcon,
  TicketIcon,
  TrophyIcon,
  UserGroupIcon,
  XMarkIcon,
} from '@heroicons/react/24/solid';
import { extractCode, fetchCloudSession, isShareCode } from '../lib/cloud';
import { formatClock } from '../lib/time';
import { useApp } from '../state/appContext';
import { Card } from './Card';

function formatDay(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <Panel flat surface="subtle">
      <div className="hs-stat">
        <span className="hs-stat__icon" aria-hidden="true">
          {icon}
        </span>
        <Text component="span" variant="header4" className="hs-stat__value">
          {value}
        </Text>
        <Text component="span" variant="caption" className="hs-stat__label">
          {label}
        </Text>
      </div>
    </Panel>
  );
}

export function SetupScreen() {
  const { data, createSession, reopenSession, importSession } = useApp();
  const { players, sessions } = data;
  const { flash } = useFlash();
  const toast = useToast();

  const [sessionName, setSessionName] = useState('');
  const [turnMinutes, setTurnMinutes] = useState('10');
  const [draft, setDraft] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [loadValue, setLoadValue] = useState('');
  const [loading, setLoading] = useState(false);

  const minutes = Number(turnMinutes);
  const turnValid = Number.isFinite(minutes) && minutes > 0;
  const turnMs = turnValid ? Math.round(minutes * 60_000) : 0;
  const canStart = participants.length > 0 && turnValid;

  const totalTracks = sessions.reduce((sum, session) => sum + session.tracks.length, 0);
  const totalRecords = sessions.reduce(
    (sum, session) => sum + session.tracks.reduce((trackSum, track) => trackSum + track.results.length, 0),
    0,
  );

  const addParticipant = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setDraft('');
    if (participants.some((participant) => participant.toLowerCase() === trimmed.toLowerCase())) return;
    setParticipants((prev) => [...prev, trimmed]);
  };

  const removeParticipant = (name: string) => {
    setParticipants((prev) => prev.filter((participant) => participant !== name));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addParticipant(draft);
    }
  };

  const start = () => {
    if (!canStart) return;
    createSession(sessionName, participants, turnMs);
    flash('success');
    toast.success({
      title: 'Session started',
      description: `${participants.length} player${participants.length === 1 ? '' : 's'} ready to race.`,
    });
  };

  const handleStart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    start();
  };

  const handleLoadSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadSession();
  };

  const loadSession = async () => {
    const code = extractCode(loadValue);
    if (!code || !isShareCode(code)) {
      flash('error');
      toast.error({ title: 'Enter a valid share code' });
      return;
    }
    setLoading(true);
    try {
      const { payload, code: resolved } = await fetchCloudSession(code);
      importSession(payload, resolved);
      setLoadValue('');
      flash('success');
      toast.success({ title: 'Session loaded', description: payload.session.name });
    } catch (error) {
      flash('error');
      toast.error({
        title: 'Could not load the session',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  const knownPlayers = players.filter(
    (player) => !participants.some((participant) => participant.toLowerCase() === player.name.toLowerCase()),
  );
  const recent = sessions.slice(0, 4);

  return (
    <div className="hs-stack">
      <Grid columns={{ base: 1, md: 12 }} gap={5}>
        <GridItem colSpan={{ base: 1, md: 7 }}>
          <Card
            title="New session"
            subtitle="Name it, set the turn clock and add who's playing."
            as="form"
            onSubmit={handleStart}
            footerActions={
              <PanelActionGroup
                items={[
                  {
                    id: 'start-session',
                    type: 'submit',
                    label: 'Start session',
                    icon: <RocketLaunchIcon aria-hidden="true" />,
                    variant: 'filled',
                    disabled: !canStart,
                  },
                ]}
              />
            }
          >
            <div className="hs-fields hs-setup-fields">
              <Input
                label="Session name"
                placeholder="Friday night"
                value={sessionName}
                onChange={(event) => setSessionName(event.target.value)}
                helperText="Optional — defaults to today's date."
                fullWidth
              />

              <Input
                label="Turn time (minutes)"
                type="number"
                min={1}
                step={1}
                value={turnMinutes}
                onChange={(event) => setTurnMinutes(event.target.value)}
                errors={turnValid ? undefined : ['Enter at least 1 minute']}
                helperText="How long each player gets per track before they're out."
                fullWidth
              />

              <Input
                label="Add player"
                placeholder="Name"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                clearable
                onClear={() => setDraft('')}
                fullWidth
                action={
                  <Button
                    variant="standard"
                    size="M"
                    rounded="R"
                    leftIcon={<PlusIcon aria-hidden="true" />}
                    text="Add"
                    onClick={() => addParticipant(draft)}
                  />
                }
              />

              <div className="hs-fields">
                <Text component="span" variant="body4" className="hs-muted">
                  Players ({participants.length})
                </Text>
                <div className="hs-chips">
                  {participants.map((name) => (
                    <span key={name} className="hs-chip">
                      <Text component="span" variant="caption">
                        {name}
                      </Text>
                      <IconButton
                        icon={<XMarkIcon aria-hidden="true" />}
                        size="S"
                        variant="text"
                        rounded="R"
                        aria-label={`Remove ${name}`}
                        onClick={() => removeParticipant(name)}
                      />
                    </span>
                  ))}
                  {participants.length === 0 && (
                    <Text component="span" variant="body4" className="hs-muted">
                      Nobody added yet — add names above or tap your roster.
                    </Text>
                  )}
                </div>
              </div>

            </div>
          </Card>
        </GridItem>

        <GridItem colSpan={{ base: 1, md: 5 }}>
          <div className="hs-stack">
            <Card title="Roster" subtitle="Known players keep their identity across sessions.">
              <div className="hs-chips">
                {knownPlayers.map((player, index) => (
                  <Button
                    key={player.id}
                    variant="standard"
                    size="S"
                    rounded={
                      knownPlayers.length === 1
                        ? 'R'
                        : index === 0
                          ? 'L'
                          : index === knownPlayers.length - 1
                            ? 'R'
                            : 'Default'
                    }
                    leftIcon={<PlusIcon aria-hidden="true" />}
                    text={player.name}
                    onClick={() => addParticipant(player.name)}
                  />
                ))}
                {knownPlayers.length === 0 && (
                  <Text component="span" variant="body4" className="hs-muted">
                    {players.length === 0 ? 'No players saved yet.' : 'Everyone is already on the roster.'}
                  </Text>
                )}
              </div>
            </Card>

            <Card title="Session preview" subtitle="What you're about to play.">
              <div className="hs-fields">
                <Grid columns={3} gap={3}>
                  <Stat
                    icon={<UserGroupIcon width={18} height={18} aria-hidden="true" />}
                    value={String(participants.length)}
                    label="Players"
                  />
                  <Stat
                    icon={<ClockIcon width={18} height={18} aria-hidden="true" />}
                    value={turnValid ? formatClock(turnMs) : '—'}
                    label="Per turn"
                  />
                  <Stat
                    icon={<ClockIcon width={18} height={18} aria-hidden="true" />}
                    value={participants.length > 0 && turnValid ? formatClock(turnMs * participants.length) : '—'}
                    label="Total clock"
                  />
                </Grid>
                <Text component="p" variant="body4" className="hs-muted">
                  Each player gets the turn time to beat the record. Run out of time and you're out — the last
                  player still holding the record wins the track.
                </Text>
              </div>
            </Card>

            <Card title="Your data" subtitle="Across every session.">
              <Grid columns={{ base: 2, sm: 4 }} gap={3}>
                <Stat
                  icon={<TicketIcon width={18} height={18} aria-hidden="true" />}
                  value={String(sessions.length)}
                  label="Sessions"
                />
                <Stat
                  icon={<UserGroupIcon width={18} height={18} aria-hidden="true" />}
                  value={String(players.length)}
                  label="Players"
                />
                <Stat
                  icon={<FlagIcon width={18} height={18} aria-hidden="true" />}
                  value={String(totalTracks)}
                  label="Tracks"
                />
                <Stat
                  icon={<TrophyIcon width={18} height={18} aria-hidden="true" />}
                  value={String(totalRecords)}
                  label="Records"
                />
              </Grid>
            </Card>
          </div>
        </GridItem>
      </Grid>

      <Card
        title="Load a shared session"
        subtitle="Paste a share code or link from another player."
        as="form"
        onSubmit={handleLoadSubmit}
        footerActions={
          <PanelActionGroup
            items={[
              {
                id: 'load-session',
                type: 'submit',
                label: 'Load',
                icon: <ArrowDownTrayIcon aria-hidden="true" />,
                variant: 'filled',
                disabled: loading,
              },
            ]}
          />
        }
      >
        <Input
          label="Share code or link"
          placeholder="ABC234XY or https://…/?session=ABC234XY"
          value={loadValue}
          onChange={(event) => setLoadValue(event.target.value)}
          clearable
          onClear={() => setLoadValue('')}
          fullWidth
        />
      </Card>

      {recent.length > 0 && (
        <Card title="Recent sessions" subtitle="Pick up where you left off.">
          <div className="hs-recent">
            {recent.map((session) => (
              <div key={session.id} className="hs-recentrow">
                <div className="hs-titleblock">
                  <Text component="span" variant="header6">
                    {session.name}
                  </Text>
                  <Text component="span" variant="body4" className="hs-muted">
                    {formatDay(session.date)} · {session.playerIds.length} player
                    {session.playerIds.length === 1 ? '' : 's'} · {session.tracks.length} track
                    {session.tracks.length === 1 ? '' : 's'}
                  </Text>
                </div>
                <Button
                  variant="standard"
                  size="S"
                  rounded="R"
                  leftIcon={<ArrowUturnLeftIcon aria-hidden="true" />}
                  text="Reopen"
                  onClick={() => reopenSession(session.id)}
                />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
