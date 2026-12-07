import { Organization } from '@/data/models/Organization';

export const slugifyRouteSegment = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

export const getOrganizationSlug = (organization: Organization): string => {
  const slug = organization.slug?.trim();
  const normalizedSlug = slug ? slugifyRouteSegment(slug) : '';
  return normalizedSlug || slugifyRouteSegment(organization.name);
};

export const getOrganizationPath = (organization: Organization, suffix = ''): string => {
  const path = `/admin/organisations/${encodeURIComponent(getOrganizationSlug(organization))}`;
  return suffix ? `${path}/${suffix.replace(/^\/+/, '')}` : path;
};
