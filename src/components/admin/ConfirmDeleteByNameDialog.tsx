import { useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppDialog } from '@/components/ui/AppDialog';

interface ConfirmDeleteByNameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expectedName: string;
  title: string;
  message: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ConfirmDeleteByNameDialog = ({
  open,
  onOpenChange,
  expectedName,
  title,
  message,
  loading = false,
  onConfirm,
}: ConfirmDeleteByNameDialogProps) => {
  const [enteredName, setEnteredName] = useState('');
  const matches = expectedName.length > 0 && enteredName.trim() === expectedName;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && loading) return;
    if (!nextOpen) setEnteredName('');
    onOpenChange(nextOpen);
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={message}
    >
      <div className="space-y-2">
        <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Cette action est irréversible. Saisissez « {expectedName} » pour continuer.</span>
        </div>
        <Label htmlFor="confirm-delete-name">Nom de l’élément</Label>
        <Input
          id="confirm-delete-name"
          value={enteredName}
          onChange={(event) => setEnteredName(event.target.value)}
          autoComplete="off"
          disabled={loading}
        />
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
          Annuler
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={!matches || loading}
          onClick={() => void onConfirm()}
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Supprimer
        </Button>
      </div>
    </AppDialog>
  );
};
