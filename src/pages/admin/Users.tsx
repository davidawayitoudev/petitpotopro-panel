import { useMemo, useState } from 'react';
import { Calendar, Mail, MapPin, Phone, Search, Users } from 'lucide-react';
import { LoadingData } from '@/components/ui/LoadingData';
import { useOrganizations, useUsers } from '@/hooks/useAdminQueries';
import { useClientPagination } from '@/hooks/useClientPagination';
import ClientPagination from '@/components/ui/ClientPagination';
import { SexEnum } from '@/data/models/User';

const AdminUsers = () => {
  const usersQuery = useUsers();
  const organizationsQuery = useOrganizations();
  const [search, setSearch] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const organizations = organizationsQuery.data ?? [];
  const term = search.trim().toLocaleLowerCase();
  const filtered = useMemo(() => users.filter((user) => {
    const matchesSearch = !term || [
      user.nomComplet,
      user.phone,
      user.email,
      user.country,
    ].some((value) => value?.toLocaleLowerCase().includes(term));
    return matchesSearch && (!organizationId || user.organizationId === organizationId);
  }), [users, term, organizationId]);
  const pagination = useClientPagination(filtered, `${search}|${organizationId}`);

  if (usersQuery.isLoading || organizationsQuery.isLoading) {
    return <LoadingData message="Chargement des comptes…" />;
  }
  if (usersQuery.isError || organizationsQuery.isError) {
    return (
      <p role="alert" className="rounded-xl border border-red-100 bg-white p-6 text-sm text-red-600">
        {usersQuery.error?.message ?? organizationsQuery.error?.message ?? 'Erreur lors du chargement des comptes.'}
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Comptes utilisateurs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered.length} compte{filtered.length === 1 ? '' : 's'} correspondant aux filtres.
        </p>
      </header>
      <div className="flex flex-wrap gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            aria-label="Rechercher un compte"
            className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm focus:border-[hsl(var(--primary))] focus:outline-none"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nom, téléphone, e-mail…"
          />
        </div>
        <select
          aria-label="Filtrer par organisation"
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          value={organizationId}
          onChange={(event) => setOrganizationId(event.target.value)}
        >
          <option value="">Toutes les organisations</option>
          {organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
        </select>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
          <Users className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          <h2 className="font-semibold text-gray-900">Aucun compte trouvé</h2>
          <p className="mt-1 text-sm text-gray-500">Modifiez les critères de recherche.</p>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Utilisateur', 'Contact', 'Solde', 'Statut', 'Rôle / organisation', 'Inscription'].map((title) => (
                      <th key={title} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pagination.paginatedItems.map((user) => (
                    <tr key={user.id} className="transition-colors hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 text-sm font-bold text-[hsl(var(--primary))]">
                            {user.avatarUrl !== '/default-avatar.png'
                              ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                              : user.initiales}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{user.nomComplet}</p>
                            <div className="mt-0.5 flex items-center gap-2 text-[10px] text-gray-400">
                              {user.sex && <span>{user.sex === SexEnum.MALE ? 'H' : user.sex === SexEnum.FEMALE ? 'F' : 'Autre'}</span>}
                              {user.country && <span className="flex items-center gap-0.5"><MapPin className="h-2.5 w-2.5" />{user.country}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-gray-900"><Phone className="h-3.5 w-3.5 text-gray-400" />{user.phone || '—'}</p>
                        {user.email && <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500"><Mail className="h-3 w-3 text-gray-400" />{user.email}</p>}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[hsl(var(--primary))]">{user.soldeFormatted}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${user.statusColor}`}>{user.statusLabel}</span></td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium">{user.role || 'Utilisateur'}</p>
                        <p className="text-xs text-gray-500">{organizations.find((organization) => organization.id === user.organizationId)?.name ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-gray-400" />{user.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : '—'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {pagination.totalPages > 1 && (
            <ClientPagination
              page={pagination.page}
              total={pagination.total}
              totalPages={pagination.totalPages}
              firstItem={pagination.firstItem}
              lastItem={pagination.lastItem}
              itemLabel="comptes"
              onPageChange={pagination.setPage}
            />
          )}
        </>
      )}
    </section>
  );
};

export default AdminUsers;
