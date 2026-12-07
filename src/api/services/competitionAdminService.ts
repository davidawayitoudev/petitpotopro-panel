import { AxiosResponse } from 'axios';
import { competitionAdminEndpoints } from '@/api/endpoints/competitionAdmin';
import {
  ApproveRegistrationInput,
  CancelCreationInput,
  CreateParticipationInput,
  CreateTeamPlayerInvitationInput,
  CreateTransferInput,
  DecideParticipationInput,
  DecideTeamClaimInput,
  DecideTransferInput,
  MergePlayersInput,
  MyTeam,
  OrganizationLimits,
  OrganizationLimitsInput,
  PlayerLookupResult,
  RegistrationRequestInput,
  RegistrationRequestSummary,
  RegistrationRequestsQuery,
  RegistrationReviewInput,
  ReviewPlayerInput,
  TournamentPlayerStats,
  PublicLicenceResult,
  PublicTournamentInvite,
  PublicInviteTeam,
  PublicInvitePlayer,
  PublicInviteTeamSearchResult,
  InviteRegistrationRequestInput,
  TournamentInviteData,
  TransferDestinationTeam,
  TransferHistoryEntry,
} from '@/data/models/CompetitionAdmin';

type RecordValue = Record<string, unknown>;

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isTransferHistoryEntry = (value: unknown): value is TransferHistoryEntry =>
  isRecord(value)
  && typeof value.id === 'string'
  && typeof value.player_id === 'string'
  && ['transfer', 'loan'].includes(String(value.type))
  && ['pending', 'approved', 'rejected', 'completed'].includes(String(value.status))
  && typeof value.created_at === 'string'
  && typeof value.first_name === 'string'
  && typeof value.last_name === 'string'
  && typeof value.from_team_name === 'string'
  && typeof value.to_team_name === 'string';

const unwrap = (value: unknown): unknown => {
  let result = value;
  for (let depth = 0; depth < 4 && isRecord(result) && 'data' in result; depth += 1) {
    result = result.data;
  }
  return result;
};

const asList = (value: unknown): unknown[] => {
  const unwrapped = unwrap(value);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (!isRecord(unwrapped)) return [];
  for (const key of ['items', 'results', 'players', 'teams', 'teamClaims', 'duplicates']) {
    if (Array.isArray(unwrapped[key])) return unwrapped[key];
  }
  return [];
};

const toRegistrationRequest = (value: unknown): RegistrationRequestSummary | undefined => {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.status !== 'string') return undefined;
  const status = value.status;
  if (!['pending', 'approved', 'rejected', 'needs_info'].includes(status)) return undefined;
  return {
    id: value.id,
    status: status as RegistrationRequestSummary['status'],
    tournament_id: typeof value.tournament_id === 'string' ? value.tournament_id : undefined,
    contact_phone: typeof value.contact_phone === 'string' ? value.contact_phone : undefined,
    review_note: typeof value.review_note === 'string' ? value.review_note : null,
    created_team_id: typeof value.created_team_id === 'string' ? value.created_team_id : null,
    created_at: typeof value.created_at === 'string' ? value.created_at : undefined,
    team_summary: isRecord(value.team_summary)
      && typeof value.team_summary.teamName === 'string'
      && typeof value.team_summary.city === 'string'
      && typeof value.team_summary.playerCount === 'number'
      && Array.isArray(value.team_summary.players)
      ? {
          teamName: value.team_summary.teamName,
          city: value.team_summary.city,
          logoUrl: typeof value.team_summary.logoUrl === 'string' ? value.team_summary.logoUrl : null,
          coachName: typeof value.team_summary.coachName === 'string' ? value.team_summary.coachName : null,
          playerCount: value.team_summary.playerCount,
          players: value.team_summary.players.filter(isRecord).map((player) => ({
            name: typeof player.name === 'string' ? player.name : '',
            numeroMaillot: typeof player.numeroMaillot === 'number' ? player.numeroMaillot : null,
            position: typeof player.position === 'string' ? player.position : null,
          })),
        }
      : undefined,
    payload: isRecord(value.payload) ? value.payload : undefined,
    playerSuspects: Array.isArray(value.playerSuspects) ? value.playerSuspects : undefined,
    teamsSuspects: Array.isArray(value.teamsSuspects) ? value.teamsSuspects : undefined,
  };
};

