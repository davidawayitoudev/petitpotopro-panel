import { useMemo, useState } from 'react';
import { Search, Shield } from 'lucide-react';
import { useAdmins } from '@/hooks/useAdminQueries';
import { Input } from '@/components/ui/input';
import { LoadingData } from '@/components/ui/LoadingData';

const Admins = () => {
  const query = useAdmins();
  const [search, setSearch] = useState('');
  const admins = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (query.data ?? []).filter((admin) =>
      !term || admin.nomComplet.toLocaleLowerCase().includes(term) || admin.email.toLocaleLowerCase().includes(term),
    );
  }, [query.data, search]);

  if (query.isLoading) return <LoadingData message="Chargement des comptes administrateurs…" />;
  if (query.isError) {
    return <p role="alert" className="rounded-xl border border-red-100 bg-white p-6 text-sm text-red-600">{query.error.message}</p>;
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Comptes administrateurs</h1>
        <p className="mt-1 text-sm text-muted-foreground">Liste des comptes renvoyés par l’API des comptes.</p>
      </header>
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un compte" />
      </div>
      {admins.length ? (
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Compte</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">E-mail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary"><Shield className="h-4 w-4" /></span>
                        <span className="font-medium">{admin.nomComplet}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{admin.email || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : <p className="rounded-xl border border-gray-100 bg-white p-8 text-center text-sm text-muted-foreground">Aucun compte trouvé.</p>}
    </section>
  );
};

export default Admins;
