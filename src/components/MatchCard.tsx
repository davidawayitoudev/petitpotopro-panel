// import { Clock, Trophy, TrendingUp, Star, Check } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { BettingModal } from "@/components/BettingModal";
// import { useState } from "react";
// import { useAuth } from "@/contexts/AuthContext";
// import { useNavigate } from "react-router-dom";
// import { useFavorites } from "@/hooks/useFavorites";
// import { formatTogoDate } from "@/lib/dateUtils";
// import { useComboBet } from "@/contexts/ComboBetContext";
// import { useLongPress } from "@/hooks/useLongPress";

// interface MatchCardProps {
//   homeTeam: string;
//   awayTeam: string;
//   homeTeamLogo?: string;
//   awayTeamLogo?: string;
//   homeScore?: number;
//   awayScore?: number;
//   status: "upcoming" | "live" | "finished";
//   startTime: string;
//   odds?: {
//     home: number;
//     draw: number;
//     away: number;
//   };
//   minute?: number;
//   leagueName: string;
//   venue?: string;
//   matchId: string;
//   originalStartTime?: string; // Add this to access the original date
// }

// const MatchCard = ({
//   homeTeam,
//   awayTeam,
//   homeTeamLogo,
//   awayTeamLogo,
//   homeScore,
//   awayScore,
//   status,
//   startTime,
//   odds,
//   minute,
//   leagueName,
//   venue,
//   matchId,
//   originalStartTime
// }: MatchCardProps) => {
//   const [bettingModal, setBettingModal] = useState<{
//     isOpen: boolean;
//     betType: '1' | 'X' | '2';
//   }>({ isOpen: false, betType: '1' });
//   const { user } = useAuth();
//   const navigate = useNavigate();
//   const { isFavorite, toggleFavorite, loading } = useFavorites();
//   const { addSelection, isSelected, removeSelection } = useComboBet();

//   const handleBetClick = (betType: '1' | 'X' | '2') => {
//     if (!user) {
//       navigate('/auth');
//       return;
//     }
//     setBettingModal({ isOpen: true, betType });
//   };

//   const createLongPressHandler = (prediction: '1' | 'X' | '2', oddsValue: number) => {
//     return useLongPress({
//       onLongPress: () => handleComboSelection(prediction, oddsValue),
//       onClick: () => handleBetClick(prediction),
//       delay: 500
//     });
//   };

//   const homeLongPress = createLongPressHandler('1', odds?.home || 1);
//   const drawLongPress = createLongPressHandler('X', odds?.draw || 1);
//   const awayLongPress = createLongPressHandler('2', odds?.away || 1);

//   const closeBettingModal = () => {
//     setBettingModal({ isOpen: false, betType: '1' });
//   };

//   const handleComboSelection = (prediction: '1' | 'X' | '2', odds: number) => {
//     if (!user) {
//       navigate('/auth');
//       return;
//     }

//     if (isSelected(matchId)) {
//       removeSelection(matchId);
//     } else {
//       addSelection({
//         matchId,
//         homeTeam,
//         awayTeam,
//         prediction,
//         odds,
//         startTime: originalStartTime || startTime
//       });
//     }
//   };
//   const getStatusBadge = () => {
//     switch (status) {
//       case "live":
//         return (
//           <Badge className="bg-warning text-warning-foreground animate-pulse-glow">
//             <div className="w-2 h-2 bg-warning-foreground rounded-full mr-1"></div>
//             LIVE {minute}'
//           </Badge>
//         );
//       case "finished":
//         // For finished matches, try to use originalStartTime for proper formatting
//         // If not available, fall back to the already formatted startTime
//         let displayDate = startTime; // fallback to already formatted string
        
//         if (originalStartTime) {
//           try {
//             displayDate = formatTogoDate(originalStartTime, 'dd/MM/yyyy');
//           } catch (error) {
//             console.warn('Error formatting finished match date:', error);
//             displayDate = startTime; // fallback to the pre-formatted string
//           }
//         }
        
//         return (
//           <Badge variant="secondary" className="bg-muted">
//             <Trophy className="w-3 h-3 mr-1" />
//             {displayDate}
//           </Badge>
//         );
//       default:
//         return (
//           <Badge variant="outline" className="border-primary text-primary">
//             <Clock className="w-3 h-3 mr-1" />
//             {startTime}
//           </Badge>
//         );
//     }
//   };

