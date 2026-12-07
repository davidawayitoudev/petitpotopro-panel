import { Organization } from '@/data/models/Organization';
import { Tournoi } from '@/data/models/Tournoi';
import { getOrganizationSlug, slugifyRouteSegment } from '@/lib/organizationRoutes';

export const getTournamentSlug = (tournament: Tournoi): string => {
  const explicitSlug = tournament.slug?.trim();
  const normalizedExplicitSlug = explicitSlug ? slugifyRouteSegment(explicitSlug) : '';
  if (normalizedExplicitSlug) return normalizedExplicitSlug;

  const year = tournament.annee
    ? new Date(tournament.annee).getFullYear()
    : undefined;
  const segments = [
    tournament.name,
    tournament.editionName || (tournament.edition ? `edition-${tournament.edition}` : ''),
    year && !Number.isNaN(year) ? String(year) : '',
  ].filter(Boolean);

  return slugifyRouteSegment(segments.join('-'));
};

export const getTournamentOrganization = (
  tournament: Tournoi,
  organizations: Organization[],
  fallback?: Organization | null,
): Organization | undefined => {
  const organizationId = tournament.organizationId ?? tournament.organization?.id;
  return organizations.find((organization) => organization.id === organizationId) ?? fallback ?? undefined;
};

export const getTournamentPath = (
  tournament: Tournoi,
  organizations: Organization[],
  section = 'dashboard',
  fallbackOrganization?: Organization | null,
): string => {
  const organization = getTournamentOrganization(tournament, organizations, fallbackOrganization);
  const organizationSlug = organization
    ? getOrganizationSlug(organization)
    : slugifyRouteSegment(tournament.organization?.slug ?? tournament.organization?.name ?? 'organisation');
  return `/admin/tournois/${encodeURIComponent(organizationSlug)}/${encodeURIComponent(getTournamentSlug(tournament))}/${section}`;
};

export const getTournamentRouteKey = (
  tournament: Tournoi,
  organizations: Organization[],
  fallbackOrganization?: Organization | null,
): string => {
  const organization = getTournamentOrganization(tournament, organizations, fallbackOrganization);
  const organizationSlug = organization
    ? getOrganizationSlug(organization)
    : slugifyRouteSegment(tournament.organization?.slug ?? tournament.organization?.name ?? 'organisation');
  return `${organizationSlug}--${getTournamentSlug(tournament)}`;
};

export const getPublicTournamentRegistrationPath = (
  tournament: Tournoi,
  organizations: Organization[],
): string => {
  const organization = getTournamentOrganization(tournament, organizations);
  const organizationSlug = organization
    ? getOrganizationSlug(organization)
    : slugifyRouteSegment(tournament.organization?.slug ?? tournament.organization?.name ?? 'organisation');
  return `/public/tournaments/${encodeURIComponent(organizationSlug)}/${encodeURIComponent(getTournamentSlug(tournament))}/registration`;
};
