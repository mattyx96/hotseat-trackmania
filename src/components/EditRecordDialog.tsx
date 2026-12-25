import { useState } from 'react';
import { Button, Dialog, Select, Text, useFlash, useToast } from 'nebula-ds-react-library';
import { ChevronDownIcon } from '@heroicons/react/24/solid';
import { formatTime, formatTimeInput, isCompleteTime, parseTime } from '../lib/time';
import { useApp } from '../state/appContext';
import type { Player, TimeResult } from '../types';
import { TimeInput } from './TimeInput';

interface EditRecordDialogProps {
  trackId: string;
  result: TimeResult;
  players: Player[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditRecordDialog({
  trackId,
  result,
  players,
  open,
  onOpenChange,
}: EditRecordDialogProps) {
  const { updateResult } = useApp();
  const { flash } = useFlash();
  const toast = useToast();
  const [timeText, setTimeText] = useState(formatTimeInput(result.timeMs));
  const [playerId, setPlayerId] = useState(result.playerId);
  const [touched, setTouched] = useState(false);

  const parsed = isCompleteTime(timeText) ? parseTime(timeText) : null;
  const valid = parsed !== null && parsed > 0 && Boolean(playerId);

  const handleSave = () => {
    setTouched(true);
    if (!valid || parsed === null) {
      flash('error');
      toast.error({
        title: 'Cannot update record',
        description: 'Enter a valid time in XX:XX.YYY format.',
      });
      return;
    }
    updateResult(trackId, result.id, { timeMs: parsed, playerId });
    const playerName = players.find((player) => player.id === playerId)?.name ?? 'Player';
    flash('success');
    toast.success({
      title: 'Record updated',
      description: `${playerName} — ${formatTime(parsed)}`,
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit record"
      description="Fix the player or time for this record. The fastest time always leads the leaderboard."
      footerActions={
        <div className="nb-panel__bay-row">
          <Button
            variant="standard"
            size="S"
            rounded="Default"
            text="Cancel"
            onClick={() => onOpenChange(false)}
          />
          <Button variant="filled" size="S" rounded="R" text="Save changes" onClick={handleSave} />
        </div>
      }
    >
      <form
        className="hs-fields"
        onSubmit={(event) => {
          event.preventDefault();
          handleSave();
        }}
      >
        <Text component="p" variant="body4" className="hs-muted">
          Recorded on {new Date(result.createdAt).toLocaleString()}.
        </Text>

        <Select
          label="Player"
          variant="standard"
          indicator={<ChevronDownIcon width={16} height={16} aria-hidden="true" />}
          items={players.map((player) => ({ value: player.id, label: player.name }))}
          value={[playerId]}
          onValueChange={(value) => setPlayerId(value[0] ?? result.playerId)}
        />

        <TimeInput
          value={timeText}
          onChange={(value) => {
            setTimeText(value);
            setTouched(true);
          }}
          errors={
            touched && parsed === null
              ? ['Enter a valid time in XX:XX.YYY format, for example 01:23.456']
              : undefined
          }
          helperText="Type digits — the colon and dot are added automatically (XX:XX.YYY)"
          isRequired
        />
      </form>
    </Dialog>
  );
}
