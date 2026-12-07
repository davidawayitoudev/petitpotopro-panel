import { useState } from 'react';
import { Check, Crown, Loader2, Sparkles } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AppDialog } from '@/components/ui/AppDialog';
import { useOrganizationOffer, useUpdateOrganizationOffer } from '@/hooks/useAdminQueries';
import { OrganizationOffer } from '@/data/models/Organization';
import { toast } from 'sonner';
import { useTournament } from '@/contexts/TournamentContext';
import { useOrganizationRoute } from '@/hooks/useOrganizationRoute';

const offers: Array<{
  code: OrganizationOffer;
  title: string;
  price: string;
  description: string;
  features: string[];
}> = [
  {
    code: 'FREE',
    title: 'Free',
    price: 'Gratuit',
    description: 'Pour démarrer gratuitement.',
    features: ['Fonctionnalités essentielles', 'Sans paiement intégré', 'Changement d’offre à tout moment'],
  },
  {
    code: 'STANDARD',
    title: 'Standard',
    price: 'Tarif à définir',
    description: 'Pour les organisations en développement.',
    features: ['Outils de gestion étendus', 'Sans paiement intégré', 'Changement d’offre à tout moment'],
  },
  {
    code: 'VIP',
    title: 'VIP',
    price: 'Tarif à définir',
    description: 'Pour les organisations qui souhaitent accéder à l’offre complète.',
    features: ['Accès complet aux fonctionnalités', 'Sans paiement intégré', 'Changement d’offre à tout moment'],
  },
];

const Offers = () => {
  const { organizationId: orgId, loadingOrganizations } = useOrganizationRoute();
  const { role } = useAdminAuth();
  const { activeOrganization } = useTournament();
  const offerQuery = useOrganizationOffer(orgId);
  const updateOffer = useUpdateOrganizationOffer();
  const [selectedOffer, setSelectedOffer] = useState<OrganizationOffer | null>(null);

  const confirmChange = async () => {
    if (!orgId || !selectedOffer) return;
    try {
      await updateOffer.mutateAsync({ organizationId: orgId, offer: selectedOffer });
      toast.success('L’offre de l’organisation a été mise à jour.');
      setSelectedOffer(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de modifier l’offre.');
    }
  };

  if (loadingOrganizations) {
    return <div className="flex min-h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  if (!orgId) {
    return <p role="alert" className="text-sm text-destructive">Aucune organisation sélectionnée.</p>;
  }

  if (offerQuery.isLoading) {
    return <div className="flex min-h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  if (offerQuery.isError) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <p className="font-semibold">Impossible de charger l’offre actuelle</p>
          <p className="text-sm text-muted-foreground">{offerQuery.error.message}</p>
          <Button variant="outline" onClick={() => void offerQuery.refetch()}>Réessayer</Button>
        </CardContent>
      </Card>
    );
  }

  const currentOffer = offerQuery.data?.offer;
  const canManageOffer = role === 'ORGANISATION'
    && activeOrganization?.id === orgId
    && ['OWNER', 'ADMIN'].includes(activeOrganization?.membershipRole ?? '');

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Organisation</p>
        <h1 className="mt-1 text-2xl font-semibold">Offres</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Consultez l’offre en cours et choisissez celle qui correspond à votre organisation.
        </p>
      </header>

      <Card className="border-primary/20 bg-primary/[0.03]">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Offre actuelle</p>
              <p className="text-lg font-semibold">{offers.find((offer) => offer.code === currentOffer)?.title ?? currentOffer}</p>
            </div>
          </div>
          <Badge className="bg-primary">Offre actuelle</Badge>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {offers.map((offer, index) => {
          const current = offer.code === currentOffer;
          return (
            <Card key={offer.code} className={current ? 'border-primary shadow-md' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    {index === 2 ? <Sparkles className="h-5 w-5 text-amber-500" /> : <Crown className="h-5 w-5 text-primary" />}
                    {offer.title}
                  </CardTitle>
                  {current && <Badge variant="secondary">Actuelle</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{offer.description}</p>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-xl font-semibold">{offer.price}</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {offer.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  className="w-full"
                  variant={current ? 'outline' : 'default'}
                  disabled={current || !canManageOffer}
                  onClick={() => setSelectedOffer(offer.code)}
                >
                  {current ? 'Offre sélectionnée' : 'Choisir cette offre'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {!canManageOffer && (
        <p className="text-sm text-muted-foreground">Seuls les administrateurs de l’organisation peuvent changer l’offre.</p>
      )}

      <AppDialog
        open={Boolean(selectedOffer)}
        onOpenChange={(open) => !open && !updateOffer.isPending && setSelectedOffer(null)}
        title="Confirmer le changement d’offre"
        description={`Passer à l’offre ${offers.find((offer) => offer.code === selectedOffer)?.title ?? ''} ? Aucun paiement ne sera effectué.`}
        footer={(
          <>
            <Button type="button" variant="outline" onClick={() => setSelectedOffer(null)} disabled={updateOffer.isPending}>
              Annuler
            </Button>
            <Button type="button" onClick={() => void confirmChange()} disabled={updateOffer.isPending}>
              {updateOffer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmer
            </Button>
          </>
        )}
      >
        <p className="text-sm text-muted-foreground">La nouvelle offre sera appliquée immédiatement, sans intégration de paiement.</p>
      </AppDialog>
    </section>
  );
};

export default Offers;
