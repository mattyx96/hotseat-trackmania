import { useState } from 'react';
import { Button, Dialog, Input, useFlash, useToast } from 'nebula-ds-react-library';
import { useApp } from '../state/appContext';
import type { Session } from '../types';

interface EditSessionDialogProps {
  session: Session;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditSessionDialog({ session, open, onOpenChange }: EditSessionDialogProps) {
  const { updateSession } = useApp();
  const { flash } = useFlash();
  const toast = useToast();
  const [name, setName] = useState(session.name);
  const [turnMinutes, setTurnMinutes] = useState(String(session.turnDurationMs / 60_000));
  const [submitted, setSubmitted] = useState(false);

  const minutes = Number(turnMinutes);
  const nameValid = name.trim().length > 0;
  const turnValid = Number.isFinite(minutes) && minutes > 0;
  const valid = nameValid && turnValid;

  const handleSave = () => {
    setSubmitted(true);
    if (!valid) {
      flash('error');
      toast.error({
        title: 'Cannot update session',
        description: 'Enter a session name and a turn time of at least 1 minute.',
      });
      return;
    }
    updateSession(session.id, {
      name: name.trim(),
      turnDurationMs: Math.round(minutes * 60_000),
    });
    flash('success');
    toast.success({ title: 'Session updated', description: name.trim() });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit session"
      description="Rename the session or change the default turn time used for new tracks."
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
        <Input
          label="Session name"
          placeholder="Friday night"
          value={name}
          onChange={(event) => setName(event.target.value)}
          errors={submitted && !nameValid ? ['Enter a session name'] : undefined}
          isRequired
          fullWidth
        />
        <Input
          label="Turn time (minutes)"
          type="number"
          min={1}
          step={1}
          value={turnMinutes}
          onChange={(event) => setTurnMinutes(event.target.value)}
          errors={submitted && !turnValid ? ['Enter at least 1 minute'] : undefined}
          helperText="Applies to tracks added from now on."
          isRequired
          fullWidth
        />
      </form>
    </Dialog>
  );
}