//   const canBet = status === "upcoming";

//   return (
//     <Card className="shadow-card hover:shadow-card-hover transition-all duration-300 animate-slide-up">
//       <CardContent className="p-4">
//         {/* League and Status */}
//         <div className="flex items-center justify-between mb-3">
//           <div className="flex items-center gap-2">
//             <span className="text-xs text-muted-foreground font-medium">Terrain du Lycée Solidarité</span>
//             {status === "upcoming" && user && (
//               <Button
//                 variant="ghost"
//                 size="sm"
//                 className={`h-6 px-2 text-xs ${
//                   isFavorite(matchId) 
//                     ? 'text-yellow-600 hover:text-yellow-700' 
//                     : 'text-muted-foreground hover:text-foreground'
//                 }`}
//                 onClick={() => toggleFavorite(matchId)}
//                 disabled={loading}
//               >
//                 <Star className={`h-3 w-3 mr-1 ${isFavorite(matchId) ? 'fill-current' : ''}`} />
//                 {isFavorite(matchId) ? 'Favori' : 'Favoris'}
//               </Button>
//             )}
//           </div>
//           {getStatusBadge()}
//         </div>

//         {/* Teams and Score */}
//         <div className="space-y-3">
//           {/* Home Team */}
//           <div className="flex items-center justify-between">
//             <div className="flex items-center gap-3">
//               {homeTeamLogo ? (
//                 <img 
//                   src={homeTeamLogo} 
//                   alt={`${homeTeam} logo`}
//                   className="w-8 h-8 rounded-full object-cover border border-border"
//                   onError={(e) => {
//                     // Fallback to initials if image fails to load
//                     const target = e.target as HTMLImageElement;
//                     target.style.display = 'none';
//                     const fallback = target.nextElementSibling as HTMLElement;
//                     if (fallback) fallback.style.display = 'flex';
//                   }}
//                 />
//               ) : null}
//               <div 
//                 className={`w-8 h-8 bg-gradient-to-br from-primary to-primary-hover rounded-full flex items-center justify-center ${homeTeamLogo ? 'hidden' : ''}`}
//               >
//                 <span className="text-xs font-bold text-primary-foreground">
//                   {homeTeam.substring(0, 2).toUpperCase()}
//                 </span>
//               </div>
//               <span className="font-semibold text-sm">{homeTeam}</span>
//             </div>
//             {status !== "upcoming" && (
//               <span className="text-2xl font-bold text-primary">
//                 {homeScore ?? 0}
//               </span>
//             )}
//           </div>

//           {/* Away Team */}
//           <div className="flex items-center justify-between">
//             <div className="flex items-center gap-3">
//               {awayTeamLogo ? (
//                 <img 
//                   src={awayTeamLogo} 
//                   alt={`${awayTeam} logo`}
//                   className="w-8 h-8 rounded-full object-cover border border-border"
//                   onError={(e) => {
//                     // Fallback to initials if image fails to load
//                     const target = e.target as HTMLImageElement;
//                     target.style.display = 'none';
//                     const fallback = target.nextElementSibling as HTMLElement;
//                     if (fallback) fallback.style.display = 'flex';
//                   }}
//                 />
//               ) : null}
//               <div 
//                 className={`w-8 h-8 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center ${awayTeamLogo ? 'hidden' : ''}`}
//               >
//                 <span className="text-xs font-bold text-secondary-foreground">
//                   {awayTeam.substring(0, 2).toUpperCase()}
//                 </span>
//               </div>
//               <span className="font-semibold text-sm">{awayTeam}</span>
//             </div>
//             {status !== "upcoming" && (
//               <span className="text-2xl font-bold text-primary">
//                 {awayScore ?? 0}
//               </span>
//             )}
//           </div>
//         </div>

