// api/services/mvpService.ts
import { MVP, MVPDisplay, MVPStats } from '@/data/models/MVP';
import { mvpEndpoints } from '../endpoints/mvps';

class MVPService {
  // Récupérer tous les votes MVP
  async getAllMVPs(): Promise<MVP[]> {
    try {
      const response = await mvpEndpoints.getAll();
      return response.data;
    } catch (error) {
      console.error('Erreur lors du chargement des votes MVP:', error);
      throw error;
    }
  }

  // Récupérer un vote par ID
  async getMVPById(id: string): Promise<MVP> {
    try {
      const response = await mvpEndpoints.getById(id);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors du chargement du vote ${id}:`, error);
      throw error;
    }
  }

  // Créer un vote
  async createMVP(data: { userId: string; playerId: string; amount: number }): Promise<MVP> {
    try {
      const response = await mvpEndpoints.create(data);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la création du vote:', error);
      throw error;
    }
  }

  // Supprimer un vote
  async deleteMVP(id: string): Promise<boolean> {
    try {
      const response = await mvpEndpoints.delete(id);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la suppression du vote ${id}:`, error);
      throw error;
    }
  }

  // Formater un vote pour l'affichage
  formatForDisplay(mvp: MVP): MVPDisplay {
    return {
      ...mvp,
      voterName: mvp.user.lastname 
        ? `${mvp.user.firstname || ''} ${mvp.user.lastname}`.trim() 
        : mvp.user.phone || 'Utilisateur inconnu',
      playerName: `${mvp.player.lastname} ${mvp.player.firstname}`,
      formattedDate: new Date(mvp.createdAt).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
  }

  // Formater plusieurs votes
  formatManyForDisplay(mvps: MVP[]): MVPDisplay[] {
    return mvps.map(mvp => this.formatForDisplay(mvp));
  }

  // Calculer les statistiques MVP (classement)
  calculateMVPStats(mvps: MVP[]): MVPStats {
    // Grouper par joueur
    const playerVotes = new Map<string, { 
      player: MVP['player']; 
      votes: number; 
      voters: Set<string>;
      playerId: string;
    }>();
    
    mvps.forEach(mvp => {
      const playerId = mvp.player.id;
      if (!playerVotes.has(playerId)) {
        playerVotes.set(playerId, {
          player: mvp.player,
          playerId: playerId,
          votes: 0,
          voters: new Set()
        });
      }
      const data = playerVotes.get(playerId)!;
      data.votes += mvp.amount;
      data.voters.add(mvp.user.id);
    });

    // Convertir en tableau et trier par votes
    const playersArray = Array.from(playerVotes.values()).map((data) => ({
      id: data.playerId,
      playerId: data.playerId,
      playerName: `${data.player.lastname} ${data.player.firstname}`,
      playerPhoto: data.player.photo,
      playerClub: data.player.club,
      playerStats: {
        buts: data.player.buts || 0,
        passes: data.player.passes || 0
      },
      votes: data.votes,
      voters: Array.from(data.voters).map(voterId => ({
        id: voterId,
        name: 'Utilisateur' // Idéalement, récupérer le nom depuis l'API user
      }))
    }));

    // Trier par votes décroissant
    playersArray.sort((a, b) => b.votes - a.votes);

    // Ajouter le rang et le pourcentage
    const totalVotes = playersArray.reduce((sum, p) => sum + p.votes, 0);
    
    const playersWithMetadata = playersArray.map((player, index) => ({
      ...player,
      rank: index + 1,
      percentage: totalVotes > 0 ? Math.round((player.votes / totalVotes) * 100) : 0
    }));

    // Ne garder que les 10 premiers
    const top10 = playersWithMetadata.slice(0, 10);

    return {
      totalVotes,
      totalVoters: playerVotes.size,
      topPlayers: top10,
      averageVotesPerPlayer: playerVotes.size > 0 ? Math.round(totalVotes / playerVotes.size) : 0,
      lastUpdated: new Date().toISOString()
    };
  }
}

export default new MVPService();