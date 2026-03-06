import React, { useState } from 'react';
import { Clock, Trophy, TrendingUp, Star, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "@/hooks/useFavorites";
import { formatTogoDate } from "@/lib/dateUtils";
import { useComboBet } from "@/contexts/ComboBetContext";
import { TeamAvatar } from './TeamAvatar';
import { useToast } from "@/hooks/use-toast";

export interface MatchStats {
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export interface MatchEvent {
  type: 'goal' | 'card' | 'sub';
  team: 'home' | 'away';
  player: string;
  minute: number;
  detail?: string;
}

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
  stats?: MatchStats;
  events?: MatchEvent[];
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
  originalStartTime,
  stats,
  events
}: MatchCardProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const { addSelection, selections, removeSelectionById } = useComboBet();
  const { toast } = useToast();

  // Nouvel état pour gérer la popup de conflit
  const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

  // LOGIQUE UNIFIÉE AVEC MATCHDETAILS
  const handleSelection = (e: React.MouseEvent, prediction: '1' | 'X' | '2', oddsValue: number) => {
    e.stopPropagation(); // Empêche le clic d'ouvrir la page des détails du match

    const marketId = `${matchId}_1X2`; // Format strict et identique à MatchDetails
    const displayPrediction = `1X2: ${prediction}`; 
    const existingSelection = selections.find(s => s.id === marketId);
    
    const newSelect = {
      id: marketId,
      matchId,
      homeTeam,
      awayTeam,
      prediction: displayPrediction, // On utilise displayPrediction pour matcher MatchDetails
      odds: oddsValue,
      startTime: originalStartTime || startTime,
      homeTeamLogo,
      awayTeamLogo,
      homeScore,
      awayScore,
      status,
      leagueName
    };

    if (existingSelection) {
      if (existingSelection.prediction === displayPrediction) {
        // Le joueur a cliqué sur le même bouton -> on désélectionne
        removeSelectionById(marketId);
      } else {
        // Conflit : Il a cliqué sur 2 alors qu'il avait 1
        setConflictDialog({ isOpen: true, selection: newSelect, existingSelection: existingSelection });
      }
      return;
    }
    
    // Aucun pari existant sur ce match, on ajoute !
    addSelection(newSelect);
    
    toast({
      title: "Ajouté au coupon",
      description: (
        <div className="flex items-center gap-2 mt-1">
          <Ticket className="h-4 w-4 text-green-600" />
          <span className="font-medium text-gray-700">
            {prediction === '1' ? homeTeam : prediction === '2' ? awayTeam : 'Match Nul'} <span className="font-bold text-green-600">@{oddsValue.toFixed(2)}</span>
          </span>
        </div>
      ),
      duration: 1500,
      className: "bg-white border-l-4 border-green-500 shadow-lg z-[100]",
    });
  };

  const handleCardClick = () => {
    navigate(`/match/${matchId}`);
  };

  const getStatusBadge = () => {
    switch (status) {
      case "live":
        return (
          <Badge className="bg-warning text-warning-foreground animate-pulse-glow">
            <div className="w-2 h-2 bg-warning-foreground rounded-full mr-1"></div>
            LIVE {minute > 0 ? minute : 0}'
          </Badge>
        );
      case "finished":
        let displayDate = startTime;
        if (originalStartTime) {
          try {
            displayDate = formatTogoDate(originalStartTime, 'dd/MM/yyyy');
          } catch (error) {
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

  const canBet = status === "upcoming" || status === "live";
  const canViewEvents = status === "live" || status === "finished" || status === "upcoming";

  // VÉRIFICATION STRICTE 
  const isPredictionSelected = (prediction: string) => {
    const marketId = `${matchId}_1X2`;
    const displayPrediction = `1X2: ${prediction}`;
    return selections.some(s => s.id === marketId && s.prediction === displayPrediction);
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
              <span className="text-xs text-muted-foreground font-medium">{venue || "Terrain du Lycée Solidarité"}</span>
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
              <TeamAvatar 
                logoUrl={homeTeamLogo}
                name={homeTeam}
                gradient="from-primary to-primary-hover"
              />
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
              <TeamAvatar 
                logoUrl={awayTeamLogo}
                name={awayTeam}
                gradient="from-secondary to-accent"
              />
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
              </div>
              <div className="grid grid-cols-2 gap-2">
                {/* Home Team Odds (1) */}
                <div>
                  <Button size="sm" 
                    variant={isPredictionSelected('1') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 cursor-pointer ${
                      isPredictionSelected('1')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                    onClick={(e) => handleSelection(e, '1', odds.home)}
                  >
                    <div className="flex flex-col items-center">
                      <span>1</span>
                      <span className="text-xs opacity-80">{odds.home.toFixed(2)}</span>
                    </div>
                  </Button>
                </div>

                {/* Away Team Odds (2) */}
                <div>
                  <Button 
                    size="sm" 
                    variant={isPredictionSelected('2') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 cursor-pointer ${
                      isPredictionSelected('2')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                    onClick={(e) => handleSelection(e, '2', odds.away)}
                  >
                    <div className="flex flex-col items-center">
                      <span>2</span>
                      <span className="text-xs opacity-80">{odds.away.toFixed(2)}</span>
                    </div>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL DE CONFLIT (Exactement comme dans MatchDetails) */}
      <Dialog open={conflictDialog.isOpen} onOpenChange={(o) => !o && setConflictDialog({ ...conflictDialog, isOpen: false })}>
        <DialogContent className="rounded-3xl w-[90%] max-w-sm" onClick={(e) => e.stopPropagation()}>
          <DialogHeader><DialogTitle>Modifier votre pari ?</DialogTitle></DialogHeader>
          <div className="py-4 text-sm text-gray-500">
             Voulez-vous remplacer <span className="font-bold text-black">{conflictDialog.existingSelection?.prediction.split(': ')[1]}</span> par <span className="font-bold text-black">{conflictDialog.selection?.prediction.split(': ')[1]}</span> ?
          </div>
          <div className="flex gap-3">
            <Button className="flex-1 rounded-xl" variant="outline" onClick={(e) => { e.stopPropagation(); setConflictDialog({ isOpen: false }); }}>Annuler</Button>
            <Button className="flex-1 rounded-xl bg-green-600 text-white hover:bg-green-700" onClick={(e) => {
               e.stopPropagation();
               removeSelectionById(conflictDialog.existingSelection.id);
               addSelection(conflictDialog.selection);
               setConflictDialog({ isOpen: false });
            }}>Remplacer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MatchCard;