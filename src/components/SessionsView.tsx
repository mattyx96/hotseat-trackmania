import { useRef, useState, type ChangeEvent } from 'react';
import { Button, Dialog, PanelActionGroup, Text, useFlash, useToast } from 'nebula-ds-react-library';
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ArrowUturnLeftIcon,
  PencilSquareIcon,
  PlayIcon,
  TrashIcon,
} from '@heroicons/react/24/solid';
import { computeStandings, rankTrack } from '../lib/scoring';
import { downloadData, readDataFile } from '../lib/storage';
import { formatClock, formatTime } from '../lib/time';
import { useApp } from '../state/appContext';
import { Card } from './Card';
import { EditSessionDialog } from './EditSessionDialog';
import type { Player, Session } from '../types';

interface SessionCardProps {
  session: Session;
  players: Player[];
  active: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function SessionCard({ session, players, active, onOpen, onEdit, onDelete }: SessionCardProps) {
  const roster = session.playerIds
    .map((id) => players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));

  const winner = computeStandings([session], players)[0];

  return (
    <Card
      title={session.name}
      subtitle={`${session.date} · ${roster.length} player${roster.length === 1 ? '' : 's'} · ${
        session.tracks.length
      } track${session.tracks.length === 1 ? '' : 's'} · ${formatClock(session.turnDurationMs)} turns${
        active ? ' · live' : ''
      }`}
      headerActions={
        <PanelActionGroup
          items={[
            {
              id: 'open',
              label: active ? 'Resume' : 'Reopen',
              icon: active ? (
                <PlayIcon aria-hidden="true" />
              ) : (
                <ArrowUturnLeftIcon aria-hidden="true" />
              ),
              variant: 'standard',
              onClick: onOpen,
            },
            {
              id: 'edit',
              label: `Edit ${session.name}`,
              icon: <PencilSquareIcon aria-hidden="true" />,
              iconOnly: true,
              variant: 'text',
              onClick: onEdit,
            },
            {
              id: 'delete',
              label: `Delete ${session.name}`,
              icon: <TrashIcon aria-hidden="true" />,
              iconOnly: true,
              variant: 'text',
              onClick: onDelete,
            },
          ]}
        />
      }
    >
      <div className="hs-fields">
        <div className="hs-chips">
          {roster.map((player) => (
            <span key={player.id} className="hs-chip">
              <Text component="span" variant="caption">
                {player.name}
              </Text>
            </span>
          ))}
        </div>

        {session.tracks.length === 0 ? (
          <Text component="p" variant="body3" className="hs-empty">
            No tracks were played in this session.
          </Text>
        ) : (
          <div className="hs-tablewrap">
            <table className="hs-table">
              <thead>
                <tr>
                  <th>
                    <Text component="span" variant="caption" className="hs-muted">
                      Track
                    </Text>
                  </th>
                  <th>
                    <Text component="span" variant="caption" className="hs-muted">
                      Winner
                    </Text>
                  </th>
                  <th className="hs-table__num">
                    <Text component="span" variant="caption" className="hs-muted">
                      Time
                    </Text>
                  </th>
                  <th>
                    <Text component="span" variant="caption" className="hs-muted">
                      Other records
                    </Text>
                  </th>
                </tr>
              </thead>
              <tbody>
                {session.tracks.map((track) => {
                  const ranking = rankTrack(track, roster);
                  return (
                    <tr key={track.id}>
                      <td>
                        <Text component="span" variant="body2">
                          {track.name}
                        </Text>
                      </td>
                      <td>
                        <Text component="span" variant="body3">
                          {ranking.best?.playerName ?? '—'}
                        </Text>
                      </td>
                      <td className="hs-table__num">
                        <Text component="span" variant="body3" className="hs-mono">
                          {ranking.best ? formatTime(ranking.best.timeMs) : '—'}
                        </Text>
                      </td>
                      <td>
                        <Text component="span" variant="caption" className="hs-muted">
                          {ranking.entries
                            .slice(1)
                            .map((entry) => `${entry.playerName} ${formatTime(entry.timeMs)}`)
                            .join(' · ') || '—'}
                        </Text>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {winner && (
          <Text component="p" variant="body4" className="hs-muted">
            Session leader: <strong>{winner.playerName}</strong> — {winner.points} pts, {winner.wins} track win
            {winner.wins === 1 ? '' : 's'}.
          </Text>
        )}
      </div>
    </Card>
  );
}

export function SessionsView({ onOpenSession }: { onOpenSession: (sessionId: string) => void }) {
  const { data, deleteSession, replaceData, resetAll } = useApp();
  const { flash } = useFlash();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const next = await readDataFile(file);
      replaceData(next);
      flash('success');
      toast.success({ title: 'Data imported', description: file.name });
    } catch (error) {
      flash('error');
      toast.error({
        title: 'Import failed',
        description: error instanceof Error ? error.message : 'Could not read that file.',
      });
    } finally {
      event.target.value = '';
    }
  };

  const handleExport = () => {
    downloadData(data);
    flash('success');
    toast.success({ title: 'Data exported' });
  };

  const confirmReset = () => {
    resetAll();
    setResetOpen(false);
    flash('success');
    toast.success({ title: 'Data cleared' });
  };

  return (
    <>
      <div className="hs-stack">
        <Card
          title="Data"
          subtitle="Stored in this browser. Export it to keep a backup or move to another machine."
          headerActions={
            <PanelActionGroup
              items={[
                {
                  id: 'export',
                  label: 'Export JSON',
                  icon: <ArrowDownTrayIcon aria-hidden="true" />,
                  variant: 'filled',
                  onClick: handleExport,
                },
                {
                  id: 'import',
                  label: 'Import JSON',
                  icon: <ArrowUpTrayIcon aria-hidden="true" />,
                  variant: 'standard',
                  onClick: () => fileRef.current?.click(),
                },
                {
                  id: 'reset',
                  label: 'Reset all',
                  icon: <TrashIcon aria-hidden="true" />,
                  variant: 'outlined',
                  onClick: () => setResetOpen(true),
                },
              ]}
            />
          }
        >
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hs-visually-hidden"
            onChange={handleImport}
          />
        </Card>

        {data.sessions.length === 0 ? (
          <Card title="Sessions">
            <Text component="p" variant="body3" className="hs-empty">
              No sessions yet. Head to Play and start one.
            </Text>
          </Card>
        ) : (
          data.sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              players={data.players}
              active={session.id === data.activeSessionId}
              onOpen={() => onOpenSession(session.id)}
              onEdit={() => setEditingSession(session)}
              onDelete={() => {
                deleteSession(session.id);
                flash('success');
                toast.success({ title: 'Session deleted', description: session.name });
              }}
            />
          ))
        )}
      </div>

      {editingSession ? (
        <EditSessionDialog
          session={editingSession}
          open
          onOpenChange={(open) => {
            if (!open) setEditingSession(null);
          }}
        />
      ) : null}

      <Dialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        role="alertdialog"
        accentBorder
        title="Reset all data?"
        description="Delete every session, track and time? This cannot be undone."
        footerActions={
          <div className="nb-panel__bay-row">
            <Button
              variant="standard"
              size="S"
              rounded="Default"
              text="Cancel"
              onClick={() => setResetOpen(false)}
            />
            <Button
              variant="filled"
              size="S"
              rounded="R"
              leftIcon={<TrashIcon aria-hidden="true" />}
              text="Reset all"
              onClick={confirmReset}
            />
          </div>
        }
      />
    </>
  );
}
