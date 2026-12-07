import { FormEvent, useEffect, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { Organization, UpdateOrganizationDTO } from '@/data/models/Organization';
import { AppDialog } from '@/components/ui/AppDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface EditOrganizationDialogProps {
  organization: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: UpdateOrganizationDTO) => void;
  saving: boolean;
}

export const EditOrganizationDialog = ({
  organization,
  open,
  onOpenChange,
  onSave,
  saving,
}: EditOrganizationDialogProps) => {
  const [name, setName] = useState(organization.name);
  const [slug, setSlug] = useState(organization.slug ?? '');
  const [description, setDescription] = useState(organization.description ?? '');
  const [logo, setLogo] = useState<File | undefined>();
  const [preview, setPreview] = useState<string | undefined>(organization.logo);

  useEffect(() => {
    if (!open) return;
    setName(organization.name);
    setSlug(organization.slug ?? '');
    setDescription(organization.description ?? '');
    setLogo(undefined);
  }, [open, organization]);

  useEffect(() => {
    if (!logo) {
      setPreview(organization.logo);
      return;
    }
    const objectUrl = URL.createObjectURL(logo);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logo, organization.logo]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({ name: name.trim(), slug: slug.trim(), description: description.trim(), logo });
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={(nextOpen) => !saving && onOpenChange(nextOpen)}
      title="Modifier l’organisation"
      description="Mettez à jour le nom, l’identifiant, la description et le logo."
      footer={(
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" form="edit-organization-form" disabled={saving || !name.trim() || !slug.trim()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enregistrer
          </Button>
        </>
      )}
    >
      <form id="edit-organization-form" className="space-y-4" onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="organization-name">Nom</Label>
          <Input id="organization-name" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="organization-slug">Identifiant (slug)</Label>
          <Input id="organization-slug" value={slug} onChange={(event) => setSlug(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="organization-description">Description</Label>
          <Textarea id="organization-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="organization-logo">Logo</Label>
          <div className="flex items-center gap-3">
            {preview ? (
              <img src={preview} alt="Aperçu du logo" className="h-14 w-14 rounded-lg border object-cover" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <ImagePlus className="h-5 w-5" />
              </span>
            )}
            <Input
              id="organization-logo"
              type="file"
              accept="image/*"
              className="max-w-sm"
              onChange={(event) => setLogo(event.target.files?.[0])}
            />
          </div>
        </div>
      </form>
    </AppDialog>
  );
};
