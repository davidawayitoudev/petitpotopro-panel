import api from '../config/axios';

const TOURNAMENTS_ENDPOINT = '/tournaments';

export const tournamentPlanningEndpoints = {
  generateGroups: (tournamentId: string) =>
    api.post(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(tournamentId)}/planning/groups/generate`),
  generateMatches: (tournamentId: string) =>
    api.post(`${TOURNAMENTS_ENDPOINT}/${encodeURIComponent(tournamentId)}/planning/matches/generate`),
};