//         {/* Betting Section */}
//         {canBet && odds && (
//           <div className="mt-4 pt-4 border-t border-border">
//             <div className="flex items-center justify-between mb-2">
//               <div className="flex items-center gap-1">
//                 <TrendingUp className="w-3 h-3 text-muted-foreground" />
//                 <span className="text-xs text-muted-foreground">Cotes</span>
//               </div>
//               {user && (
//                 <span className="text-xs text-muted-foreground">Clic = Pari simple • Appui long = Combiné</span>
//               )}
//             </div>
//             <div className="grid grid-cols-3 gap-2">
//               {/* Home Team Odds (1) */}
//               <div>
//                 <Button 
//                   size="sm" 
//                   variant={isSelected(matchId) ? "default" : "outline"}
//                   className={`text-xs font-semibold w-full transition-all duration-200 ${
//                     isSelected(matchId) 
//                       ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                       : 'hover:bg-primary hover:text-primary-foreground'
//                   } ${
//                     homeLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                   }`}
//                   {...homeLongPress}
//                 >
//                   <div className="flex flex-col items-center">
//                     <span>1</span>
//                     <span className="text-xs opacity-80">{odds.home}</span>
//                     {isSelected(matchId) && (
//                       <Check className="h-3 w-3 mt-1" />
//                     )}
//                   </div>
//                 </Button>
//               </div>

//               {/* Draw Odds (X) */}
//               <div>
//                 <Button 
//                   size="sm" 
//                   variant={isSelected(matchId) ? "default" : "outline"}
//                   className={`text-xs font-semibold w-full transition-all duration-200 ${
//                     isSelected(matchId) 
//                       ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                       : 'hover:bg-primary hover:text-primary-foreground'
//                   } ${
//                     drawLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                   }`}
//                   {...drawLongPress}
//                 >
//                   <div className="flex flex-col items-center">
//                     <span>X</span>
//                     <span className="text-xs opacity-80">{odds.draw}</span>
//                     {isSelected(matchId) && (
//                       <Check className="h-3 w-3 mt-1" />
//                     )}
//                   </div>
//                 </Button>
//               </div>

//               {/* Away Team Odds (2) */}
//               <div>
//                 <Button 
//                   size="sm" 
//                   variant={isSelected(matchId) ? "default" : "outline"}
//                   className={`text-xs font-semibold w-full transition-all duration-200 ${
//                     isSelected(matchId) 
//                       ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                       : 'hover:bg-primary hover:text-primary-foreground'
//                   } ${
//                     awayLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                   }`}
//                   {...awayLongPress}
//                 >
//                   <div className="flex flex-col items-center">
//                     <span>2</span>
//                     <span className="text-xs opacity-80">{odds.away}</span>
//                     {isSelected(matchId) && (
//                       <Check className="h-3 w-3 mt-1" />
//                     )}
//                   </div>
//                 </Button>
//               </div>
//             </div>
//             {!user && (
//               <div className="mt-3">
//                 <Button 
//                   onClick={() => navigate('/auth')}
//                   className="w-full text-sm"
//                   variant="secondary"
//                 >
//                   Se connecter pour parier
//                 </Button>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Live Commentary */}
//         {status === "live" && (
//           <div className="mt-3 p-2 bg-muted rounded-lg">
//             <p className="text-xs text-muted-foreground">
//               ⚽ But de {homeTeam} à la {minute}e minute!
//             </p>
//           </div>
//         )}
//       </CardContent>
      
//       <BettingModal
//         isOpen={bettingModal.isOpen}
//         onClose={closeBettingModal}
//         matchId={matchId}
//         homeTeam={homeTeam}
//         awayTeam={awayTeam}
//         betType={bettingModal.betType}
//         odds={odds ? odds[bettingModal.betType === '1' ? 'home' : bettingModal.betType === 'X' ? 'draw' : 'away'] : 1}
//       />
//     </Card>
//   );
// };

// export default MatchCard;





// import { Clock, Trophy, TrendingUp, Star, Check, Eye } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
// import { BettingModal } from "@/components/BettingModal";
// import { useState } from "react";
// import { useAuth } from "@/contexts/AuthContext";
// import { useNavigate } from "react-router-dom";
// import { useFavorites } from "@/hooks/useFavorites";
// import { formatTogoDate } from "@/lib/dateUtils";
// import { useComboBet } from "@/contexts/ComboBetContext";
// import { useLongPress } from "@/hooks/useLongPress";
// import MatchEvents from "./MatchEvents";

// interface MatchCardProps {
//   homeTeam: string;
//   awayTeam: string;
//   homeTeamLogo?: string;
//   awayTeamLogo?: string;
//   homeScore?: number;
//   awayScore?: number;
//   status: "upcoming" | "live" | "finished";
//   startTime: string;
//   odds?: {
//     home: number;
//     draw: number;
//     away: number;
//   };
//   minute?: number;
//   leagueName: string;
//   venue?: string;
//   matchId: string;
//   originalStartTime?: string;
// }

