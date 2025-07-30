// import React, { createContext, useContext, useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from './AuthContext';
// import { useWallet } from './WalletContext';
// import { useToast } from '@/hooks/use-toast';

// export interface ComboBetSelection {
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   prediction: '1' | 'X' | '2';
//   odds: number;
//   startTime: string;
// }

// interface ComboBetContextType {
//   selections: ComboBetSelection[];
//   addSelection: (selection: ComboBetSelection) => void;
//   removeSelection: (matchId: string) => void;
//   clearSelections: () => void;
//   isSelected: (matchId: string) => boolean;
//   getTotalOdds: () => number;
//   getPotentialWin: (amount: number) => number;
//   placeComboBet: (amount: number) => Promise<boolean>;
//   maxSelections: number;
// }

// const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

// const STORAGE_KEY = 'combo_bet_selections';

// export function ComboBetProvider({ children }: { children: React.ReactNode }) {
//   const [selections, setSelections] = useState<ComboBetSelection[]>([]);
//   const [maxSelections, setMaxSelections] = useState(0);
//   const { user } = useAuth();
//   const { refreshWallet } = useWallet();
//   const { toast } = useToast();

//   // Charger les sélections depuis localStorage
//   useEffect(() => {
//     const saved = localStorage.getItem(STORAGE_KEY);
//     if (saved) {
//       try {
//         setSelections(JSON.parse(saved));
//       } catch (error) {
//         console.error('Error loading combo bet selections:', error);
//       }
//     }
//   }, []);

//   // Sauvegarder les sélections dans localStorage
//   useEffect(() => {
//     localStorage.setItem(STORAGE_KEY, JSON.stringify(selections));
//   }, [selections]);

//   // Calculer le nombre maximum de sélections (nombre de matchs à venir)
//   useEffect(() => {
//     const fetchUpcomingMatchesCount = async () => {
//       const { data, error } = await supabase
//         .from('matches')
//         .select('id')
//         .eq('status', 'upcoming');
      
//       if (!error && data) {
//         setMaxSelections(data.length);
//       }
//     };

//     fetchUpcomingMatchesCount();
//   }, []);

//   const addSelection = (selection: ComboBetSelection) => {
//     if (selections.length >= maxSelections) {
//       toast({
//         title: "Limite atteinte",
//         description: `Vous ne pouvez sélectionner que ${maxSelections} matchs maximum`,
//         variant: "destructive",
//       });
//       return;
//     }

//     setSelections(prev => {
//       const existing = prev.find(s => s.matchId === selection.matchId);
//       if (existing) {
//         // Remplacer la sélection existante
//         return prev.map(s => s.matchId === selection.matchId ? selection : s);
//       }
//       return [...prev, selection];
//     });
//   };

//   const removeSelection = (matchId: string) => {
//     setSelections(prev => prev.filter(s => s.matchId !== matchId));
//   };

//   const clearSelections = () => {
//     setSelections([]);
//     localStorage.removeItem(STORAGE_KEY);
//   };

//   const isSelected = (matchId: string) => {
//     return selections.some(s => s.matchId === matchId);
//   };

//   const getTotalOdds = () => {
//     return selections.reduce((total, selection) => total * selection.odds, 1);
//   };

//   const getPotentialWin = (amount: number) => {
//     if (selections.length === 0) return 0;
//     return Math.round(amount * getTotalOdds());
//   };

//   const placeComboBet = async (amount: number): Promise<boolean> => {
//     if (!user) {
//       toast({
//         title: "Erreur",
//         description: "Vous devez être connecté pour parier",
//         variant: "destructive",
//       });
//       return false;
//     }

//     if (selections.length < 2) {
//       toast({
//         title: "Erreur",
//         description: "Vous devez sélectionner au moins 2 matchs pour un pari combiné",
//         variant: "destructive",
//       });
//       return false;
//     }

//     if (amount < 100 || amount > 50000) {
//       toast({
//         title: "Erreur",
//         description: "Le montant doit être entre 100 et 50 000 FCFA",
//         variant: "destructive",
//       });
//       return false;
//     }

//     try {
//       const selectionsData = selections.map(s => ({
//         matchId: s.matchId,
//         prediction: s.prediction,
//         odds: s.odds
//       }));

//       const { data, error } = await supabase.rpc('place_combo_bet', {
//         p_selections: selectionsData,
//         p_amount: amount
//       });

//       if (error) throw error;

//       if (data && typeof data === 'object' && 'error' in data) {
//         toast({
//           title: "Erreur",
//           description: data.error as string,
//           variant: "destructive",
//         });
//         return false;
//       }

//       if (data && typeof data === 'object' && 'potential_win' in data) {
//         toast({
//           title: "Pari combiné placé !",
//           description: `Gain potentiel : ${(data.potential_win as number).toLocaleString('fr-FR')} FCFA`,
//         });
//       }

