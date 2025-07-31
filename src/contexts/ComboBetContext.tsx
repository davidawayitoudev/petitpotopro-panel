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
//       // Vérifier que tous les matchs existent et sont disponibles pour les paris
//       const matchIds = selections.map(s => s.matchId);
//       console.log('Match IDs to check:', matchIds);

//       const { data: matchesCheck, error: matchesError } = await supabase
//         .from('matches')
//         .select('id, status')
//         .in('id', matchIds);

//       if (matchesError) {
//         console.error('Error checking matches:', matchesError);
//         throw new Error('Erreur lors de la vérification des matchs');
//       }

//       console.log('Matches found:', matchesCheck);

//       // Vérifier que tous les matchs sont disponibles
//       const unavailableMatches = matchesCheck?.filter(match => match.status !== 'upcoming') || [];
//       if (unavailableMatches.length > 0) {
//         toast({
//           title: "Erreur",
//           description: "Certains matchs ne sont plus disponibles pour les paris",
//           variant: "destructive",
//         });
//         return false;
//       }

//       if (matchesCheck?.length !== selections.length) {
//         toast({
//           title: "Erreur",
//           description: "Certains matchs sélectionnés n'existent plus",
//           variant: "destructive",
//         });
//         return false;
//       }

//       // Préparer les données de sélection avec validation et conversion UUID si nécessaire
//       const selectionsData = selections.map(s => {
//         // Vérifier que le matchId n'est pas null/undefined
//         if (!s.matchId) {
//           throw new Error(`Match ID manquant pour ${s.homeTeam} vs ${s.awayTeam}`);
//         }

//         // Essayer différents formats selon ce que la fonction RPC attend
//         return {
//           matchId: s.matchId,           // Format original
//           match_id: s.matchId,          // Format snake_case
//           prediction: s.prediction,
//           odds: parseFloat(s.odds.toString()) // S'assurer que odds est un nombre
//         };
//       });

//       console.log('Sending combo bet data:', {
//         p_selections: selectionsData,
//         p_amount: amount,
//         user_id: user.id,
//         selections_count: selectionsData.length
//       });

//       // Appeler la fonction RPC
//       const { data, error } = await supabase.rpc('place_combo_bet', {
//         p_selections: selectionsData,
//         p_amount: amount
//       });

//       console.log('RPC Response:', { data, error });

//       if (error) {
//         console.error('RPC Error:', error);
//         // Afficher l'erreur spécifique de la base de données
//         toast({
//           title: "Erreur de base de données",
//           description: error.message || "Erreur lors du placement du pari",
//           variant: "destructive",
//         });
//         return false;
//       }

//       // Vérifier le format de la réponse
//       if (data && typeof data === 'object') {
//         if ('error' in data && data.error) {
//           toast({
//             title: "Erreur",
//             description: data.error as string,
//             variant: "destructive",
//           });
//           return false;
//         }

//         if ('potential_win' in data) {
//           toast({
//             title: "Pari combiné placé !",
//             description: `Gain potentiel : ${(data.potential_win as number).toLocaleString('fr-FR')} FCFA`,
//           });
//           clearSelections();
//           await refreshWallet();
//           return true;
//         }
//       }

//       // Si la réponse est simplement true ou un autre format
//       if (data === true || data === 'success') {
//         toast({
//           title: "Pari combiné placé !",
//           description: `Votre pari combiné de ${amount.toLocaleString('fr-FR')} FCFA a été placé avec succès`,
//         });
//         clearSelections();
//         await refreshWallet();
//         return true;
//       }

//       // Format de réponse inattendu
//       console.warn('Unexpected response format:', data);
//       toast({
//         title: "Succès",
//         description: "Votre pari combiné a été placé avec succès",
//       });
//       clearSelections();
//       await refreshWallet();
//       return true;

//     } catch (error: any) {
//       console.error('Error placing combo bet:', error);
      
//       // Afficher des messages d'erreur plus spécifiques
//       let errorMessage = "Une erreur est survenue lors du placement du pari";
      
//       if (error?.message) {
//         errorMessage = error.message;
//       } else if (error?.error_description) {
//         errorMessage = error.error_description;
//       } else if (error?.details) {
//         errorMessage = error.details;
//       }

//       toast({
//         title: "Erreur",
//         description: errorMessage,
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

        // S'assurer que le matchId est bien formaté (au cas où c'est un UUID)
        const matchId = s.matchId.toString().trim();
        
        // Retourner seulement les champs nécessaires dans le bon format
        return {
          match_id: matchId,
          prediction: s.prediction,
          odds: parseFloat(s.odds.toString())
        };
      });

      console.log('Sending combo bet data:', {
        p_selections: JSON.stringify(selectionsData), // Convertir en JSON string
        p_amount: amount,
        user_id: user.id,
        selections_count: selectionsData.length
      });

      console.log('Sending combo bet data:', {
        p_selections: JSON.stringify(selectionsData), // Convertir en JSON string
        p_amount: amount,
        user_id: user.id,
        selections_count: selectionsData.length,
        raw_selections: selectionsData // Pour voir les données brutes aussi
      });

      // Essayer plusieurs formats pour voir lequel fonctionne
      let rpcResult;
      
      // Format 1: JSON string (le plus courant)
      console.log('Trying format 1: JSON string');
      rpcResult = await supabase.rpc('place_combo_bet', {
        p_selections: JSON.stringify(selectionsData),
        p_amount: amount
      });

      // Si le premier format échoue, essayer le format array direct
      if (rpcResult.error && rpcResult.error.message.includes('match_id')) {
        console.log('Trying format 2: Direct array');
        rpcResult = await supabase.rpc('place_combo_bet', {
          p_selections: selectionsData,
          p_amount: amount
        });
      }

      // Si ça échoue encore, essayer avec des noms de champs différents
      if (rpcResult.error && rpcResult.error.message.includes('match_id')) {
        console.log('Trying format 3: Different field names');
        const altSelectionsData = selections.map(s => ({
          matchId: s.matchId, // Camel case
          prediction: s.prediction,
          odds: parseFloat(s.odds.toString())
        }));
        
        rpcResult = await supabase.rpc('place_combo_bet', {
          p_selections: JSON.stringify(altSelectionsData),
          p_amount: amount
        });
      }

      const { data, error } = rpcResult;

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