// const MatchCard = ({
//   homeTeam,
//   awayTeam,
//   homeTeamLogo,
//   awayTeamLogo,
//   homeScore,
//   awayScore,
//   status,
//   startTime,
//   odds,
//   minute,
//   leagueName,
//   venue,
//   matchId,
//   originalStartTime
// }: MatchCardProps) => {
//   const [bettingModal, setBettingModal] = useState<{
//     isOpen: boolean;
//     betType: '1' | 'X' | '2';
//   }>({ isOpen: false, betType: '1' });
//   const [eventsDialogOpen, setEventsDialogOpen] = useState(false);
//   const { user } = useAuth();
//   const navigate = useNavigate();
//   const { isFavorite, toggleFavorite, loading } = useFavorites();
//   const { addSelection, isSelected, removeSelection } = useComboBet();

//   const handleBetClick = (betType: '1' | 'X' | '2') => {
//     if (!user) {
//       navigate('/auth');
//       return;
//     }
//     setBettingModal({ isOpen: true, betType });
//   };

//   const createLongPressHandler = (prediction: '1' | 'X' | '2', oddsValue: number) => {
//     return useLongPress({
//       onLongPress: () => handleComboSelection(prediction, oddsValue),
//       onClick: () => handleBetClick(prediction),
//       delay: 500
//     });
//   };

//   const homeLongPress = createLongPressHandler('1', odds?.home || 1);
//   const drawLongPress = createLongPressHandler('X', odds?.draw || 1);
//   const awayLongPress = createLongPressHandler('2', odds?.away || 1);

//   const closeBettingModal = () => {
//     setBettingModal({ isOpen: false, betType: '1' });
//   };

//   const handleComboSelection = (prediction: '1' | 'X' | '2', odds: number) => {
//     if (!user) {
//       navigate('/auth');
//       return;
//     }

//     if (isSelected(matchId)) {
//       removeSelection(matchId);
//     } else {
//       addSelection({
//         matchId,
//         homeTeam,
//         awayTeam,
//         prediction,
//         odds,
//         startTime: originalStartTime || startTime
//       });
//     }
//   };

//   const handleCardClick = () => {
//     if (status === "live" || status === "finished") {
//       setEventsDialogOpen(true);
//     }
//   };

//   const getStatusBadge = () => {
//     switch (status) {
//       case "live":
//         return (
//           <Badge className="bg-warning text-warning-foreground animate-pulse-glow">
//             <div className="w-2 h-2 bg-warning-foreground rounded-full mr-1"></div>
//             LIVE {minute}'
//           </Badge>
//         );
//       case "finished":
//         let displayDate = startTime;
        
//         if (originalStartTime) {
//           try {
//             displayDate = formatTogoDate(originalStartTime, 'dd/MM/yyyy');
//           } catch (error) {
//             console.warn('Error formatting finished match date:', error);
//             displayDate = startTime;
//           }
//         }
        
//         return (
//           <Badge variant="secondary" className="bg-muted text-orange-500 hover:bg-orange-500 hover:text-white transition-colors duration-200">
//             <Trophy className="w-3 h-3 mr-1" />
//             {displayDate}
//           </Badge>
//         );
//       default:
//         return (
//           <Badge variant="outline" className="border-primary text-primary">
//             <Clock className="w-3 h-3 mr-1" />
//             {startTime}
//           </Badge>
//         );
//     }
//   };

//   const canBet = status === "upcoming";
//   const canViewEvents = status === "live" || status === "finished";

//   return (
//     <>
//       <Card 
//         className={`shadow-card hover:shadow-card-hover transition-all duration-300 animate-slide-up ${
//           canViewEvents ? 'cursor-pointer hover:border-primary/50' : ''
//         }`}
//         onClick={canViewEvents ? handleCardClick : undefined}
//       >
//         <CardContent className="p-4">
//           {/* League and Status */}
//           <div className="flex items-center justify-between mb-3">
//             <div className="flex items-center gap-2">
//               <span className="text-xs text-muted-foreground font-medium">Terrain du Lycée Solidarité</span>
//               {status === "upcoming" && user && (
//                 <Button
//                   variant="ghost"
//                   size="sm"
//                   className={`h-6 px-2 text-xs ${
//                     isFavorite(matchId) 
//                       ? 'text-yellow-600 hover:text-yellow-700' 
//                       : 'text-muted-foreground hover:text-foreground'
//                   }`}
//                   onClick={(e) => {
//                     e.stopPropagation();
//                     toggleFavorite(matchId);
//                   }}
//                   disabled={loading}
//                 >
//                   <Star className={`h-3 w-3 mr-1 ${isFavorite(matchId) ? 'fill-current' : ''}`} />
//                   {isFavorite(matchId) ? 'Favori' : 'Favoris'}
//                 </Button>
//               )}
//             </div>
//             <div className="flex items-center gap-2">
//               {getStatusBadge()}
//             </div>
//           </div>

