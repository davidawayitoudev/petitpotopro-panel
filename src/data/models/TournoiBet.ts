// data/models/TournoiBet.ts
export interface TournoiBet {
  id: string;
  category: string;
  odds: Record<string, number>;
  competition: {
    id: string;
    name: string;
    editionName?: string;
    edition?: number;
  } | null;
  match: null;
  createdAt: string;
  updatedAt: string;
}

export interface TournoiBetDisplay extends TournoiBet {
  categoryLabel: string;
  competitionDisplay: string;
  oddsCount: number;
  oddsDisplay: string;
  categoryIcon?: string;
  oddsWithNames?: Record<string, { value: number; name: string; type: 'player' | 'team' }>;
}

// Catégories de bets pour tournois
export const TOURNOI_BET_CATEGORIES = [
  { value: 'COMPETITION_WINNER', label: '🏆 Vainqueur du tournoi', icon: '🏆' },
  { value: 'COMPETITION_TOP_SCORER', label: '⚽ Meilleur buteur', icon: '⚽' },
  { value: 'COMPETITION_TOP_ASSIST', label: '🎯 Meilleur passeur', icon: '🎯' },
];

// Mapping des catégories
export const BET_CATEGORY_LABELS: Record<string, string> = {
  'COMPETITION_WINNER': 'Vainqueur du tournoi',
  'COMPETITION_TOP_SCORER': 'Meilleur buteur',
  'COMPETITION_TOP_ASSIST': 'Meilleur passeur',
};

export const BET_CATEGORY_ICONS: Record<string, string> = {
  'COMPETITION_WINNER': '🏆',
  'COMPETITION_TOP_SCORER': '⚽',
  'COMPETITION_TOP_ASSIST': '🎯',
};

// Type pour les catégories valides
export type TournoiBetCategory = 'COMPETITION_WINNER' | 'COMPETITION_TOP_SCORER' | 'COMPETITION_TOP_ASSIST';