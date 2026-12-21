import { useState } from 'react';
import { Button, Dialog, Input, Text, useFlash, useToast } from 'nebula-ds-react-library';
import { TrophyIcon } from '@heroicons/react/24/solid';
import { bestTime } from '../lib/scoring';
import {
  formatDelta,
  formatTime,
  formatTimeInput,
  maskTimeInput,
  parseTime,
} from '../lib/time';
import { useApp } from '../state/appContext';
import type { Track } from '../types';

interface RecordTimeDialogProps {
  track: Track;
  playerName: string;
}

const COMPLETE_TIME = /^\d{1,2}:\d{2}\.\d{3}$/;

export function RecordTimeDialog({ track, playerName }: RecordTimeDialogProps) {
  const { recordTime, pauseTimer } = useApp();
  const { flash } = useFlash();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [timeText, setTimeText] = useState('');
  const [touched, setTouched] = useState(false);

  const best = bestTime(track);
  const parsed = COMPLETE_TIME.test(timeText) ? parseTime(timeText) : null;
  const tooSlow = parsed !== null && best !== null && parsed >= best;
  const isValid = parsed !== null && !tooSlow;

  const reset = () => {
    setTimeText(best !== null ? formatTimeInput(best) : '');
    setTouched(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (next) {
      // Entering the time means the run is over — stop the countdown behind the modal.
      pauseTimer(track.id);
      reset();
    }
    setOpen(next);
  };

  const handleSave = () => {
    setTouched(true);
    if (!isValid || parsed === null) {
      flash('error');
      toast.error({
        title: 'Cannot save record',
        description: tooSlow
          ? `Slower than the current record (${formatTime(best)}).`
          : 'Enter a valid time, for example 01:23.456.',
      });
      return;
    }
    recordTime(track.id, parsed);
    flash('success');
    toast.success({
      title: 'New record!',
      description: `${playerName} — ${formatTime(parsed)}. Joypad moves on.`,
    });
    setOpen(false);
  };

  const delta = parsed !== null && best !== null ? parsed - best : null;

  return (
    <Dialog
      text="Record time"
      leftIcon={<TrophyIcon aria-hidden="true" />}
      variant="filled"
      size="M"
      rounded="Default"
      title="Record a new time"
      description={
        best !== null
          ? `Current record: ${formatTime(best)}. Beat it to take the record and pass the joypad on.`
          : `Set ${playerName}'s opening time — the joypad then passes to the next player.`
      }
      open={open}
      onOpenChange={handleOpenChange}
      footerActions={
        <div className="nb-panel__bay-row">
          <Button
            variant="standard"
            size="S"
            rounded="Default"
            text="Cancel"
            onClick={() => setOpen(false)}
          />
          <Button variant="filled" size="S" rounded="R" text="Save record" onClick={handleSave} />
        </div>
      }
    >
      <form
        id="record-time-form"
        className="hs-fields"
        onSubmit={(event) => {
          event.preventDefault();
          handleSave();
        }}
      >
        <div className="hs-row hs-row--between">
          <Text component="span" variant="body4" className="hs-muted">
            Recording for
          </Text>
          <span className="hs-chip">
            <Text component="span" variant="caption">
              {playerName}
            </Text>
          </span>
        </div>

        <Input
          label="Time"
          placeholder="00:00.000"
          value={timeText}
          inputMode="numeric"
          autoComplete="off"
          onChange={(event) => {
            setTimeText(maskTimeInput(event.target.value));
            setTouched(true);
          }}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text');
            if (!/[.:,]/.test(text)) return;
            const pasted = parseTime(text);
            if (pasted === null) return;
            event.preventDefault();
            setTimeText(formatTimeInput(pasted));
            setTouched(true);
          }}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => {
            if (parsed !== null) setTimeText(formatTimeInput(parsed));
          }}
          clearable
          onClear={() => setTimeText('')}
          errors={
            touched && parsed === null
              ? ['Enter a valid time in XX:XX.YYY format, for example 01:23.456']
              : undefined
          }
          helperText={
            tooSlow && best !== null
              ? `Slower than the current record (${formatTime(best)}).`
              : delta !== null && delta !== 0
                ? `${formatDelta(delta)} vs current record`
                : 'Type digits — the colon and dot are added automatically (XX:XX.YYY)'
          }
          isRequired
          fullWidth
        />
      </form>
    </Dialog>
  );
}