//           {/* Teams and Score */}
//           <div className="space-y-3">
//             {/* Home Team */}
//             <div className="flex items-center justify-between">
//               <div className="flex items-center gap-3">
//                 {homeTeamLogo ? (
//                   <img 
//                     src={homeTeamLogo} 
//                     alt={`${homeTeam} logo`}
//                     className="w-8 h-8 rounded-full object-cover border border-border"
//                     onError={(e) => {
//                       const target = e.target as HTMLImageElement;
//                       target.style.display = 'none';
//                       const fallback = target.nextElementSibling as HTMLElement;
//                       if (fallback) fallback.style.display = 'flex';
//                     }}
//                   />
//                 ) : null}
//                 <div 
//                   className={`w-8 h-8 bg-gradient-to-br from-primary to-primary-hover rounded-full flex items-center justify-center ${homeTeamLogo ? 'hidden' : ''}`}
//                 >
//                   <span className="text-xs font-bold text-primary-foreground">
//                     {homeTeam.substring(0, 2).toUpperCase()}
//                   </span>
//                 </div>
//                 <span className="font-semibold text-sm">{homeTeam}</span>
//               </div>
//               {status !== "upcoming" && (
//                 <span className="text-2xl font-bold text-primary">
//                   {homeScore ?? 0}
//                 </span>
//               )}
//             </div>

//             {/* Away Team */}
//             <div className="flex items-center justify-between">
//               <div className="flex items-center gap-3">
//                 {awayTeamLogo ? (
//                   <img 
//                     src={awayTeamLogo} 
//                     alt={`${awayTeam} logo`}
//                     className="w-8 h-8 rounded-full object-cover border border-border"
//                     onError={(e) => {
//                       const target = e.target as HTMLImageElement;
//                       target.style.display = 'none';
//                       const fallback = target.nextElementSibling as HTMLElement;
//                       if (fallback) fallback.style.display = 'flex';
//                     }}
//                   />
//                 ) : null}
//                 <div 
//                   className={`w-8 h-8 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center ${awayTeamLogo ? 'hidden' : ''}`}
//                 >
//                   <span className="text-xs font-bold text-secondary-foreground">
//                     {awayTeam.substring(0, 2).toUpperCase()}
//                   </span>
//                 </div>
//                 <span className="font-semibold text-sm">{awayTeam}</span>
//               </div>
//               {status !== "upcoming" && (
//                 <span className="text-2xl font-bold text-primary">
//                   {awayScore ?? 0}
//                 </span>
//               )}
//             </div>
//           </div>

//           {/* Betting Section */}
//           {canBet && odds && (
//             <div className="mt-4 pt-4 border-t border-border">
//               <div className="flex items-center justify-between mb-2">
//                 <div className="flex items-center gap-1">
//                   <TrendingUp className="w-3 h-3 text-muted-foreground" />
//                   <span className="text-xs text-muted-foreground">Cotes</span>
//                 </div>
//                 {user && (
//                   <span className="text-xs text-muted-foreground">Clic = Pari simple • Appui long = Combiné</span>
//                 )}
//               </div>
//               <div className="grid grid-cols-3 gap-2">
//                 {/* Home Team Odds (1) */}
//                 <div>
//                   <Button 
//                     size="sm" 
//                     variant={isSelected(matchId) ? "default" : "outline"}
//                     className={`text-xs font-semibold w-full transition-all duration-200 ${
//                       isSelected(matchId) 
//                         ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                         : 'hover:bg-primary hover:text-primary-foreground'
//                     } ${
//                       homeLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                     }`}
//                     onClick={(e) => {
//                       e.stopPropagation();
//                     }}
//                     {...homeLongPress}
//                   >
//                     <div className="flex flex-col items-center">
//                       <span>1</span>
//                       <span className="text-xs opacity-80">{odds.home}</span>
//                       {isSelected(matchId) && (
//                         <Check className="h-3 w-3 mt-1" />
//                       )}
//                     </div>
//                   </Button>
//                 </div>

