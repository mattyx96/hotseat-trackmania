import { useMemo, useState } from 'react';
import { Select, Text } from 'nebula-ds-react-library';
import { ChevronDownIcon } from '@heroicons/react/24/solid';
import { computeStandings } from '../lib/scoring';
import { formatTime } from '../lib/time';
import { useApp } from '../state/appContext';
import { Card } from './Card';

export function StandingsView() {
  const { data } = useApp();
  const [scope, setScope] = useState<string[]>(['all']);

  const sessions = useMemo(() => {
    const selected = scope[0];
    if (!selected || selected === 'all') return data.sessions;
    return data.sessions.filter((session) => session.id === selected);
  }, [scope, data.sessions]);

  const rows = useMemo(() => computeStandings(sessions, data.players), [sessions, data.players]);

  const items = [
    { value: 'all', label: 'All sessions' },
    ...data.sessions.map((session) => ({ value: session.id, label: `${session.name} · ${session.date}` })),
  ];

  return (
    <Card
      title="General standings"
      subtitle="On every track the winner takes N points, second N-1, and so on."
      headerActions={
        <div className="hs-filter">
          <Select
            label="Scope"
            variant="standard"
            placeholder="All sessions"
            indicator={<ChevronDownIcon width={16} height={16} aria-hidden="true" />}
            items={items}
            value={scope}
            onValueChange={(value) => setScope(value.length > 0 ? [value[0]] : ['all'])}
          />
        </div>
      }
    >
      {rows.length === 0 ? (
        <Text component="p" variant="body3" className="hs-empty">
          No results yet. Record a time during a session and the standings will fill in.
        </Text>
      ) : (
        <div className="hs-tablewrap">
          <table className="hs-table">
            <thead>
              <tr>
                <th className="hs-table__rank">
                  <Text component="span" variant="caption" className="hs-muted">
                    #
                  </Text>
                </th>
                <th>
                  <Text component="span" variant="caption" className="hs-muted">
                    Player
                  </Text>
                </th>
                <th className="hs-table__num">
                  <Text component="span" variant="caption" className="hs-muted">
                    Points
                  </Text>
                </th>
                <th className="hs-table__num">
                  <Text component="span" variant="caption" className="hs-muted">
                    Wins
                  </Text>
                </th>
                <th className="hs-table__num">
                  <Text component="span" variant="caption" className="hs-muted">
                    Times
                  </Text>
                </th>
                <th className="hs-table__num">
                  <Text component="span" variant="caption" className="hs-muted">
                    Best
                  </Text>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const position = index + 1;
                return (
                  <tr key={row.playerId}>
                    <td>
                      <Text
                        component="span"
                        variant="caption"
                        className={`hs-rank hs-rank--${Math.min(position, 4)}`}
                      >
                        {position}
                      </Text>
                    </td>
                    <td>
                      <Text component="span" variant="body2">
                        {row.playerName}
                      </Text>
                    </td>
                    <td className="hs-table__num">
                      <Text component="span" variant="header6" className="hs-mono hs-points">
                        {row.points}
                      </Text>
                    </td>
                    <td className="hs-table__num">
                      <Text component="span" variant="body3" className="hs-mono">
                        {row.wins}
                      </Text>
                    </td>
                    <td className="hs-table__num">
                      <Text component="span" variant="body3" className="hs-mono">
                        {row.records}
                      </Text>
                    </td>
                    <td className="hs-table__num">
                      <Text component="span" variant="body3" className="hs-mono">
                        {row.bestTimeMs !== null ? formatTime(row.bestTimeMs) : '—'}
                      </Text>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
