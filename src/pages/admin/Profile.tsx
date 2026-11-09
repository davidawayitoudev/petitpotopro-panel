import { UserRound } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

const AdminProfile = () => {
  const { admin } = useAdminAuth();
  const fullName = admin?.nom?.trim() || 'Administrateur';

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Profil</h1>
        <p className="mt-1 text-sm text-muted-foreground">Informations du compte administrateur connecté.</p>
      </header>
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="h-7 w-7" />
          </div>
          <div>
            <h2 className="font-semibold">{fullName}</h2>
            <p className="text-sm text-muted-foreground">{admin?.role ?? 'Compte administrateur'}</p>
          </div>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs uppercase text-muted-foreground">Nom</dt><dd className="mt-1 text-sm">{fullName}</dd></div>
          <div><dt className="text-xs uppercase text-muted-foreground">E-mail</dt><dd className="mt-1 text-sm">{admin?.email || '—'}</dd></div>
        </dl>
        <p className="mt-6 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          La documentation backend ne prévoit pas encore de routes pour modifier le profil ou changer le mot de passe.
        </p>
      </div>
    </section>
  );
};

export default AdminProfile;
