export const organizationTournamentPath = (
  organizationId: string,
  tournoiId: string,
  ...segments: string[]
) =>
  `/organizations/${encodeURIComponent(organizationId)}/tournois/${encodeURIComponent(tournoiId)}`
  + (segments.length ? `/${segments.map(encodeURIComponent).join('/')}` : '');
