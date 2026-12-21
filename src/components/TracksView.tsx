import { useMemo } from 'react';
import { Grid, Panel, Text } from 'nebula-ds-react-library';
import { TrophyIcon } from '@heroicons/react/24/solid';
import { computeTrackOverview } from '../lib/scoring';
import { formatTime } from '../lib/time';
import { useApp } from '../state/appContext';
import { Card } from './Card';

export function TracksView() {
  const { data } = useApp();
  const overview = useMemo(() => computeTrackOverview(data.sessions, data.players), [data.sessions, data.players]);

  return (
    <Card
      title="Track records"
      subtitle="The all-time best on each track and everyone who held the record before."
    >
      {overview.length === 0 ? (
        <Text component="p" variant="body3" className="hs-empty">
          No tracks recorded yet. They show up here as soon as you race them.
        </Text>
      ) : (
        <Grid columns="auto-fit" minColumn="M" gap={4}>
          {overview.map((track) => (
            <Panel key={track.key} flat surface="subtle" className="hs-trackcard">
              <div className="hs-trackcard__body">
                <div className="hs-trackcard__head">
                  <Text component="h3" variant="header5">
                    {track.name}
                  </Text>
                  <Text component="span" variant="caption" className="hs-muted">
                    {track.plays} play{track.plays === 1 ? '' : 's'}
                  </Text>
                </div>

                {track.record ? (
                  <div className="hs-trackcard__record">
                    <TrophyIcon width={20} height={20} className="hs-trophy" aria-hidden="true" />
                    <Text component="span" variant="header6" className="hs-trackcard__holder">
                      {track.record.playerName}
                    </Text>
                    <Text component="span" variant="body2" className="hs-mono hs-trackcard__best">
                      {formatTime(track.record.timeMs)}
                    </Text>
                  </div>
                ) : (
                  <Text component="p" variant="body4" className="hs-muted">
                    No time recorded on this track.
                  </Text>
                )}

                {track.others.length > 0 && (
                  <ul className="hs-chasers">
                    {track.others.map((entry) => (
                      <li key={`${entry.sessionId}-${entry.playerId}-${entry.timeMs}`}>
                        <Text component="span" variant="body4">
                          {entry.playerName}
                        </Text>
                        <Text component="span" variant="caption" className="hs-mono">
                          {formatTime(entry.timeMs)}
                        </Text>
                        <Text component="span" variant="caption" className="hs-muted">
                          {entry.sessionName} · {entry.date}
                        </Text>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Panel>
          ))}
        </Grid>
      )}
    </Card>
  );
}