//                 {/* Draw Odds (X) */}
//                 <div>
//                   <Button 
//                     size="sm" 
//                     variant={isSelected(matchId) ? "default" : "outline"}
//                     className={`text-xs font-semibold w-full transition-all duration-200 ${
//                       isSelected(matchId) 
//                         ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                         : 'hover:bg-primary hover:text-primary-foreground'
//                     } ${
//                       drawLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                     }`}
//                     onClick={(e) => {
//                       e.stopPropagation();
//                     }}
//                     {...drawLongPress}
//                   >
//                     <div className="flex flex-col items-center">
//                       <span>X</span>
//                       <span className="text-xs opacity-80">{odds.draw}</span>
//                       {isSelected(matchId) && (
//                         <Check className="h-3 w-3 mt-1" />
//                       )}
//                     </div>
//                   </Button>
//                 </div>

//                 {/* Away Team Odds (2) */}
//                 <div>
//                   <Button 
//                     size="sm" 
//                     variant={isSelected(matchId) ? "default" : "outline"}
//                     className={`text-xs font-semibold w-full transition-all duration-200 ${
//                       isSelected(matchId) 
//                         ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
//                         : 'hover:bg-primary hover:text-primary-foreground'
//                     } ${
//                       awayLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
//                     }`}
//                     onClick={(e) => {
//                       e.stopPropagation();
//                     }}
//                     {...awayLongPress}
//                   >
//                     <div className="flex flex-col items-center">
//                       <span>2</span>
//                       <span className="text-xs opacity-80">{odds.away}</span>
//                       {isSelected(matchId) && (
//                         <Check className="h-3 w-3 mt-1" />
//                       )}
//                     </div>
//                   </Button>
//                 </div>
//               </div>
//               {!user && (
//                 <div className="mt-3">
//                   <Button 
//                     onClick={(e) => {
//                       e.stopPropagation();
//                       navigate('/auth');
//                     }}
//                     className="w-full text-sm"
//                     variant="secondary"
//                   >
//                     Se connecter pour parier
//                   </Button>
//                 </div>
//               )}
//             </div>
//           )}

//           {/* Live Commentary */}
//           {status === "live" && (
//             <div className="mt-3 p-2 bg-muted rounded-lg">
//               <p className="text-xs text-muted-foreground">
//                 ⚽ But de {homeTeam} à la {minute}e minute!
//               </p>
//             </div>
//           )}
//         </CardContent>
//       </Card>

//       {/* Dialog pour afficher les événements (WebSocket) */}
//       <Dialog open={eventsDialogOpen} onOpenChange={setEventsDialogOpen}>
//         <DialogContent className="max-w-2xl">
//           <DialogHeader>
//             <DialogTitle className="flex items-center gap-2">
//               <Trophy className="h-5 w-5" />
//               {homeTeam} vs {awayTeam}
//               {status !== "upcoming" && (
//                 <Badge variant="outline">
//                   {homeScore ?? 0} - {awayScore ?? 0}
//                 </Badge>
//               )}
//             </DialogTitle>
//           </DialogHeader>
//           <MatchEvents matchId={matchId} />
//         </DialogContent>
//       </Dialog>
      
//       <BettingModal
//         isOpen={bettingModal.isOpen}
//         onClose={closeBettingModal}
//         matchId={matchId}
//         homeTeam={homeTeam}
//         awayTeam={awayTeam}
//         betType={bettingModal.betType}
//         odds={odds ? odds[bettingModal.betType === '1' ? 'home' : bettingModal.betType === 'X' ? 'draw' : 'away'] : 1}
//       />
//     </>
//   );
// };

// export default MatchCard;


import { Clock, Trophy, TrendingUp, Star, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BettingModal } from "@/components/BettingModal";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "@/hooks/useFavorites";
import { formatTogoDate } from "@/lib/dateUtils";
import { useComboBet } from "@/contexts/ComboBetContext";
import { useLongPress } from "@/hooks/useLongPress";
import MatchEvents from "./MatchEvents";

interface MatchCardProps {
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  homeScore?: number;
  awayScore?: number;
  status: "upcoming" | "live" | "finished";
  startTime: string;
  odds?: {
    home: number;
    draw: number;
    away: number;
  };
  minute?: number;
  leagueName: string;
  venue?: string;
  matchId: string;
  originalStartTime?: string;
}

