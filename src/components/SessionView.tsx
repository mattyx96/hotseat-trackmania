import { useEffect, useState, type FormEvent } from 'react';
import { Grid, IconButton, Input, Panel, PanelActionGroup, Text } from 'nebula-ds-react-library';
import {
  CloudArrowUpIcon,
  FlagIcon,
  PlusIcon,
  StopCircleIcon,
  TrashIcon,
  TrophyIcon,
} from '@heroicons/react/24/solid';
import { useNow } from '../hooks/useNow';
import { formatClock, formatTime } from '../lib/time';
import { activePlayer, liveRemaining, recordHolderId } from '../lib/track';
import { useApp } from '../state/appContext';
import { Card } from './Card';
import { RecordTimeDialog } from './RecordTimeDialog';
import { ShareSessionDialog } from './ShareSessionDialog';
import { Timer } from './Timer';
import type { Player, Track } from '../types';

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

const PLAYER_STATES: Record<string, string> = {
  winner: 'Winner',
  out: 'Out of time',
  racing: 'Racing',
  paused: 'Your turn',
  next: 'Next up',
  waiting: 'Waiting',
};

function playerState(opts: {
  completed: boolean;
  isHolder: boolean;
  out: boolean;
  isActive: boolean;
  running: boolean;
  isNext: boolean;
}): string {
  if (opts.completed) return opts.isHolder ? 'winner' : 'out';
  if (opts.out) return 'out';
  if (opts.isActive) return opts.running ? 'racing' : 'paused';
  if (opts.isNext) return 'next';
  return 'waiting';
}

interface TrackRowProps {
  track: Track;
  active: boolean;
  resolveName: (playerId: string) => string;
  onSelect: () => void;
}

function TrackRow({ track, active, resolveName, onSelect }: TrackRowProps) {
  const best = track.results.length > 0 ? track.results[track.results.length - 1] : null;

  return (
    <Panel flat surface="subtle" interactive aria-pressed={active} onClick={onSelect}>
      <div className="hs-trackrow__body">
        <span className="hs-trackrow__name">
          <FlagIcon width={16} height={16} aria-hidden="true" />
          <Text component="span" variant="body2">
            {track.name}
          </Text>
        </span>
        <Text component="span" variant="caption" className="hs-mono">
          {best ? `${formatTime(best.timeMs)} · ${resolveName(best.playerId)}` : 'No record yet'}
        </Text>
        <Text component="span" variant="caption" className="hs-muted">
          {track.completedAt ? 'done' : track.timerStartedAt ? 'live' : 'paused'}
        </Text>
      </div>
    </Panel>
  );
}