//       clearSelections();
//       await refreshWallet();
//       return true;
//     } catch (error) {
//       console.error('Error placing combo bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Une erreur est survenue lors du placement du pari",
//         variant: "destructive",
//       });
//       return false;
//     }
//   };

//   return (
//     <ComboBetContext.Provider value={{
//       selections,
//       addSelection,
//       removeSelection,
//       clearSelections,
//       isSelected,
//       getTotalOdds,
//       getPotentialWin,
//       placeComboBet,
//       maxSelections
//     }}>
//       {children}
//     </ComboBetContext.Provider>
//   );
// }

// export function useComboBet() {
//   const context = useContext(ComboBetContext);
//   if (context === undefined) {
//     throw new Error('useComboBet must be used within a ComboBetProvider');
//   }
//   return context;
// }


// import React, { createContext, useContext, useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from './AuthContext';
// import { useWallet } from './WalletContext';
// import { useToast } from '@/hooks/use-toast';

// export interface ComboBetSelection {
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   prediction: '1' | 'X' | '2';
//   odds: number;
//   startTime: string;
// }

// interface ComboBetContextType {
//   selections: ComboBetSelection[];
//   addSelection: (selection: ComboBetSelection) => void;
//   removeSelection: (matchId: string) => void;
//   clearSelections: () => void;
//   isSelected: (matchId: string) => boolean;
//   getSelectedPrediction: (matchId: string) => '1' | 'X' | '2' | null;
//   getTotalOdds: () => number;
//   getPotentialWin: (amount: number) => number;
//   placeComboBet: (amount: number) => Promise<boolean>;
//   maxSelections: number;
// }

// const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

// const STORAGE_KEY = 'combo_bet_selections';

// export function ComboBetProvider({ children }: { children: React.ReactNode }) {
//   const [selections, setSelections] = useState<ComboBetSelection[]>([]);
//   const [maxSelections, setMaxSelections] = useState(0);
//   const { user } = useAuth();
//   const { refreshWallet } = useWallet();
//   const { toast } = useToast();

//   // Charger les sélections depuis localStorage
//   useEffect(() => {
//     const saved = localStorage.getItem(STORAGE_KEY);
//     if (saved) {
//       try {
//         setSelections(JSON.parse(saved));
//       } catch (error) {
//         console.error('Error loading combo bet selections:', error);
//       }
//     }
//   }, []);

//   // Sauvegarder les sélections dans localStorage
//   useEffect(() => {
//     localStorage.setItem(STORAGE_KEY, JSON.stringify(selections));
//   }, [selections]);

//   // Calculer le nombre maximum de sélections (nombre de matchs à venir)
//   useEffect(() => {
//     const fetchUpcomingMatchesCount = async () => {
//       const { data, error } = await supabase
//         .from('matches')
//         .select('id')
//         .eq('status', 'upcoming');
      
//       if (!error && data) {
//         setMaxSelections(data.length);
//       }
//     };

//     fetchUpcomingMatchesCount();
//   }, []);

//   const addSelection = (selection: ComboBetSelection) => {
//     // if (selections.length >= maxSelections) {
//     //   toast({
//     //     title: "Limite atteinte",
//     //     description: `Vous ne pouvez sélectionner que ${maxSelections} matchs maximum`,
//     //     variant: "destructive",
//     //   });
//     //   return;
//     // }

//     setSelections(prev => {
//       const existing = prev.find(s => s.matchId === selection.matchId);
//       if (existing) {
//         // Remplacer la sélection existante
//         return prev.map(s => s.matchId === selection.matchId ? selection : s);
//       }
//       return [...prev, selection];
//     });
//   };

//   const removeSelection = (matchId: string) => {
//     setSelections(prev => prev.filter(s => s.matchId !== matchId));
//   };

//   const clearSelections = () => {
//     setSelections([]);
//     localStorage.removeItem(STORAGE_KEY);
//   };

//   const isSelected = (matchId: string) => {
//     return selections.some(s => s.matchId === matchId);
//   };

//   const getSelectedPrediction = (matchId: string): '1' | 'X' | '2' | null => {
//     const selection = selections.find(s => s.matchId === matchId);
//     return selection ? selection.prediction : null;
//   };

//   const getTotalOdds = () => {
//     return selections.reduce((total, selection) => total * selection.odds, 1);
//   };

//   const getPotentialWin = (amount: number) => {
//     if (selections.length === 0) return 0;
//     return Math.round(amount * getTotalOdds());
//   };

//   const placeComboBet = async (amount: number): Promise<boolean> => {
//     if (!user) {
//       toast({
//         title: "Erreur",
//         description: "Vous devez être connecté pour parier",
//         variant: "destructive",
//       });
//       return false;
//     }

