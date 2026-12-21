import { useState } from 'react';
import { Grid, Input, Panel, Text } from 'nebula-ds-react-library';
import { formatTime } from '../lib/time';
import type { TrackOverview } from '../lib/scoring';

interface TrackInputProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  tracks: TrackOverview[];
}

/** Track name field with suggestions from all-time tracks and their current record. */
export function TrackInput({ label, placeholder, value, onChange, tracks }: TrackInputProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const query = value.trim().toLowerCase();
  const ranked = [...tracks].sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name));
  const exact = tracks.find((track) => track.name.trim().toLowerCase() === query);
  const suggestions = ranked
    .filter((track) => track.name.trim().toLowerCase() !== query)
    .filter((track) => !query || track.name.toLowerCase().includes(query))
    .slice(0, 6);
  const showSuggestions = open && suggestions.length > 0;

  const selectTrack = (name: string) => {
    onChange(name);
    setOpen(false);
    setActiveIndex(-1);
  };

  const helperText = exact
    ? `Existing track · ${exact.plays} play${exact.plays === 1 ? '' : 's'} · ${
        exact.record
          ? `best ${formatTime(exact.record.timeMs)} by ${exact.record.playerName}`
          : 'no record yet'
      }`
    : undefined;

  return (
    <div className="hs-trackinput">
      <Input
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (!showSuggestions) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
          } else if (event.key === 'Enter' && activeIndex >= 0) {
            event.preventDefault();
            selectTrack(suggestions[activeIndex].name);
          } else if (event.key === 'Escape') {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        clearable
        onClear={() => {
          onChange('');
          setActiveIndex(-1);
        }}
        helperText={helperText}
        fullWidth
      />

      {showSuggestions ? (
        <Panel
          flat
          surface="subtle"
          className="hs-suggestions"
          onMouseDown={(event) => event.preventDefault()}
        >
          <Grid columns={1} gap={2}>
            {suggestions.map((track, index) => (
              <Panel
                key={track.key}
                flat
                surface={index === activeIndex ? 'elevated' : 'default'}
                interactive
                onClick={() => selectTrack(track.name)}
              >
                <div className="hs-suggestion">
                  <div className="hs-suggestion__main">
                    <Text component="span" variant="body2">
                      {track.name}
                    </Text>
                    <Text component="span" variant="caption" className="hs-muted">
                      {track.plays} play{track.plays === 1 ? '' : 's'}
                      {track.record
                        ? ` · best by ${track.record.playerName}`
                        : ' · no record yet'}
                    </Text>
                  </div>
                  {track.record ? (
                    <Text component="span" variant="body3" className="hs-mono hs-suggestion__time">
                      {formatTime(track.record.timeMs)}
                    </Text>
                  ) : null}
                </div>
              </Panel>
            ))}
          </Grid>
        </Panel>
      ) : null}
    </div>
  );
}
