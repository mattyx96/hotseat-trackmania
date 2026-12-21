import type { ReactNode } from 'react';
import { PauseIcon, PlayIcon, ArrowPathIcon, ArrowRightIcon } from '@heroicons/react/24/solid';
import { Button, Text } from 'nebula-ds-react-library';
import { formatClock } from '../lib/time';

interface TimerProps {
  remainingMs: number;
  running: boolean;
  playerName: string;
  /** The player's full turn budget, used to spot a nearly-finished countdown. */
  durationMs: number;
  onStart: () => void;
  onStop: () => void;
  onAdjust: (deltaMs: number) => void;
  onReset: () => void;
  onPass: () => void;
  /** Primary action (the record-time dialog trigger) rendered at the end of the controls. */
  recordAction?: ReactNode;
}

const ADJUSTMENTS: { label: string; delta: number }[] = [
  { label: '-5s', delta: -5000 },
  { label: '+5s', delta: 5000 },
];

export function Timer({
  remainingMs,
  running,
  playerName,
  durationMs,
  onStart,
  onStop,
  onAdjust,
  onReset,
  onPass,
  recordAction,
}: TimerProps) {
  const low = remainingMs > 0 && remainingMs <= Math.min(60_000, durationMs * 0.15);
  const valueClass = [
    'hs-timer__value',
    running ? 'hs-timer__value--running' : 'hs-timer__value--paused',
    low ? 'hs-timer__value--low' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="hs-timer">
      <div className="hs-timer__status">
        <span className={running ? 'hs-dot hs-dot--live' : 'hs-dot'} aria-hidden="true" />
        <Text component="span" variant="body4" className="hs-muted">
          {running ? 'Racing' : 'Paused'} · {playerName}
        </Text>
      </div>

      <Text component="p" variant="display2" className={valueClass}>
        {formatClock(remainingMs)}
      </Text>

      <Text component="span" variant="body4" className="hs-muted">
        {running
          ? `Time left for ${playerName}`
          : remainingMs <= 0
            ? `Add time to ${playerName} to play`
            : `Press Start when ${playerName} is ready`}
      </Text>

      <div className="hs-timer__controls">
        {running ? (
          <Button
            variant="outlined"
            size="M"
            rounded="L"
            leftIcon={<PauseIcon aria-hidden="true" />}
            text="Stop"
            onClick={onStop}
          />
        ) : (
          <Button
            variant="outlined"
            size="M"
            rounded="L"
            leftIcon={<PlayIcon aria-hidden="true" />}
            text="Start"
            disabled={remainingMs <= 0}
            onClick={onStart}
          />
        )}

        {ADJUSTMENTS.map((adjustment) => (
          <Button
            key={adjustment.label}
            variant="standard"
            size="M"
            rounded="Default"
            text={adjustment.label}
            onClick={() => onAdjust(adjustment.delta)}
          />
        ))}

        <Button
          variant="standard"
          size="M"
          rounded="Default"
          leftIcon={<ArrowPathIcon aria-hidden="true" />}
          text="Reset turn"
          onClick={onReset}
        />

        {recordAction}

        <Button
          variant="standard"
          size="M"
          rounded="R"
          rightIcon={<ArrowRightIcon aria-hidden="true" />}
          text="Next player"
          onClick={onPass}
        />
      </div>
    </div>
  );
}