//     if (selections.length < 2) {
//       toast({
//         title: "Erreur",
//         description: "Vous devez sélectionner au moins 2 matchs pour un pari combiné",
//         variant: "destructive",
//       });
//       return false;
//     }

//     if (amount < 100 || amount > 50000) {
//       toast({
//         title: "Erreur",
//         description: "Le montant doit être entre 100 et 50 000 FCFA",
//         variant: "destructive",
//       });
//       return false;
//     }

//     try {
//       const selectionsData = selections.map(s => ({
//         matchId: s.matchId,
//         prediction: s.prediction,
//         odds: s.odds
//       }));

//       const { data, error } = await supabase.rpc('place_combo_bet', {
//         p_selections: selectionsData,
//         p_amount: amount
//       });

//       if (error) throw error;

//       if (data && typeof data === 'object' && 'error' in data) {
//         toast({
//           title: "Erreur",
//           description: data.error as string,
//           variant: "destructive",
//         });
//         return false;
//       }

//       if (data && typeof data === 'object' && 'potential_win' in data) {
//         toast({
//           title: "Pari combiné placé !",
//           description: `Gain potentiel : ${(data.potential_win as number).toLocaleString('fr-FR')} FCFA`,
//         });
//       }

//       clearSelections();
//       await refreshWallet();
//       return true;
//     } catch (error) {
//       console.error('Error placing combo bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Une erreur est survenue lors du placement du pari",
//         variant: "destructive",
//       });
//       return false;
//     }
//   };

//   return (
//     <ComboBetContext.Provider value={{
//       selections,
//       addSelection,
//       removeSelection,
//       clearSelections,
//       isSelected,
//       getSelectedPrediction,
//       getTotalOdds,
//       getPotentialWin,
//       placeComboBet,
//       maxSelections
//     }}>
//       {children}
//     </ComboBetContext.Provider>
//   );
// }

// export function useComboBet() {
//   const context = useContext(ComboBetContext);
//   if (context === undefined) {
//     throw new Error('useComboBet must be used within a ComboBetProvider');
//   }
//   return context;
// }

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useWallet } from './WalletContext';
import { useToast } from '@/hooks/use-toast';

export interface ComboBetSelection {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  prediction: '1' | 'X' | '2';
  odds: number;
  startTime: string;
}

interface ComboBetContextType {
  selections: ComboBetSelection[];
  addSelection: (selection: ComboBetSelection) => void;
  removeSelection: (matchId: string) => void;
  clearSelections: () => void;
  isSelected: (matchId: string) => boolean;
  getSelectedPrediction: (matchId: string) => '1' | 'X' | '2' | null;
  getTotalOdds: () => number;
  getPotentialWin: (amount: number) => number;
  placeComboBet: (amount: number) => Promise<boolean>;
  maxSelections: number;
}

const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

const STORAGE_KEY = 'combo_bet_selections';

