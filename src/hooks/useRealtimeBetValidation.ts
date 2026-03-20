import { useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface BetValidationResult {
  comboBetId: string;
  result: 'won' | 'lost';
  payout?: number;
  userId: string;
}

export const useRealtimeBetValidation = (onBetsValidated?: (results: BetValidationResult[]) => void) => {
  const { toast } = useToast();
  const processingRef = useRef<Set<string>>(new Set());

  const manualValidateMatch = useCallback(async (matchId: string) => {
    if (processingRef.current.has(matchId)) return;
    processingRef.current.add(matchId);

    try {
      // Dans la nouvelle architecture API, la validation des paris est gérée côté serveur
      // ou via un endpoint spécifique. Ici nous simulons l'appel ou utilisons un endpoint si disponible.
      
      // Exemple: Appel à un endpoint de validation (à adapter selon votre API réelle)
      // await api.post(`/matchs/${matchId}/validate`);
      
      // Pour l'instant, on rafraîchit juste les données ou on notifie
      toast({
        title: "Validation",
        description: "La validation des paris doit être effectuée côté serveur ou via l'endpoint approprié.",
      });

    } catch (error) {
      console.error('Error validating match:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la validation",
        variant: "destructive"
      });
    } finally {
      processingRef.current.delete(matchId);
    }
  }, [toast]);

  return {
    manualValidateMatch,
    isProcessing: (matchId: string) => processingRef.current.has(matchId)
  };
};