// import React, { createContext, useContext, useState, ReactNode } from 'react';
// import { useToast } from '@/hooks/use-toast';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from '@/contexts/AuthContext';

// export interface ComboSelection {
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   prediction: '1' | 'X' | '2';
//   odds: number;
//   startTime: string;
// }

// interface ComboBetContextType {
//   selections: ComboSelection[];
//   addSelection: (selection: ComboSelection) => void;
//   removeSelection: (matchId: string) => void;
//   clearSelections: () => void;
//   isSelected: (matchId: string) => boolean;
//   getSelectedPrediction: (matchId: string) => '1' | 'X' | '2' | null;
//   totalOdds: number;
//   placeComboBet: (amount: number) => Promise<boolean>;
//   isPlacing: boolean;
// }

// const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

// export const useComboBet = () => {
//   const context = useContext(ComboBetContext);
//   if (context === undefined) {
//     throw new Error('useComboBet must be used within a ComboBetProvider');
//   }
//   return context;
// };

// interface ComboBetProviderProps {
//   children: ReactNode;
// }

// export const ComboBetProvider: React.FC<ComboBetProviderProps> = ({ children }) => {
//   const [selections, setSelections] = useState<ComboSelection[]>([]);
//   const [isPlacing, setIsPlacing] = useState(false);
//   const { toast } = useToast();
//   const { user } = useAuth();

//   const addSelection = (selection: ComboSelection) => {
//     setSelections(prev => {
//       // Remplacer si le match existe déjà, sinon ajouter
//       const existingIndex = prev.findIndex(s => s.matchId === selection.matchId);
//       if (existingIndex >= 0) {
//         const newSelections = [...prev];
//         newSelections[existingIndex] = selection;
//         return newSelections;
//       }
//       return [...prev, selection];
//     });
//   };

//   const removeSelection = (matchId: string) => {
//     setSelections(prev => prev.filter(s => s.matchId !== matchId));
//   };

//   const clearSelections = () => {
//     setSelections([]);
//   };

//   const isSelected = (matchId: string) => {
//     return selections.some(s => s.matchId === matchId);
//   };

//   const getSelectedPrediction = (matchId: string): '1' | 'X' | '2' | null => {
//     const selection = selections.find(s => s.matchId === matchId);
//     return selection ? selection.prediction : null;
//   };

//   const totalOdds = selections.reduce((total, selection) => total * selection.odds, 1);

//   const getPredictionText = (prediction: '1' | 'X' | '2') => {
//     switch (prediction) {
//       case '1': return 'home';
//       case 'X': return 'draw';
//       case '2': return 'away';
//       default: return prediction;
//     }
//   };

//   const placeComboBet = async (amount: number): Promise<boolean> => {
//     if (!user || selections.length < 2) {
//       toast({
//         title: "Erreur",
//         description: "Il faut au moins 2 sélections pour un pari combiné",
//         variant: "destructive"
//       });
//       return false;
//     }

//     setIsPlacing(true);
//     try {
//       // Vérifier le solde du portefeuille
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', user.id)
//         .single();

//       if (walletError) throw walletError;

//       if (wallet.balance < amount) {
//         toast({
//           title: "Solde insuffisant",
//           description: "Votre solde est insuffisant pour placer ce pari combiné",
//           variant: "destructive"
//         });
//         return false;
//       }

//       // Débiter le portefeuille
//       const { error: debitError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance - amount })
//         .eq('id', user.id);

//       if (debitError) throw debitError;

//       // Créer le coupon combiné
//       const { data: coupon, error: couponError } = await supabase
//         .from('coupon')
//         .insert([{
//           user_id: user.id,
//           type: 'combined',
//           amount: amount,
//           total_odds: totalOdds,
//           status: 'pending'
//         }])
//         .select()
//         .single();

//       if (couponError) throw couponError;

//       // Créer toutes les sélections
//       const selectionsData = selections.map(selection => ({
//         coupon_id: coupon.id,
//         match_id: selection.matchId,
//         prediction: getPredictionText(selection.prediction),
//         odds: selection.odds,
//         status: 'pending'
//       }));

//       const { error: selectionsError } = await supabase
//         .from('bet_selections')
//         .insert(selectionsData);

//       if (selectionsError) throw selectionsError;

//       // Enregistrer la transaction
//       const matchesDescription = selections.map(s => `${s.homeTeam} vs ${s.awayTeam}`).join(', ');
//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([{
//           user_id: user.id,
//           amount: -amount,
//           type: 'bet_place',
//           description: `Pari combiné (${selections.length} sélections) - ${matchesDescription}`
//         }]);

//       if (transactionError) throw transactionError;

//       toast({
//         title: "Pari combiné placé!",
//         description: `Votre pari combiné de ${amount} FCFA avec ${selections.length} sélections a été enregistré`,
//       });

//       clearSelections();
//       return true;
//     } catch (error) {
//       console.error('Error placing combo bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de placer le pari combiné. Veuillez réessayer.",
//         variant: "destructive"
//       });
//       return false;
//     } finally {
//       setIsPlacing(false);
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
//       totalOdds,
//       placeComboBet,
//       isPlacing
//     }}>
//       {children}
//     </ComboBetContext.Provider>
//   );
// };