const MatchCard = ({
  homeTeam,
  awayTeam,
  homeTeamLogo,
  awayTeamLogo,
  homeScore,
  awayScore,
  status,
  startTime,
  odds,
  minute,
  leagueName,
  venue,
  matchId,
  originalStartTime
}: MatchCardProps) => {
  const [bettingModal, setBettingModal] = useState<{
    isOpen: boolean;
    betType: '1' | 'X' | '2';
  }>({ isOpen: false, betType: '1' });
  const [eventsDialogOpen, setEventsDialogOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const { addSelection, isSelected, removeSelection, getSelectedPrediction } = useComboBet();

  const handleBetClick = (betType: '1' | 'X' | '2') => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setBettingModal({ isOpen: true, betType });
  };

  const createLongPressHandler = (prediction: '1' | 'X' | '2', oddsValue: number) => {
    return useLongPress({
      onLongPress: () => handleComboSelection(prediction, oddsValue),
      onClick: () => handleBetClick(prediction),
      delay: 500
    });
  };

  const homeLongPress = createLongPressHandler('1', odds?.home || 1);
  const drawLongPress = createLongPressHandler('X', odds?.draw || 1);
  const awayLongPress = createLongPressHandler('2', odds?.away || 1);

  const closeBettingModal = () => {
    setBettingModal({ isOpen: false, betType: '1' });
  };

  const handleComboSelection = (prediction: '1' | 'X' | '2', odds: number) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const currentSelection = getSelectedPrediction(matchId);
    
    // Si c'est la même prédiction, on désélectionne
    if (currentSelection === prediction) {
      removeSelection(matchId);
    } else {
      // Sinon, on ajoute/remplace la sélection (removeSelection puis addSelection si déjà sélectionné)
      if (isSelected(matchId)) {
        removeSelection(matchId);
      }
      addSelection({
        matchId,
        homeTeam,
        awayTeam,
        prediction,
        odds,
        startTime: originalStartTime || startTime
      });
    }
  };

  const handleCardClick = () => {
    if (status === "live" || status === "finished") {
      setEventsDialogOpen(true);
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case "live":
        return (
          <Badge className="bg-warning text-warning-foreground animate-pulse-glow">
            <div className="w-2 h-2 bg-warning-foreground rounded-full mr-1"></div>
            LIVE {minute}'
          </Badge>
        );
      case "finished":
        let displayDate = startTime;
        
        if (originalStartTime) {
          try {
            displayDate = formatTogoDate(originalStartTime, 'dd/MM/yyyy');
          } catch (error) {
            console.warn('Error formatting finished match date:', error);
            displayDate = startTime;
          }
        }
        
        return (
          <Badge variant="secondary" className="bg-muted text-orange-500 hover:bg-orange-500 hover:text-white transition-colors duration-200">
            <Trophy className="w-3 h-3 mr-1" />
            {displayDate}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="border-primary text-primary">
            <Clock className="w-3 h-3 mr-1" />
            {startTime}
          </Badge>
        );
    }
  };

  const canBet = status === "upcoming";
  const canViewEvents = status === "live" || status === "finished";

  // Fonction pour vérifier si une prédiction spécifique est sélectionnée
  const isPredictionSelected = (prediction: '1' | 'X' | '2') => {
    return getSelectedPrediction(matchId) === prediction;
  };

  return (
    <>
      <Card 
        className={`shadow-card hover:shadow-card-hover transition-all duration-300 animate-slide-up ${
          canViewEvents ? 'cursor-pointer hover:border-primary/50' : ''
        }`}
        onClick={canViewEvents ? handleCardClick : undefined}
      >
        <CardContent className="p-4">
          {/* League and Status */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Terrain du Lycée Solidarité</span>
              {status === "upcoming" && user && (
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-6 px-2 text-xs ${
                    isFavorite(matchId) 
                      ? 'text-yellow-600 hover:text-yellow-700' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(matchId);
                  }}
                  disabled={loading}
                >
                  <Star className={`h-3 w-3 mr-1 ${isFavorite(matchId) ? 'fill-current' : ''}`} />
                  {isFavorite(matchId) ? 'Favori' : 'Favoris'}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {getStatusBadge()}
            </div>
          </div>

          {/* Teams and Score */}
          <div className="space-y-3">
            {/* Home Team */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {homeTeamLogo ? (
                  <img 
                    src={homeTeamLogo} 
                    alt={`${homeTeam} logo`}
                    className="w-8 h-8 rounded-full object-cover border border-border"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div 
                  className={`w-8 h-8 bg-gradient-to-br from-primary to-primary-hover rounded-full flex items-center justify-center ${homeTeamLogo ? 'hidden' : ''}`}
                >
                  <span className="text-xs font-bold text-primary-foreground">
                    {homeTeam.substring(0, 2).toUpperCase()}
                  </span>
                </div>
                <span className="font-semibold text-sm">{homeTeam}</span>
              </div>
              {status !== "upcoming" && (
                <span className="text-2xl font-bold text-primary">
                  {homeScore ?? 0}
                </span>
              )}
            </div>

            {/* Away Team */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {awayTeamLogo ? (
                  <img 
                    src={awayTeamLogo} 
                    alt={`${awayTeam} logo`}
                    className="w-8 h-8 rounded-full object-cover border border-border"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div 
                  className={`w-8 h-8 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center ${awayTeamLogo ? 'hidden' : ''}`}
                >
                  <span className="text-xs font-bold text-secondary-foreground">
                    {awayTeam.substring(0, 2).toUpperCase()}
                  </span>
                </div>
                <span className="font-semibold text-sm">{awayTeam}</span>
              </div>
              {status !== "upcoming" && (
                <span className="text-2xl font-bold text-primary">
                  {awayScore ?? 0}
                </span>
              )}
            </div>
          </div>

          {/* Betting Section */}
          {canBet && odds && (
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Cotes</span>
                </div>
                {user && (
                  <span className="text-xs text-muted-foreground">Clic = Pari simple • Appui long = Combiné</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {/* Home Team Odds (1) */}
                <div>
                  <Button size="sm" 
                    variant={isPredictionSelected('1') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 ${
                      isPredictionSelected('1')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    } ${
                      homeLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    {...homeLongPress}
                  >
                    <div className="flex flex-col items-center">
                      <span>1</span>
                      <span className="text-xs opacity-80">{odds.home}</span>
                    </div>
                  </Button>
                </div>

                {/* Draw Odds (X) */}
                <div>
                  <Button  size="sm" 
                  variant={isPredictionSelected('X') ? "default" : "outline"}
                  className={`text-xs font-semibold w-full transition-all duration-200 ${
                    isPredictionSelected('X')
                      ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                      : 'hover:bg-primary hover:text-primary-foreground'
                  } ${
                    drawLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  {...drawLongPress}
                >
                  <div className="flex flex-col items-center">
                    <span>X</span>
                    <span className="text-xs opacity-80">{odds.draw}</span>
                  </div>
                </Button>
                </div>

                {/* Away Team Odds (2) */}
                <div>
                  <Button 
                    size="sm" 
                    variant={isPredictionSelected('2') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 ${
                      isPredictionSelected('2')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    } ${
                      awayLongPress.isLongPressing ? 'scale-95 bg-green-100 border-green-300' : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    {...awayLongPress}
                  >
                    <div className="flex flex-col items-center">
                      <span>2</span>
                      <span className="text-xs opacity-80">{odds.away}</span>
                    </div>
                  </Button>
                </div>
              </div>
              {!user && (
                <div className="mt-3">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/auth');
                    }}
                    className="w-full text-sm"
                    variant="secondary"
                  >
                    Se connecter pour parier
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Live Commentary */}
          {/* {status === "live" && (
            <div className="mt-3 p-2 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">
                ⚽ But de {homeTeam} à la {minute}e minute!
              </p>
            </div>
          )} */}
        </CardContent>
      </Card>

      {/* Dialog pour afficher les événements (WebSocket) */}
      <Dialog open={eventsDialogOpen} onOpenChange={setEventsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              {homeTeam} vs {awayTeam}
              {status !== "upcoming" && (
                <Badge variant="outline">
                  {homeScore ?? 0} - {awayScore ?? 0}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          <MatchEvents matchId={matchId} />
        </DialogContent>
      </Dialog>
      
      <BettingModal
        isOpen={bettingModal.isOpen}
        onClose={closeBettingModal}
        matchId={matchId}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        betType={bettingModal.betType}
        odds={odds ? odds[bettingModal.betType === '1' ? 'home' : bettingModal.betType === 'X' ? 'draw' : 'away'] : 1}
      />
    </>
  );
};

export default MatchCard;