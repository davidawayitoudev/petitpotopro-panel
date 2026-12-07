import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTournament } from '@/contexts/TournamentContext';
import { getOrganizationPath, getOrganizationSlug } from '@/lib/organizationRoutes';

export const useOrganizationRoute = () => {
  const { organizationSlug = '' } = useParams<{ organizationSlug: string }>();
  const { organizations, loadingOrganizations } = useTournament();
  const navigate = useNavigate();
  const location = useLocation();

  const organization = organizations.find(
    (item) => item.slug === organizationSlug || getOrganizationSlug(item) === organizationSlug || item.id === organizationSlug,
  );

  useEffect(() => {
    if (!organization || loadingOrganizations || organization.id !== organizationSlug) return;

    const oldPrefix = `/admin/organisations/${encodeURIComponent(organizationSlug)}`;
    const suffix = location.pathname.startsWith(oldPrefix)
      ? location.pathname.slice(oldPrefix.length)
      : '';
    const canonicalPath = `${getOrganizationPath(organization)}${suffix}${location.search}${location.hash}`;
    navigate(canonicalPath, { replace: true });
  }, [loadingOrganizations, location.hash, location.pathname, location.search, navigate, organization, organizationSlug]);

  return {
    organization,
    organizationId: organization?.id,
    organizationSlug: organization ? getOrganizationSlug(organization) : organizationSlug,
    loadingOrganizations,
  };
};