export function SessionView() {
  const {
    activeSession,
    activeTrack,
    sessionPlayers,
    addTrack,
    selectTrack,
    startTimer,
    stopTimer,
    adjustTimer,
    resetTimer,
    eliminateActivePlayer,
    passTurn,
    switchPlayer,
    endTrack,
    deleteResult,
    endSession,
  } = useApp();
  const [trackName, setTrackName] = useState('');
  const [shareOpen, setShareOpen] = useState(false);

  const running = Boolean(activeTrack && !activeTrack.completedAt && activeTrack.timerStartedAt);
  const now = useNow(running);

  useEffect(() => {
    if (!activeTrack || activeTrack.completedAt || !activeTrack.timerStartedAt) return;
    if (liveRemaining(activeTrack, now) <= 0) {
      eliminateActivePlayer(activeTrack.id);
    }
  }, [activeTrack, now, eliminateActivePlayer]);

  if (!activeSession) return null;

  const resolveName = (playerId: string) =>
    sessionPlayers.find((player) => player.id === playerId)?.name ?? 'Unknown';

  const createTrack = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addTrack(trackName);
    setTrackName('');
  };

  const completed = Boolean(activeTrack?.completedAt);
  const holderId = activeTrack ? recordHolderId(activeTrack) : null;
  const active = activeTrack ? activePlayer(activeTrack) : undefined;
  const remaining = activeTrack ? liveRemaining(activeTrack, now) : 0;
  const results = activeTrack ? [...activeTrack.results] : [];
  const recordResult = results.length > 0 ? results[results.length - 1] : null;

  // Who gets the joypad after the current player (for the "Next up" marker).
  const nextUpId = (() => {
    if (!activeTrack || activeTrack.completedAt) return null;
    const order = activeTrack.players;
    const currentIndex = order.findIndex((player) => player.playerId === activeTrack.activePlayerId);
    if (currentIndex < 0) return null;
    for (let step = 1; step <= order.length; step += 1) {
      const candidate = order[(currentIndex + step) % order.length];
      if (candidate.remainingMs > 0) return candidate.playerId;
    }
    return null;
  })();

  return (
    <>
      <div className="hs-stack">
        <Card
          title={activeSession.name}
          subtitle={`${formatDate(activeSession.date)} · ${activeSession.playerIds.length} players · ${formatClock(
            activeSession.turnDurationMs,
          )} per turn`}
          headerActions={
            <PanelActionGroup
              items={[
                {
                  id: 'share',
                  label: activeSession.shareCode ? 'Cloud' : 'Share',
                  icon: <CloudArrowUpIcon aria-hidden="true" />,
                  variant: activeSession.shareCode ? 'standard' : 'outlined',
                  onClick: () => setShareOpen(true),
                },
                {
                  id: 'end-session',
                  label: 'End session',
                  icon: <StopCircleIcon aria-hidden="true" />,
                  variant: 'outlined',
                  onClick: endSession,
                },
              ]}
            />
          }
        >
          <div className="hs-chips">
            {sessionPlayers.map((player: Player) => (
              <span key={player.id} className="hs-chip">
                <Text component="span" variant="caption">
                  {player.name}
                </Text>
              </span>
            ))}
          </div>
        </Card>

        {activeTrack ? (
          <Card
            title={activeTrack.name}
            subtitle={
              completed
                ? 'Track complete'
                : `Now playing: ${active ? resolveName(active.playerId) : '—'}`
            }
            headerActions={
              <PanelActionGroup
                items={
                  completed
                    ? [
                        {
                          id: 'new-track',
                          label: 'New track',
                          icon: <PlusIcon aria-hidden="true" />,
                          variant: 'filled',
                          onClick: () => addTrack(''),
                        },
                      ]
                    : [
                        {
                          id: 'end-track',
                          label: 'End track',
                          icon: <StopCircleIcon aria-hidden="true" />,
                          variant: 'outlined',
                          onClick: () => endTrack(activeTrack.id),
                        },
                      ]
                }
              />
            }
          >
            {completed ? (
              <Panel flat surface="subtle">
                <div className="hs-winner">
                  <TrophyIcon width={28} height={28} className="hs-trophy" aria-hidden="true" />
                  {holderId ? (
                    <div className="hs-titleblock">
                      <Text component="p" variant="header4" className="hs-winner__name">
                        {resolveName(holderId)} wins the track!
                      </Text>
                      <Text component="span" variant="body4" className="hs-muted">
                        Best time {recordResult ? formatTime(recordResult.timeMs) : '—'} — the last player to beat
                        the record.
                      </Text>
                    </div>
                  ) : (
                    <Text component="p" variant="body3" className="hs-muted">
                      Track ended without a record.
                    </Text>
                  )}
                </div>
              </Panel>
            ) : (
              <Timer
                remainingMs={remaining}
                running={running}
                playerName={active ? resolveName(active.playerId) : '—'}
                durationMs={activeTrack.durationMs}
                onStart={() => startTimer(activeTrack.id)}
                onStop={() => stopTimer(activeTrack.id)}
                onAdjust={(deltaMs) => adjustTimer(activeTrack.id, deltaMs)}
                onReset={() => resetTimer(activeTrack.id)}
                onPass={() => passTurn(activeTrack.id)}
                recordAction={
                  active ? (
                    <RecordTimeDialog track={activeTrack} playerName={resolveName(active.playerId)} />
                  ) : undefined
                }
              />
            )}

            <Panel surface="subtle" title="Players">
              <Text component="p" variant="body4" className="hs-muted">
                Out of time = out. Tap a player to hand them the joypad. Last player holding the record wins.
              </Text>

              <Grid columns="auto-fill" minColumn="S" gap={4}>
                {activeTrack.players.map((player, index) => {
                  const isActive = activeTrack.activePlayerId === player.playerId;
                  const isHolder = holderId === player.playerId;
                  const isNext = !completed && !isActive && player.playerId === nextUpId;
                  const out = player.remainingMs <= 0;
                  const selectable = !out && !completed && !isActive;
                  const playerRemaining = isActive && running ? remaining : player.remainingMs;
                  const ratio = activeTrack.durationMs > 0 ? playerRemaining / activeTrack.durationMs : 0;
                  const percent = Math.max(0, Math.min(100, ratio * 100));
                  const low = !out && playerRemaining <= Math.min(60_000, activeTrack.durationMs * 0.15);
                  const state = playerState({ completed, isHolder, out, isActive, running, isNext });

                  return (
                    <Panel
                      key={player.playerId}
                      flat
                      interactive={selectable}
                      surface={isActive ? 'default' : 'subtle'}
                      onClick={
                        selectable ? () => switchPlayer(activeTrack.id, player.playerId) : undefined
                      }
                      aria-label={
                        selectable ? `Hand the joypad to ${resolveName(player.playerId)}` : undefined
                      }
                      className={`hs-player${isActive ? ' hs-player--active' : ''}${
                        out ? ' hs-player--out' : ''
                      }`}
                    >
                      <div className="hs-player__body">
                        <span className="hs-player__head">
                          <Text component="span" variant="caption" className="hs-player__order">
                            {index + 1}
                          </Text>
                          <Text component="span" variant="header6" className="hs-player__name">
                            {resolveName(player.playerId)}
                          </Text>
                          {isHolder && (
                            <TrophyIcon width={16} height={16} className="hs-trophy" aria-hidden="true" />
                          )}
                        </span>

                        <Text
                          component="span"
                          variant="header4"
                          className={out ? 'hs-player__time hs-player__time--out' : 'hs-player__time'}
                        >
                          {out ? 'OUT' : formatClock(playerRemaining)}
                        </Text>

                        <span className="hs-player__bar">
                          <span
                            className={
                              low ? 'hs-player__bar-fill hs-player__bar-fill--low' : 'hs-player__bar-fill'
                            }
                            style={{ width: `${percent}%` }}
                          />
                        </span>

                        <Text
                          component="span"
                          variant="caption"
                          className={`hs-player__state hs-player__state--${state}`}
                        >
                          {PLAYER_STATES[state]}
                        </Text>
                      </div>
                    </Panel>
                  );
                })}
              </Grid>
            </Panel>

            <Panel surface="subtle" title="Record history">
              <Text component="p" variant="body4" className="hs-muted">
                Every time someone beat the best — the lowest time is the current record.
              </Text>

              {results.length === 0 ? (
                <Text component="p" variant="body3" className="hs-empty">
                  No records yet. The first time set takes the record and passes the joypad on.
                </Text>
              ) : (
                <ol className="hs-results">
                  {[...results].reverse().map((result, reverseIndex) => {
                    const position = reverseIndex + 1;
                    const isRecord = reverseIndex === 0;
                    return (
                      <li key={result.id} className={isRecord ? 'hs-result hs-result--record' : 'hs-result'}>
                        <Text
                          component="span"
                          variant="caption"
                          className={`hs-rank hs-rank--${Math.min(position, 4)}`}
                        >
                          {position}
                        </Text>
                        <div className="hs-result__main">
                          <Text component="span" variant="body2">
                            {resolveName(result.playerId)}
                          </Text>
                          <Text
                            component="span"
                            variant="caption"
                            className="hs-result__tag"
                          >
                            {isRecord ? 'Current record' : 'Former record'}
                          </Text>
                        </div>
                        <Text component="span" variant="body2" className="hs-mono hs-result__time">
                          {formatTime(result.timeMs)}
                        </Text>
                        <IconButton
                          icon={<TrashIcon aria-hidden="true" />}
                          size="S"
                          variant="text"
                          rounded="R"
                          aria-label="Delete this record"
                          onClick={() => deleteResult(activeTrack.id, result.id)}
                        />
                      </li>
                    );
                  })}
                </ol>
              )}
            </Panel>
          </Card>
        ) : (
          <Card
            title="Start the first track"
            subtitle="Press Start when the first player is ready."
            as="form"
            onSubmit={createTrack}
            footerActions={
              <PanelActionGroup
                items={[
                  {
                    id: 'start-track',
                    type: 'submit',
                    label: 'Start track',
                    icon: <PlusIcon aria-hidden="true" />,
                    variant: 'filled',
                  },
                ]}
              />
            }
          >
            <Input
              label="Track name"
              placeholder="A07 — Dirt"
              value={trackName}
              onChange={(event) => setTrackName(event.target.value)}
              clearable
              onClear={() => setTrackName('')}
              fullWidth
            />
          </Card>
        )}

        <Card
          title={completed ? 'On to the next track?' : 'Tracks in this session'}
          subtitle={
            completed
              ? 'Name the next one (or hit New track above) — everyone gets a fresh countdown.'
              : 'Add a track or switch back to one you already raced.'
          }
          as="form"
          onSubmit={createTrack}
          footerActions={
            <PanelActionGroup
              items={[
                {
                  id: 'add-track',
                  type: 'submit',
                  label: 'Add track',
                  icon: <PlusIcon aria-hidden="true" />,
                  variant: 'standard',
                },
              ]}
            />
          }
        >
          <div className="hs-fields">
            <Input
              label="Next track"
              placeholder="Track name"
              value={trackName}
              onChange={(event) => setTrackName(event.target.value)}
              clearable
              onClear={() => setTrackName('')}
              fullWidth
            />

            {activeSession.tracks.length === 0 ? (
              <Text component="p" variant="body3" className="hs-empty">
                No tracks yet in this session.
              </Text>
            ) : (
              <div className="hs-tracklist">
                {activeSession.tracks.map((track) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    active={track.id === activeTrack?.id}
                    resolveName={resolveName}
                    onSelect={() => selectTrack(track.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <ShareSessionDialog session={activeSession} open={shareOpen} onOpenChange={setShareOpen} />
    </>
  );
}
