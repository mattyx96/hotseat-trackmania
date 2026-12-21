import { useState } from 'react';
import { Button, Dialog, Input, Text, useFlash, useToast } from 'nebula-ds-react-library';
import { ClipboardDocumentIcon, CloudArrowUpIcon } from '@heroicons/react/24/solid';
import { createCloudSession, updateCloudSession } from '../lib/cloud';
import { useApp } from '../state/appContext';
import type { Session } from '../types';

interface ShareSessionDialogProps {
  session: Session;
}

export function ShareSessionDialog({ session }: ShareSessionDialogProps) {
  const { players, attachShareCode } = useApp();
  const { flash } = useFlash();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState<string | null>(session.shareCode);
  const [busy, setBusy] = useState(false);

  const link = code ? `${window.location.origin}/?session=${code}` : '';

  const handleOpenChange = (next: boolean) => {
    if (next) setCode(session.shareCode);
    setOpen(next);
  };

  const share = async () => {
    setBusy(true);
    try {
      if (code) {
        await updateCloudSession(code, session, players);
        flash('success');
        toast.success({ title: 'Saved to cloud' });
      } else {
        const created = await createCloudSession(session, players);
        attachShareCode(session.id, created);
        setCode(created);
        flash('success');
        toast.success({ title: 'Shared to cloud', description: `Code ${created}` });
      }
    } catch (error) {
      flash('error');
      toast.error({
        title: 'Cloud save failed',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      flash('success');
      toast.success({ title: 'Link copied' });
    } catch {
      flash('error');
      toast.error({ title: 'Could not copy the link' });
    }
  };

  return (
    <Dialog
      text={session.shareCode ? 'Cloud' : 'Share'}
      leftIcon={<CloudArrowUpIcon aria-hidden="true" />}
      variant={session.shareCode ? 'standard' : 'outlined'}
      size="S"
      rounded="Default"
      title="Cloud save"
      description={
        code
          ? 'Anyone with this link can load the session — and overwrite it.'
          : 'Create a share code to save this session online.'
      }
      open={open}
      onOpenChange={handleOpenChange}
      footerActions={
        <div className="nb-panel__bay-row">
          <Button
            variant="standard"
            size="S"
            rounded="Default"
            text="Close"
            onClick={() => setOpen(false)}
          />
          {code ? (
            <Button
              variant="standard"
              size="S"
              rounded="Default"
              leftIcon={<ClipboardDocumentIcon aria-hidden="true" />}
              text="Copy link"
              onClick={copy}
            />
          ) : null}
          {code ? (
            <Button
              variant="filled"
              size="S"
              rounded="R"
              text="Save now"
              disabled={busy}
              onClick={share}
            />
          ) : (
            <Button
              variant="filled"
              size="S"
              rounded="R"
              text="Create share link"
              disabled={busy}
              onClick={share}
            />
          )}
        </div>
      }
    >
      <div className="hs-fields">
        {code ? (
          <Input
            label="Share link"
            value={link}
            readOnly
            fullWidth
            onFocus={(event) => event.currentTarget.select()}
          />
        ) : (
          <Text component="p" variant="body3" className="hs-muted">
            Sharing creates an 8-character code. Anyone with the code or link can load and overwrite
            this session.
          </Text>
        )}
      </div>
    </Dialog>
  );
}
