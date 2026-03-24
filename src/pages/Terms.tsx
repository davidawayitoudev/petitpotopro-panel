import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/20 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">
              Conditions Générales d'Utilisation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <section>
              <h3 className="text-lg font-semibold mb-3">1. Objet et champ d'application</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Les présentes Conditions Générales d'Utilisation (CGU) régissent l'utilisation de la plateforme Petitpoto, 
                une application de paris sportifs en ligne. En utilisant nos services, vous acceptez pleinement et sans réserve 
                l'ensemble des termes et conditions énoncés ci-après.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">2. Conditions d'accès</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                L'utilisation de Petitpoto est réservée aux personnes majeures (18 ans et plus) résidant au Togo. 
                Vous devez fournir des informations exactes et complètes lors de votre inscription et maintenir 
                ces informations à jour. Toute utilisation frauduleuse ou avec de fausses informations entraînera 
                la suspension immédiate de votre compte.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">3. Fonctionnement des paris</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Petitpoto propose des paris sur des événements sportifs. Les cotes sont déterminées par notre système 
                et peuvent varier en fonction de l'évolution des paris. Tous les paris sont définitifs une fois validés. 
                Les résultats sont déterminés selon les règles officielles des compétitions concernées.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">4. Portefeuille et paiements</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Chaque utilisateur dispose d'un portefeuille virtuel pour effectuer ses paris. Les dépôts et retraits 
                sont soumis à vérification. Les gains sont crédités automatiquement après confirmation des résultats. 
                Petitpoto se réserve le droit de suspendre les transactions en cas de soupçon de fraude.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">5. Responsabilités de l'utilisateur</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Vous vous engagez à utiliser la plateforme de manière responsable et conforme aux lois en vigueur. 
                Il est interdit de créer plusieurs comptes, de manipuler les résultats ou d'utiliser des moyens 
                frauduleux pour obtenir un avantage. Le jeu compulsif est déconseillé et des mesures d'auto-exclusion 
                sont disponibles sur demande.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">6. Protection des données</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Vos données personnelles sont traitées conformément à notre politique de confidentialité. 
                Nous nous engageons à protéger vos informations et à ne les utiliser que dans le cadre de nos services. 
                Vous disposez d'un droit d'accès, de rectification et de suppression de vos données.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">7. Limitations de responsabilité</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Petitpoto ne peut être tenu responsable des pertes financières résultant de l'utilisation de la plateforme. 
                Les paris comportent des risques et les utilisateurs parient à leurs propres risques. 
                Nous ne garantissons pas l'exactitude absolue des informations sportives affichées.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">8. Suspension et résiliation</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Petitpoto se réserve le droit de suspendre ou de résilier un compte en cas de violation des présentes CGU, 
                d'activité frauduleuse ou de comportement inapproprié. En cas de résiliation, les fonds du portefeuille 
                seront restitués après vérification, déduction faite des frais applicables.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">9. Modifications des CGU</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Les présentes CGU peuvent être modifiées à tout moment. Les utilisateurs seront informés des changements 
                et leur utilisation continue de la plateforme constituera une acceptation des nouvelles conditions.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">10. Droit applicable et juridiction</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Les présentes CGU sont régies par le droit togolais. Tout litige relatif à l'utilisation de Petitpoto 
                sera soumis à la juridiction exclusive des tribunaux compétents du Togo.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">11. Contact</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Pour toute question concernant ces conditions d'utilisation, vous pouvez nous contacter via WhatsApp au +228 70 12 88 88 
                ou par email à getintouch@tensecursarl.com.
              </p>
            </section>

            <p className="text-xs text-muted-foreground text-center mt-8">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Terms;