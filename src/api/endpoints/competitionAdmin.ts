import api from '../config/axios';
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
  OrganizationLimitsInput,
  RegistrationRequestInput,
  RegistrationRequestsQuery,
  RegistrationReviewInput,
  ReviewPlayerInput,
} from '@/data/models/CompetitionAdmin';

const ADMIN = '/admin';

export const competitionAdminEndpoints = {
  createPublicRegistration: (tournamentId: string, data: RegistrationRequestInput) =>
    api.post(`/public/tournaments/${tournamentId}/registration-requests`, data),
  listAdminRegistrations: (params?: RegistrationRequestsQuery) =>
    api.get(`${ADMIN}/registration-requests`, { params }),
  getAdminRegistration: (requestId: string) =>
    api.get(`${ADMIN}/registration-requests/${requestId}`),
  approveAdminRegistration: (requestId: string, data?: ApproveRegistrationInput) =>
    api.post(`${ADMIN}/registration-requests/${requestId}/approve`, data),
  rejectAdminRegistration: (requestId: string, data: RegistrationReviewInput) =>
    api.post(`${ADMIN}/registration-requests/${requestId}/reject`, data),
  requestAdminRegistrationInfo: (requestId: string, data: RegistrationReviewInput) =>
    api.post(`${ADMIN}/registration-requests/${requestId}/needs-info`, data),
  listOrganizationRegistrations: (orgId: string, tournamentId: string, params?: RegistrationRequestsQuery) =>
    api.get(`/organizations/${orgId}/tournaments/${tournamentId}/registration-requests`, { params }),
  getOrganizationRegistration: (orgId: string, tournamentId: string, requestId: string) =>
    api.get(`/organizations/${orgId}/tournaments/${tournamentId}/registration-requests/${requestId}`),
  approveOrganizationRegistration: (
    orgId: string,
    tournamentId: string,
    requestId: string,
    data?: ApproveRegistrationInput,
  ) => api.post(`/organizations/${orgId}/tournaments/${tournamentId}/registration-requests/${requestId}/approve`, data),
  rejectOrganizationRegistration: (
    orgId: string,
    tournamentId: string,
    requestId: string,
    data: RegistrationReviewInput,
  ) => api.post(`/organizations/${orgId}/tournaments/${tournamentId}/registration-requests/${requestId}/reject`, data),
  requestOrganizationRegistrationInfo: (
    orgId: string,
    tournamentId: string,
    requestId: string,
    data: RegistrationReviewInput,
  ) => api.post(`/organizations/${orgId}/tournaments/${tournamentId}/registration-requests/${requestId}/needs-info`, data),
  getPlayerDuplicates: () => api.get(`${ADMIN}/players/duplicates`),
  mergePlayers: (data: MergePlayersInput) => api.post(`${ADMIN}/players/merge`, data),
  approveTeamPlayerInvitation: (invitationId: string) =>
    api.post(`${ADMIN}/team-player-invitations/${invitationId}/approve`),
  getMyTeams: () => api.get('/me/teams'),
  createParticipation: (tournamentId: string, data: CreateParticipationInput) =>
    api.post(`/tournaments/${tournamentId}/participations`, data),
  decideParticipation: (orgId: string, tournamentId: string, participationId: string, data: DecideParticipationInput) =>
    api.patch(`/organizations/${orgId}/tournaments/${tournamentId}/participations/${participationId}`, data),
  invitePlayerToTeam: (teamId: string, data: CreateTeamPlayerInvitationInput) =>
    api.post(`/teams/${teamId}/players`, data),
  createTransfer: (tournamentId: string, data: CreateTransferInput) =>
    api.post(`/tournaments/${tournamentId}/transfers`, data),
  getTransferTeams: (tournamentId: string) =>
    api.get(`/tournaments/${tournamentId}/transfer-teams`),
  getTransfers: (tournamentId: string) =>
    api.get(`/tournaments/${tournamentId}/transfers`),
  decideTransfer: (orgId: string, tournamentId: string, transferId: string, data: DecideTransferInput) =>
    api.patch(`/organizations/${orgId}/tournaments/${tournamentId}/transfers/${transferId}`, data),
  reviewPlayer: (playerId: string, data: ReviewPlayerInput) =>
    api.patch(`/players/${playerId}/review`, data),
  decideTeamClaimAsStaff: (teamId: string, claimId: string, data: DecideTeamClaimInput) =>
    api.post(`/teams/${teamId}/claims/${claimId}/decide`, data),
  getReviewQueue: () => api.get(`${ADMIN}/review-queue`),
  cancelCreation: (data: CancelCreationInput) =>
    api.post(`${ADMIN}/review-queue/cancel-creation`, data),
  getOrganizationLimits: (orgId: string) =>
    api.get(`${ADMIN}/organizations/${orgId}/limits`),
  setOrganizationLimits: (orgId: string, data: OrganizationLimitsInput) =>
    api.patch(`${ADMIN}/organizations/${orgId}/limits`, data),
  suspendPlayer: (playerId: string) =>
    api.post(`${ADMIN}/review-queue/players/${playerId}/suspend`),
  unsuspendPlayer: (playerId: string) =>
    api.post(`${ADMIN}/review-queue/players/${playerId}/unsuspend`),
  suspendTeam: (teamId: string) =>
    api.post(`${ADMIN}/review-queue/teams/${teamId}/suspend`),
  unsuspendTeam: (teamId: string) =>
    api.post(`${ADMIN}/review-queue/teams/${teamId}/unsuspend`),
  decideTeamClaimAsAdmin: (claimId: string, data: DecideTeamClaimInput) =>
    api.post(`${ADMIN}/team-claims/${claimId}/decide`, data),
  lookupPlayerLicence: (licence: string) =>
    api.get('/players/lookup', { params: { licence } }),
  verifyPublicLicence: (licenceNo: string) =>
    api.get(`/public/licences/${encodeURIComponent(licenceNo)}`),
  getTournamentPlayerStats: (tournamentId: string) =>
    api.get(`/players/tournoi/${tournamentId}/stats`),
  getTournamentInvite: (orgId: string, tournamentId: string) =>
    api.get(`/organizations/${orgId}/tournaments/${tournamentId}/invite`),
  createTournamentInvite: (orgId: string, tournamentId: string, data?: Record<string, unknown>) =>
    api.post(`/organizations/${orgId}/tournaments/${tournamentId}/invite`, data ?? {}),
  updateTournamentInvite: (orgId: string, tournamentId: string, data: Record<string, unknown>) =>
    api.patch(`/organizations/${orgId}/tournaments/${tournamentId}/invite`, data),
  getPublicInvite: (token: string) =>
    api.get(`/public/invites/${encodeURIComponent(token)}`),
  searchPublicInviteTeams: (token: string, query: string, page = 1) =>
    api.get(`/public/invites/${encodeURIComponent(token)}/teams`, { params: { q: query, page } }),
  getPublicInviteTeamPlayers: (token: string, teamId: string) =>
    api.get(`/public/invites/${encodeURIComponent(token)}/teams/${encodeURIComponent(teamId)}/players`),
  createPublicInviteRegistration: (token: string, data: FormData) =>
    api.post(`/public/invites/${encodeURIComponent(token)}/registration-requests`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};
