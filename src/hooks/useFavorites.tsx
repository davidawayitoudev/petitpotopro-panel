import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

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

  const fetchFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('favorite_matches')
        .select('match_id')
        .eq('user_id', user.id);

      if (error) throw error;

      setFavorites((data || []).map(item => item.match_id));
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
    try {
      const { error } = await supabase
        .from('favorite_matches')
        .insert({
          user_id: user.id,
          match_id: matchId
        });

      if (error) throw error;

      setFavorites(prev => [...prev, matchId]);
      toast({
        title: "Ajouté aux favoris ✅",
        description: "Vous recevrez des notifications pour ce match"
      });
      return true;
    } catch (error: any) {
      console.error('Error adding to favorites:', error);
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
    try {
      const { error } = await supabase
        .from('favorite_matches')
        .delete()
        .eq('user_id', user.id)
        .eq('match_id', matchId);

      if (error) throw error;

      setFavorites(prev => prev.filter(id => id !== matchId));
      toast({
        title: "Retiré des favoris",
        description: "Vous ne recevrez plus de notifications pour ce match"
      });
      return true;
    } catch (error) {
      console.error('Error removing from favorites:', error);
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

  return {
    favorites,
    loading,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite
  };
}