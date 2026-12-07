export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';

export interface RegistrationRequestTeamSummary {
  teamName: string;
  city: string;
  logoUrl: string | null;
  coachName: string | null;
  playerCount: number;
  players: Array<{
    name: string;
    numeroMaillot: number | null;
    position: string | null;
  }>;
}

export interface RegistrationRequestSummary {
  id: string;
  status: RegistrationStatus;
  tournament_id?: string;
  contact_phone?: string;
  review_note?: string | null;
  created_team_id?: string | null;
  created_at?: string;
  team_summary?: RegistrationRequestTeamSummary;
  payload?: Record<string, unknown>;
  playerSuspects?: unknown[];
  teamsSuspects?: unknown[];
}

export interface RegistrationRequestsQuery {
  status?: RegistrationStatus;
  tournamentId?: string;
}

export interface RegistrationReviewInput {
  reviewNote: string;
}

export type PlayerDecision =
  | { action: 'attach'; licenceNo: string }
  | { action: 'create'; justification: string };

export interface ApproveRegistrationInput {
  playerDecisions?: Record<string, PlayerDecision>;
  teamId?: string;
}

export interface RegistrationRequestInput {
  teamName: string;
  city: string;
  contactPhone: string;
  players: Array<
    | { hasLicence: true; licenceNo: string }
    | {
        hasLicence: false;
        firstName: string;
        lastName: string;
        birthDate: string;
        phone?: string;
        photoUrl?: string;
        position?: string;
      }
  >;
  logoUrl?: string;
  coach?: { name: string; phone?: string };
  captainIndex?: number;
}

export interface MergePlayersInput {
  keepId: string;
  mergeId: string;
}

export interface DecideTeamClaimInput {
  status: 'approved' | 'rejected';
  reviewNote?: string;
}

export interface CancelCreationInput {
  entityType: 'player' | 'team';
  entityId: string;
  reason: string;
}

export interface OrganizationLimitsInput {
  maxTeamsCreated?: number | null;
  maxPlayersCreated?: number | null;
  isVerified?: boolean;
}

export interface OrganizationLimits {
  organization_id: string;
  max_teams_created: number | null;
  max_players_created: number | null;
  is_verified: boolean;
  updated_by?: string | null;
  updated_at?: string;
}

export interface CreateParticipationInput {
  teamId: string;
  playerIds: string[];
  jerseyNumbers?: Record<string, number>;
}

export interface DecideParticipationInput {
  status: 'approved' | 'rejected';
  reason?: string;
}

export type CreateTeamPlayerInvitationInput =
  | { licenceNo: string }
  | {
      newPlayer: {
        hasLicence: false;
        firstName: string;
        lastName: string;
        birthDate: string;
        phone?: string;
      };
    };

export interface TournamentInviteData {
  id?: string;
  tournamentId?: string;
  organizationId?: string;
  token?: string;
  isActive?: boolean;
  expiresAt?: string | null;
  maxRequests?: number | null;
  createdBy?: string;
  createdAt?: string;
  requestCount?: number;
  inviteUrl?: string;
}

export interface PublicTournamentInvite {
  id: string;
  tournamentId: string;
  name: string;
  logo?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  expiresAt?: string | null;
  maxRequests?: number | null;
  requestCount?: number;
  message?: string;
}

export interface PublicInviteTeam {
  id: string;
  name: string;
  logo?: string | null;
  city?: string | null;
  licenceNo?: string | null;
  playersCount?: number;
}

export interface PublicInviteTeamSearchResult {
  items: PublicInviteTeam[];
  total: number;
  page: number;
  limit: number;
}

export interface PublicInvitePlayer {
  id: string;
  firstName?: string;
  lastName?: string;
  poste?: string;
  numeroMaillot?: number;
  photoUrl?: string | null;
  licenceNo?: string | null;
}

export interface InviteRegistrationPlayerInput {
  playerId?: string;
  licenceNo?: string;
  firstName?: string;
  lastName?: string;
  poste?: string;
  numeroMaillot?: number;
  age?: number;
  dateNaissance?: string;
  phone?: string;
  photo?: string;
}

export interface InviteRegistrationRequestInput {
  team: {
    existingTeamId?: string;
    name?: string;
    coach?: string;
    city?: string;
    contactPhone: string;
  };
  players: InviteRegistrationPlayerInput[];
}

export interface CreateTransferInput {
  playerId: string;
  toTournamentTeamId: string;
  type: 'transfer' | 'loan';
  loanUntil?: string;
}

export interface TransferHistoryEntry {
  id: string;
  player_id: string;
  type: 'transfer' | 'loan';
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  loan_until: string | null;
  created_at: string;
  first_name: string;
  last_name: string;
  photo_url: string | null;
  from_team_name: string;
  to_team_name: string;
}

export interface TransferDestinationTeam {
  tournamentTeamId: string;
  teamId: string;
  name: string;
  logoUrl?: string;
  city?: string;
}

export interface DecideTransferInput {
  status: 'approved' | 'rejected';
}

export interface ReviewPlayerInput {
  resolved: boolean;
}

export interface PlayerLookupResult {
  firstName?: string;
  lastName?: string;
  lastNameInitial?: string;
  photoUrl?: string | null;
  licenceNo?: string;
}

export interface PublicLicenceResult {
  type: 'joueur' | 'équipe';
  name: string;
  photo?: string | null;
  status: 'active' | 'suspendue';
}

export interface MyTeam {
  id: string;
  name: string;
  licence_no?: string;
  city?: string;
  logo_url?: string | null;
  role?: string;
  players: Array<{
    id: string;
    licenceNo?: string;
    firstName?: string;
    lastName?: string;
  }>;
}

export interface TournamentPlayerStats {
  totalPlayers?: number;
  totalGoals?: number;
  totalAssists?: number;
  [key: string]: number | string | undefined;
}
