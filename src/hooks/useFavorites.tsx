import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getSessionGeneration, isCurrentSession } from '@/session/session';

// Clé pour le stockage local
const FAVORITES_STORAGE_KEY = 'user_favorites';

interface FavoriteItem {
  user_id: string;
  match_id: string;
  added_at: string;
}

export function useFavorites() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchFavorites();
    } else {
      setFavorites([]);
    }
  }, [user]);

  // Fonction pour récupérer tous les favoris du localStorage
  const getAllFavorites = (): FavoriteItem[] => {
    try {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading favorites from localStorage:', error);
      return [];
    }
  };

  // Fonction pour sauvegarder les favoris dans le localStorage
  const saveAllFavorites = (favoritesList: FavoriteItem[]) => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoritesList));
    } catch (error) {
      console.error('Error saving favorites to localStorage:', error);
    }
  };

  const fetchFavorites = async () => {
    if (!user) return;

    try {
      const allFavorites = getAllFavorites();
      const userFavorites = allFavorites
        .filter(item => item.user_id === user.id)
        .map(item => item.match_id);
      setFavorites(userFavorites);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  const addToFavorites = async (matchId: string) => {
    if (!user) {
      toast({
        title: "Connexion requise",
        description: "Vous devez être connecté pour ajouter des favoris",
        variant: "destructive"
      });
      return false;
    }

    setLoading(true);
    const requestGeneration = getSessionGeneration();
    try {
      // Simuler un délai
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!isCurrentSession(requestGeneration)) return false;

      const allFavorites = getAllFavorites();
      
      // Vérifier si déjà dans les favoris
      const existing = allFavorites.find(
        item => item.user_id === user.id && item.match_id === matchId
      );
      
      if (existing) {
        toast({
          title: "Déjà dans les favoris",
          description: "Ce match est déjà dans vos favoris",
          variant: "default"
        });
        return false;
      }

      // Ajouter le nouveau favori
      const newFavorite: FavoriteItem = {
        user_id: user.id,
        match_id: matchId,
        added_at: new Date().toISOString()
      };

      const updatedFavorites = [...allFavorites, newFavorite];
      saveAllFavorites(updatedFavorites);

      // Mettre à jour l'état local
      setFavorites(prev => [...prev, matchId]);

      toast({
        title: "Ajouté aux favoris ✅",
        description: "Vous recevrez des notifications pour ce match"
      });

      return true;
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter aux favoris",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const removeFromFavorites = async (matchId: string) => {
    if (!user) return false;

    setLoading(true);
    const requestGeneration = getSessionGeneration();
    try {
      // Simuler un délai
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!isCurrentSession(requestGeneration)) return false;

      const allFavorites = getAllFavorites();
      
      // Filtrer pour supprimer le favori
      const updatedFavorites = allFavorites.filter(
        item => !(item.user_id === user.id && item.match_id === matchId)
      );

      saveAllFavorites(updatedFavorites);

      // Mettre à jour l'état local
      setFavorites(prev => prev.filter(id => id !== matchId));

      toast({
        title: "Retiré des favoris",
        description: "Vous ne recevrez plus de notifications pour ce match"
      });

      return true;
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de retirer des favoris",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (matchId: string) => {
    const isFavorite = favorites.includes(matchId);
    
    if (isFavorite) {
      return await removeFromFavorites(matchId);
    } else {
      return await addToFavorites(matchId);
    }
  };

  const isFavorite = (matchId: string) => favorites.includes(matchId);

  // Fonction pour récupérer tous les favoris d'un utilisateur (utile pour les notifications)
  const getUserFavorites = (userId: string): string[] => {
    const allFavorites = getAllFavorites();
    return allFavorites
      .filter(item => item.user_id === userId)
      .map(item => item.match_id);
  };

  // Fonction pour nettoyer les anciens favoris (optionnel)
  const cleanupOldFavorites = (daysOld: number = 30) => {
    try {
      const allFavorites = getAllFavorites();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const filtered = allFavorites.filter(item => {
        const addedDate = new Date(item.added_at);
        return addedDate > cutoffDate;
      });

      saveAllFavorites(filtered);
      
      // Mettre à jour l'état local si l'utilisateur est connecté
      if (user) {
        const userFiltered = filtered
          .filter(item => item.user_id === user.id)
          .map(item => item.match_id);
        setFavorites(userFiltered);
      }
    } catch (error) {
      console.error('Error cleaning up favorites:', error);
    }
  };

  return {
    favorites,
    loading,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    getUserFavorites, // Exporté pour utilisation dans d'autres composants
    cleanupOldFavorites // Optionnel
  };
}