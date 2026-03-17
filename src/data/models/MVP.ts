// data/models/MVP.ts
export interface MVP {
  id: string;
  user: {
    id: string;
    firstname?: string;
    lastname?: string;
    phone?: string;
  };
  player: {
    id: string;
    firstname: string;
    lastname: string;
    photo?: string;
    club?: string;
    buts?: number;
    passes?: number;
  };
  amount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MVPDisplay extends MVP {
  voterName: string;
  playerName: string;
  formattedDate: string;
}

export interface MVPStats {
  totalVotes: number;
  totalVoters: number;
  topPlayers: {
    id: string;
    playerId: string;
    playerName: string;
    playerPhoto?: string;
    playerClub?: string;
    playerStats: {
      buts: number;
      passes: number;
    };
    votes: number;
    voters: {
      id: string;
      name: string;
    }[];
    rank?: number;
    percentage?: number;
  }[];
  averageVotesPerPlayer: number;
  lastUpdated: string;
}