export function ComboBetProvider({ children }: { children: React.ReactNode }) {
  const [selections, setSelections] = useState<ComboBetSelection[]>([]);
  const [maxSelections, setMaxSelections] = useState(0);
  const { user } = useAuth();
  const { refreshWallet } = useWallet();
  const { toast } = useToast();

  // Charger les sélections depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSelections(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading combo bet selections:', error);
      }
    }
  }, []);

  // Sauvegarder les sélections dans localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selections));
  }, [selections]);

  // Calculer le nombre maximum de sélections (nombre de matchs à venir)
  useEffect(() => {
    const fetchUpcomingMatchesCount = async () => {
      const { data, error } = await supabase
        .from('matches')
        .select('id')
        .eq('status', 'upcoming');
      
      if (!error && data) {
        setMaxSelections(data.length);
      }
    };

    fetchUpcomingMatchesCount();
  }, []);

  const addSelection = (selection: ComboBetSelection) => {
    setSelections(prev => {
      const existing = prev.find(s => s.matchId === selection.matchId);
      if (existing) {
        // Remplacer la sélection existante
        return prev.map(s => s.matchId === selection.matchId ? selection : s);
      }
      return [...prev, selection];
    });
  };

  const removeSelection = (matchId: string) => {
    setSelections(prev => prev.filter(s => s.matchId !== matchId));
  };

  const clearSelections = () => {
    setSelections([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const isSelected = (matchId: string) => {
    return selections.some(s => s.matchId === matchId);
  };

  const getSelectedPrediction = (matchId: string): '1' | 'X' | '2' | null => {
    const selection = selections.find(s => s.matchId === matchId);
    return selection ? selection.prediction : null;
  };

  const getTotalOdds = () => {
    return selections.reduce((total, selection) => total * selection.odds, 1);
  };

  const getPotentialWin = (amount: number) => {
    if (selections.length === 0) return 0;
    return Math.round(amount * getTotalOdds());
  };

  const placeComboBet = async (amount: number): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour parier",
        variant: "destructive",
      });
      return false;
    }

    if (selections.length < 2) {
      toast({
        title: "Erreur",
        description: "Vous devez sélectionner au moins 2 matchs pour un pari combiné",
        variant: "destructive",
      });
      return false;
    }

    if (amount < 100 || amount > 50000) {
      toast({
        title: "Erreur",
        description: "Le montant doit être entre 100 et 50 000 FCFA",
        variant: "destructive",
      });
      return false;
    }

    try {
      // Vérifier que tous les matchs existent et sont disponibles pour les paris
      const matchIds = selections.map(s => s.matchId);
      console.log('Match IDs to check:', matchIds);

      const { data: matchesCheck, error: matchesError } = await supabase
        .from('matches')
        .select('id, status')
        .in('id', matchIds);

      if (matchesError) {
        console.error('Error checking matches:', matchesError);
        throw new Error('Erreur lors de la vérification des matchs');
      }

      console.log('Matches found:', matchesCheck);

      // Vérifier que tous les matchs sont disponibles
      const unavailableMatches = matchesCheck?.filter(match => match.status !== 'upcoming') || [];
      if (unavailableMatches.length > 0) {
        toast({
          title: "Erreur",
          description: "Certains matchs ne sont plus disponibles pour les paris",
          variant: "destructive",
        });
        return false;
      }

      if (matchesCheck?.length !== selections.length) {
        toast({
          title: "Erreur",
          description: "Certains matchs sélectionnés n'existent plus",
          variant: "destructive",
        });
        return false;
      }

      // Préparer les données de sélection avec validation et conversion UUID si nécessaire
      const selectionsData = selections.map(s => {
        // Vérifier que le matchId n'est pas null/undefined
        if (!s.matchId) {
          throw new Error(`Match ID manquant pour ${s.homeTeam} vs ${s.awayTeam}`);
        }

        // Essayer différents formats selon ce que la fonction RPC attend
        return {
          matchId: s.matchId,           // Format original
          match_id: s.matchId,          // Format snake_case
          prediction: s.prediction,
          odds: parseFloat(s.odds.toString()) // S'assurer que odds est un nombre
        };
      });

      console.log('Sending combo bet data:', {
        p_selections: selectionsData,
        p_amount: amount,
        user_id: user.id,
        selections_count: selectionsData.length
      });

      // Appeler la fonction RPC
      const { data, error } = await supabase.rpc('place_combo_bet', {
        p_selections: selectionsData,
        p_amount: amount
      });

      console.log('RPC Response:', { data, error });

      if (error) {
        console.error('RPC Error:', error);
        // Afficher l'erreur spécifique de la base de données
        toast({
          title: "Erreur de base de données",
          description: error.message || "Erreur lors du placement du pari",
          variant: "destructive",
        });
        return false;
      }

      // Vérifier le format de la réponse
      if (data && typeof data === 'object') {
        if ('error' in data && data.error) {
          toast({
            title: "Erreur",
            description: data.error as string,
            variant: "destructive",
          });
          return false;
        }

        if ('potential_win' in data) {
          toast({
            title: "Pari combiné placé !",
            description: `Gain potentiel : ${(data.potential_win as number).toLocaleString('fr-FR')} FCFA`,
          });
          clearSelections();
          await refreshWallet();
          return true;
        }
      }

      // Si la réponse est simplement true ou un autre format
      if (data === true || data === 'success') {
        toast({
          title: "Pari combiné placé !",
          description: `Votre pari combiné de ${amount.toLocaleString('fr-FR')} FCFA a été placé avec succès`,
        });
        clearSelections();
        await refreshWallet();
        return true;
      }

      // Format de réponse inattendu
      console.warn('Unexpected response format:', data);
      toast({
        title: "Succès",
        description: "Votre pari combiné a été placé avec succès",
      });
      clearSelections();
      await refreshWallet();
      return true;

    } catch (error: any) {
      console.error('Error placing combo bet:', error);
      
      // Afficher des messages d'erreur plus spécifiques
      let errorMessage = "Une erreur est survenue lors du placement du pari";
      
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.error_description) {
        errorMessage = error.error_description;
      } else if (error?.details) {
        errorMessage = error.details;
      }

      toast({
        title: "Erreur",
        description: errorMessage,
        variant: "destructive",
      });
      return false;
    }
  };

  return (
    <ComboBetContext.Provider value={{
      selections,
      addSelection,
      removeSelection,
      clearSelections,
      isSelected,
      getSelectedPrediction,
      getTotalOdds,
      getPotentialWin,
      placeComboBet,
      maxSelections
    }}>
      {children}
    </ComboBetContext.Provider>
  );
}

export function useComboBet() {
  const context = useContext(ComboBetContext);
  if (context === undefined) {
    throw new Error('useComboBet must be used within a ComboBetProvider');
  }
  return context;
}