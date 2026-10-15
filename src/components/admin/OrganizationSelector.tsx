import { ChevronsUpDown, Building2, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTournament } from '@/contexts/TournamentContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const OrganizationSelector = () => {
  const { activeOrganization, organizations, loadingOrganizations, selectOrganization } = useTournament();
  const navigate = useNavigate();

  if (loadingOrganizations) {
    return <div className="h-9 rounded-lg bg-muted/50 animate-pulse" />;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between border border-border/50">
          <span className="flex items-center gap-2 truncate">
            <Building2 className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{activeOrganization?.name ?? 'Vue globale'}</span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[260px]">
        <DropdownMenuLabel>Contexte organisation</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => {
          selectOrganization(null);
          navigate('/admin/dashboard');
        }}>
          <span className="w-4">{!activeOrganization && <Check className="h-4 w-4" />}</span>
          Vue globale
        </DropdownMenuItem>
        {organizations.map((organization) => (
          <DropdownMenuItem
            key={organization.id}
            onSelect={() => {
              selectOrganization(organization);
              navigate('/admin/dashboard');
            }}
          >
            <span className="w-4">
              {activeOrganization?.id === organization.id && <Check className="h-4 w-4" />}
            </span>
            <span className="truncate">{organization.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
