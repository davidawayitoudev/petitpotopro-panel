import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites } from "./useFavorites";

// Simulate real-time match events for demo purposes
export function useNotificationSimulator() {
  const { user } = useAuth();
  const { favorites } = useFavorites();

  useEffect(() => {
    if (!user || favorites.length === 0) return;

    // Simulate match events every 30 seconds for favorited matches
    const interval = setInterval(async () => {
      // Randomly pick a favorited match
      const randomMatchId = favorites[Math.floor(Math.random() * favorites.length)];
      
      // Generate random event types including wallet and bet notifications
      const events = [
        { type: 'goal', message: '⚽ But marqué!' },
        { type: 'card', message: '🟨 Carton jaune distribué' },
        { type: 'match_start', message: '🚨 Le match a commencé!' },
        { type: 'red_card', message: '🟥 Carton rouge!' },
        { type: 'wallet_topup', message: 'Vous avez rechargé 2 500 FCFA via Admin' },
        { type: 'wallet_withdraw', message: 'Retrait de 1 000 FCFA en cours – contactez l\'administrateur' },
        { type: 'bet_placed', message: 'Paris placé sur Etoile Filante - Gain potentiel: 3 750 FCFA' },
        { type: 'bet_won', message: 'Félicitations ! Votre pari a été gagné - +2 500 FCFA' },
        { type: 'bet_lost', message: 'Votre pari a été perdu' }
      ];

      const randomEvent = events[Math.floor(Math.random() * events.length)];

      try {
        await supabase.from('notifications').insert({
          user_id: user.id,
          match_id: randomMatchId,
          type: randomEvent.type,
          message: randomEvent.message,
          is_read: false
        });
      } catch (error) {
        console.error('Error creating notification:', error);
      }
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [user, favorites]);
}