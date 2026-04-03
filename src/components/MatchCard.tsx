import React, { useState } from 'react';
import { Clock, Trophy, TrendingUp, Ticket, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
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
  bets?: any[]; // 👈 AJOUT CRUCIAL : On accepte la liste des paris (marchés) du match
  matchType?: string;
  poule?: string;
  homeTeamId?: string;
  awayTeamId?: string;
  teamQualify?: string;
  penalties?: { home: number; away: number };
  id?: string;
  sport?: string;
  displayStatus?: string;
  isPaused?: boolean;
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
  events,
  bets, // 👈 AJOUT ICI
  matchType,
  poule,
  homeTeamId,
  awayTeamId,
  teamQualify,
  penalties,
  displayStatus,
  isPaused
}: MatchCardProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addSelection, selections, removeSelectionById } = useComboBet();
  const { toast } = useToast();

  const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

  const handleSelection = (e: React.MouseEvent, prediction: 'V1' | 'X' | 'V2', oddsValue: number) => {
    e.stopPropagation(); 

    const marketId = `${matchId}_MATCH_RESULT`; 
    const displayPrediction = `1X2: ${prediction}`; 
    const existingSelection = selections.find(s => s.id === marketId);
    
    // 🕵🏾‍♂️ RECHERCHE DU VRAI ID DU PARI (BET) DANS LE TABLEAU
    const mainBet = bets?.find((b: any) => b.category === 'MATCH_RESULT');
    
    const newSelect = {
      id: marketId,
      matchId,
      betId: mainBet?.id, // 👈 LA MAGIE EST ICI : On envoie l'ID de l'article !
      homeTeam,
      awayTeam,
      prediction: displayPrediction, 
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
        removeSelectionById(marketId);
      } else {
        setConflictDialog({ isOpen: true, selection: newSelect, existingSelection: existingSelection });
      }
      return;
    }
    
    addSelection(newSelect);
    
    toast({
      title: "Ajouté au coupon",
      description: (
        <div className="flex items-center gap-2 mt-1">
          <Ticket className="h-4 w-4 text-green-600" />
          <span className="font-medium text-gray-700">
            {prediction === 'V1' ? homeTeam : prediction === 'V2' ? awayTeam : 'Match Nul'} <span className="font-bold text-green-600">@{oddsValue.toFixed(2)}</span>
          </span>
        </div>
      ),
      duration: 1500,
      className: "bg-white border-l-4 border-green-500 shadow-lg z-[100]",
    });
  };

  const handleCardClick = () => {
    const home = homeTeam || 'equipe-1';
    const away = awayTeam || 'equipe-2';
    const cleanSlug = `${home}-vs-${away}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
      
    navigate(`/match/${cleanSlug}`, { state: { matchId: matchId } });
  };

  const getStatusBadge = () => {
    switch (status) {
      case "live":
        const text = displayStatus || "LIVE";
        const minText = (typeof minute === 'number' && minute >= 0 && !isPaused) ? ` ${minute}'` : '';
        return (
          <Badge className={`animate-pulse border-none text-white font-bold tracking-tight ${isPaused ? 'bg-orange-500' : 'bg-red-600 hover:bg-red-700'}`}>
            <div className="w-1.5 h-1.5 bg-white rounded-full mr-1.5"></div>
            {text}{minText}
          </Badge>
        );
      case "finished":
        return (
          <Badge variant="secondary" className="bg-muted text-orange-500 hover:bg-orange-500 hover:text-white transition-colors duration-200">
            <Trophy className="w-3 h-3 mr-1" />
            {startTime}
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

  const isPredictionSelected = (prediction: string) => {
    const marketId = `${matchId}_MATCH_RESULT`;
    const displayPrediction = `1X2: ${prediction}`;
    return selections.some(s => s.id === marketId && s.prediction === displayPrediction);
  };

  const displayType = (() => {
    const typeStr = (matchType || leagueName || 'TOURNOI').toUpperCase();
    if (typeStr.includes('POULE') && poule) {
      let pouleStr = String(poule).toUpperCase();
      if (!pouleStr.includes('POULE')) {
        pouleStr = `POULE ${pouleStr}`;
      }
      return `PHASE DE POULES • ${pouleStr}`;
    }
    return typeStr;
  })();

  const isHomeQualified = teamQualify && (teamQualify === homeTeamId || teamQualify === homeTeam);
  const isAwayQualified = teamQualify && (teamQualify === awayTeamId || teamQualify === awayTeam);

  return (
    <>
      <Card 
        className={`shadow-card hover:shadow-card-hover transition-all duration-300 animate-slide-up ${
          canViewEvents ? 'cursor-pointer hover:border-primary/50' : ''
        }`}
        onClick={canViewEvents ? handleCardClick : undefined}
      >
        <CardContent className="p-4">
          {/* Type de match & Poule */}
          <div className="mb-2">
            <span className="inline-block text-[10px] font-black text-green-700 uppercase tracking-widest bg-green-50 border border-green-100 px-2.5 py-1 rounded-md shadow-sm">
              {displayType}
            </span>
          </div>

          {/* League and Status */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">{venue || "Terrain du Lycée Solidarité"}</span>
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
                <span className="font-semibold text-sm flex items-center gap-1.5" title={isHomeQualified ? "Qualifié" : undefined}>
                  {homeTeam}
                  {isHomeQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                </span>
              </div>
              {status !== "upcoming" && (
                <div className="flex flex-col items-end">
                  <span className="text-2xl font-bold text-primary leading-none">
                    {homeScore ?? 0}
                  </span>
                  {penalties && penalties.home !== undefined && (
                    <span className="text-[10px] font-bold text-gray-500 mt-1">TAB {penalties.home}</span>
                  )}
                </div>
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
                <span className="font-semibold text-sm flex items-center gap-1.5" title={isAwayQualified ? "Qualifié" : undefined}>
                  {awayTeam}
                  {isAwayQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                </span>
              </div>
              {status !== "upcoming" && (
                <div className="flex flex-col items-end">
                  <span className="text-2xl font-bold text-primary leading-none">
                    {awayScore ?? 0}
                  </span>
                  {penalties && penalties.away !== undefined && (
                    <span className="text-[10px] font-bold text-gray-500 mt-1">TAB {penalties.away}</span>
                  )}
                </div>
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
              {(odds.home > 1 || odds.draw > 1 || odds.away > 1) ? (
                <div className="grid grid-cols-3 gap-2">
                {/* Home Team Odds (1) */}
                <div>
                  <Button size="sm" 
                    variant={isPredictionSelected('V1') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 cursor-pointer ${
                      isPredictionSelected('V1')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                    onClick={(e) => handleSelection(e, 'V1', odds.home)}
                  >
                    <div className="flex flex-col items-center">
                      <span>1</span>
                      <span className="text-xs opacity-80">{odds.home.toFixed(2)}</span>
                    </div>
                  </Button>
                </div>

                {/* Draw Odds (X) */}
                <div>
                  <Button 
                    size="sm" 
                    variant={isPredictionSelected('X') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 cursor-pointer ${
                      isPredictionSelected('X')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                    onClick={(e) => handleSelection(e, 'X', odds.draw)}
                  >
                    <div className="flex flex-col items-center">
                      <span>X</span>
                      <span className="text-xs opacity-80">{odds.draw.toFixed(2)}</span>
                    </div>
                  </Button>
                </div>

                {/* Away Team Odds (2) */}
                <div>
                  <Button 
                    size="sm" 
                    variant={isPredictionSelected('V2') ? "default" : "outline"}
                    className={`text-xs font-semibold w-full transition-all duration-200 cursor-pointer ${
                      isPredictionSelected('V2')
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                        : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                    onClick={(e) => handleSelection(e, 'V2', odds.away)}
                  >
                    <div className="flex flex-col items-center">
                      <span>2</span>
                      <span className="text-xs opacity-80">{odds.away.toFixed(2)}</span>
                    </div>
                  </Button>
                </div>
                </div>
              ) : (
                <div className="bg-gray-50 py-3 rounded-xl border border-dashed border-gray-200 flex items-center justify-center mt-2">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Cotes indisponibles</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL DE CONFLIT */}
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