const responseData = <T>(response: AxiosResponse<T>): T => response.data;

class CompetitionAdminService {
  async createPublicRegistration(tournamentId: string, data: RegistrationRequestInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.createPublicRegistration(tournamentId, data));
  }

  async listAdminRegistrations(query: RegistrationRequestsQuery): Promise<RegistrationRequestSummary[]> {
    const response = await competitionAdminEndpoints.listAdminRegistrations(query);
    return asList(response.data).map(toRegistrationRequest).filter(
      (item): item is RegistrationRequestSummary => item !== undefined,
    );
  }

  async getAdminRegistration(requestId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.getAdminRegistration(requestId));
  }

  async approveAdminRegistration(requestId: string, data?: ApproveRegistrationInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.approveAdminRegistration(requestId, data));
  }

  async rejectAdminRegistration(requestId: string, data: RegistrationReviewInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.rejectAdminRegistration(requestId, data));
  }

  async requestAdminRegistrationInfo(requestId: string, data: RegistrationReviewInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.requestAdminRegistrationInfo(requestId, data));
  }

  async listOrganizationRegistrations(
    orgId: string,
    tournamentId: string,
    query: RegistrationRequestsQuery,
  ): Promise<RegistrationRequestSummary[]> {
    const response = await competitionAdminEndpoints.listOrganizationRegistrations(orgId, tournamentId, query);
    return asList(response.data).map(toRegistrationRequest).filter(
      (item): item is RegistrationRequestSummary => item !== undefined,
    );
  }

  async getOrganizationRegistration(orgId: string, tournamentId: string, requestId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.getOrganizationRegistration(orgId, tournamentId, requestId));
  }

  async approveOrganizationRegistration(
    orgId: string,
    tournamentId: string,
    requestId: string,
    data?: ApproveRegistrationInput,
  ): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.approveOrganizationRegistration(orgId, tournamentId, requestId, data));
  }

  async rejectOrganizationRegistration(
    orgId: string,
    tournamentId: string,
    requestId: string,
    data: RegistrationReviewInput,
  ): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.rejectOrganizationRegistration(orgId, tournamentId, requestId, data));
  }

  async requestOrganizationRegistrationInfo(
    orgId: string,
    tournamentId: string,
    requestId: string,
    data: RegistrationReviewInput,
  ): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.requestOrganizationRegistrationInfo(orgId, tournamentId, requestId, data));
  }

  async getPlayerDuplicates(): Promise<unknown[]> {
    const response = await competitionAdminEndpoints.getPlayerDuplicates();
    return asList(response.data);
  }

  async mergePlayers(data: MergePlayersInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.mergePlayers(data));
  }

  async approveTeamPlayerInvitation(invitationId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.approveTeamPlayerInvitation(invitationId));
  }

  async getMyTeams(): Promise<MyTeam[]> {
    const response = await competitionAdminEndpoints.getMyTeams();
    return asList(response.data).filter((item): item is MyTeam =>
      isRecord(item)
      && typeof item.id === 'string'
      && typeof item.name === 'string'
      && Array.isArray(item.players),
    );
  }

  async createParticipation(tournamentId: string, data: CreateParticipationInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.createParticipation(tournamentId, data));
  }

  async decideParticipation(
    orgId: string,
    tournamentId: string,
    participationId: string,
    data: DecideParticipationInput,
  ): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.decideParticipation(orgId, tournamentId, participationId, data));
  }

  async invitePlayerToTeam(teamId: string, data: CreateTeamPlayerInvitationInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.invitePlayerToTeam(teamId, data));
  }

  async createTransfer(tournamentId: string, data: CreateTransferInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.createTransfer(tournamentId, data));
  }

  async getTransferTeams(tournamentId: string): Promise<TransferDestinationTeam[]> {
    const response = await competitionAdminEndpoints.getTransferTeams(tournamentId);
    return asList(response.data).flatMap((value) => {
      if (!isRecord(value)
        || typeof value.tournament_team_id !== 'string'
        || typeof value.team_id !== 'string'
        || typeof value.name !== 'string') {
        return [];
      }

      return [{
        tournamentTeamId: value.tournament_team_id,
        teamId: value.team_id,
        name: value.name,
        logoUrl: typeof value.logo_url === 'string' ? value.logo_url : undefined,
        city: typeof value.city === 'string' ? value.city : undefined,
      }];
    });
  }

  async getTransfers(tournamentId: string): Promise<TransferHistoryEntry[]> {
    const response = await competitionAdminEndpoints.getTransfers(tournamentId);
    return asList(response.data).filter(isTransferHistoryEntry);
  }

  async decideTransfer(
    orgId: string,
    tournamentId: string,
    transferId: string,
    data: DecideTransferInput,
  ): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.decideTransfer(orgId, tournamentId, transferId, data));
  }

  async reviewPlayer(playerId: string, data: ReviewPlayerInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.reviewPlayer(playerId, data));
  }

  async decideTeamClaimAsStaff(teamId: string, claimId: string, data: DecideTeamClaimInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.decideTeamClaimAsStaff(teamId, claimId, data));
  }

  async getReviewQueue(): Promise<RecordValue> {
    const response = await competitionAdminEndpoints.getReviewQueue();
    const result = unwrap(response.data);
    if (!isRecord(result)) throw new Error('La file de revue du serveur est invalide.');
    return result;
  }

  async cancelCreation(data: CancelCreationInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.cancelCreation(data));
  }

  async getOrganizationLimits(orgId: string): Promise<OrganizationLimits> {
    const response = await competitionAdminEndpoints.getOrganizationLimits(orgId);
    const result = unwrap(response.data);
    if (!isRecord(result) || typeof result.organization_id !== 'string') {
      throw new Error('Les quotas renvoyés par le serveur sont invalides.');
    }
    return {
      organization_id: result.organization_id,
      max_teams_created: typeof result.max_teams_created === 'number' ? result.max_teams_created : null,
      max_players_created: typeof result.max_players_created === 'number' ? result.max_players_created : null,
      is_verified: result.is_verified === true,
      updated_by: typeof result.updated_by === 'string' ? result.updated_by : null,
      updated_at: typeof result.updated_at === 'string' ? result.updated_at : undefined,
    };
  }

  async setOrganizationLimits(orgId: string, data: OrganizationLimitsInput): Promise<OrganizationLimits> {
    const response = await competitionAdminEndpoints.setOrganizationLimits(orgId, data);
    const result = unwrap(response.data);
    if (!isRecord(result) || typeof result.organization_id !== 'string') {
      throw new Error('Les quotas renvoyés par le serveur sont invalides.');
    }
    return {
      organization_id: result.organization_id,
      max_teams_created: typeof result.max_teams_created === 'number' ? result.max_teams_created : null,
      max_players_created: typeof result.max_players_created === 'number' ? result.max_players_created : null,
      is_verified: result.is_verified === true,
      updated_by: typeof result.updated_by === 'string' ? result.updated_by : null,
      updated_at: typeof result.updated_at === 'string' ? result.updated_at : undefined,
    };
  }

  async suspendPlayer(playerId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.suspendPlayer(playerId));
  }

  async unsuspendPlayer(playerId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.unsuspendPlayer(playerId));
  }

  async suspendTeam(teamId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.suspendTeam(teamId));
  }

  async unsuspendTeam(teamId: string): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.unsuspendTeam(teamId));
  }

  async decideTeamClaimAsAdmin(claimId: string, data: DecideTeamClaimInput): Promise<unknown> {
    return responseData(await competitionAdminEndpoints.decideTeamClaimAsAdmin(claimId, data));
  }

  async lookupPlayerLicence(licence: string): Promise<PlayerLookupResult> {
    const response = await competitionAdminEndpoints.lookupPlayerLicence(licence);
    const result = unwrap(response.data);
    if (!isRecord(result)) throw new Error('La réponse de recherche de licence est invalide.');
    return {
      firstName: typeof result.firstName === 'string' ? result.firstName : undefined,
      lastName: typeof result.lastName === 'string' ? result.lastName : undefined,
      lastNameInitial: typeof result.lastNameInitial === 'string' ? result.lastNameInitial : undefined,
      photoUrl: typeof result.photoUrl === 'string' ? result.photoUrl : null,
      licenceNo: typeof result.licenceNo === 'string' ? result.licenceNo : undefined,
    };
  }

  async verifyPublicLicence(licenceNo: string): Promise<PublicLicenceResult> {
    const response = await competitionAdminEndpoints.verifyPublicLicence(licenceNo);
    const result = unwrap(response.data);
    if (!isRecord(result)
      || typeof result.type !== 'string'
      || typeof result.name !== 'string'
      || (result.status !== 'active' && result.status !== 'suspendue')) {
      throw new Error('La réponse de vérification de licence est invalide.');
    }
    return {
      type: result.type === 'équipe' ? 'équipe' : 'joueur',
      name: result.name,
      photo: typeof result.photo === 'string' ? result.photo : null,
      status: result.status,
    };
  }

  async getTournamentPlayerStats(tournamentId: string): Promise<TournamentPlayerStats> {
    const response = await competitionAdminEndpoints.getTournamentPlayerStats(tournamentId);
    const result = unwrap(response.data);
    if (!isRecord(result)) throw new Error('Les statistiques des joueurs sont invalides.');
    const stats: TournamentPlayerStats = {};
    for (const [key, value] of Object.entries(result)) {
      if (typeof value === 'number' || typeof value === 'string') stats[key] = value;
    }
    return stats;
  }

  async getTournamentInvite(orgId: string, tournamentId: string): Promise<TournamentInviteData | null> {
    const response = await competitionAdminEndpoints.getTournamentInvite(orgId, tournamentId);
    const result = unwrap(response.data);
    return isRecord(result) ? result as TournamentInviteData : null;
  }

  async createTournamentInvite(orgId: string, tournamentId: string, data?: Record<string, unknown>): Promise<TournamentInviteData> {
    const response = await competitionAdminEndpoints.createTournamentInvite(orgId, tournamentId, data);
    return (response.data ?? {}) as TournamentInviteData;
  }

  async updateTournamentInvite(orgId: string, tournamentId: string, data: Record<string, unknown>): Promise<TournamentInviteData> {
    const response = await competitionAdminEndpoints.updateTournamentInvite(orgId, tournamentId, data);
    return (response.data ?? {}) as TournamentInviteData;
  }

  async getPublicInvite(token: string): Promise<PublicTournamentInvite> {
    const response = await competitionAdminEndpoints.getPublicInvite(token);
    return (response.data ?? {}) as PublicTournamentInvite;
  }

  async searchPublicInviteTeams(token: string, query: string, page = 1): Promise<PublicInviteTeamSearchResult> {
    const response = await competitionAdminEndpoints.searchPublicInviteTeams(token, query, page);
    const result = unwrap(response.data);
    const items = asList(result).filter((item): item is PublicInviteTeam =>
      isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string',
    );
    return {
      items,
      total: isRecord(result) && typeof result.total === 'number' ? result.total : items.length,
      page: isRecord(result) && typeof result.page === 'number' ? result.page : page,
      limit: isRecord(result) && typeof result.limit === 'number' ? result.limit : 10,
    };
  }

  async getPublicInviteTeamPlayers(token: string, teamId: string): Promise<PublicInvitePlayer[]> {
    const response = await competitionAdminEndpoints.getPublicInviteTeamPlayers(token, teamId);
    return asList(response.data).filter((item): item is PublicInvitePlayer =>
      isRecord(item) && typeof item.id === 'string',
    );
  }

  async createPublicInviteRegistration(
    token: string,
    data: InviteRegistrationRequestInput,
    logo?: File,
  ): Promise<unknown> {
    const formData = new FormData();
    formData.append('payload', JSON.stringify(data));
    if (logo) formData.append('logo', logo);
    return responseData(await competitionAdminEndpoints.createPublicInviteRegistration(token, formData));
  }
}

export default new CompetitionAdminService();
