import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useComboBet } from '@/contexts/ComboBetContext';
import { useWallet } from '@/contexts/WalletContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import {
  Trash2, MoreVertical, Plus, Minus,
  Save, Download, Copy, Loader2, Share2, Ticket, Layers, ChevronRight, GripHorizontal
} from 'lucide-react';
import Header from '@/components/Header';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { TeamAvatar } from '@/components/TeamAvatar';

const Coupon = () => {
  const navigate = useNavigate();
  const { selections, removeSelectionById, clearSelections, getTotalOdds, getPotentialWin, placeComboBet, loadSelections } = useComboBet();
  const { balance } = useWallet();
  const { toast } = useToast();
  
  const [amount, setAmount] = useState<string>('');
  const [isPlacing, setIsPlacing] = useState(false);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [loadCodeInput, setLoadCodeInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingCoupon, setIsLoadingCoupon] = useState(false);
  
  // ÉTAT DU TIROIR
  const [isExpanded, setIsExpanded] = useState(false);

  // LOGIQUE DE GLISSEMENT (SWIPE) - Ajustée pour plus de fluidité
  const [touchStartY, setTouchStartY] = useState(0);
  const [touchEndY, setTouchEndY] = useState(0);
  const [swipeOffset, setSwipeOffset] = useState(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartY(e.targetTouches[0].clientY);
  };
  
  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.targetTouches[0].clientY;
    setTouchEndY(currentY);
    
    // Si on tire vers le bas alors qu'il est ouvert, ou vers le haut alors qu'il est fermé
    if (touchStartY) {
      const distance = currentY - touchStartY;
      if ((isExpanded && distance > 0) || (!isExpanded && distance < 0)) {
         setSwipeOffset(distance);
      }
    }
  };
  
  const handleTouchEnd = () => {
    if (!touchStartY || !touchEndY) return;
    const distance = touchEndY - touchStartY;
    
    // Si on a assez glissé (plus de 50px), on change l'état
    if (distance < -50 && !isExpanded) setIsExpanded(true); // Swipe Up
    if (distance > 50 && isExpanded) setIsExpanded(false);  // Swipe Down
    
    // On remet tout à zéro
    setTouchStartY(0); 
    setTouchEndY(0);
    setSwipeOffset(0);
  };

  const totalOdds = getTotalOdds();
  const numericAmount = parseInt(amount.replace(/\D/g, '')) || 0;
  const potentialWin = getPotentialWin(numericAmount);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value);
  };
  const adjustAmount = (delta: number) => setAmount(Math.max(0, numericAmount + delta).toString());
  const setQuickAmount = (val: number) => setAmount(val.toString());

  const handlePlaceBet = async () => {
    if (numericAmount < 90) return;
    setIsPlacing(true);
    const success = await placeComboBet(numericAmount);
    if (success) {
      setAmount('');
      setIsExpanded(false);
      navigate('/paris');
    }
    setIsPlacing(false);
  };

  const handleSaveCoupon = async () => {
    if (selections.length === 0) return;
    setIsSaving(true);
    try {
      const response = await api.post('/coupons/share', { selections, totalOdds });
      setCouponCode(response.data.code || "ZEMOZ"); 
      setIsSaveDialogOpen(true);
    } catch (error: any) {
      toast({ title: "Erreur", description: "Impossible d'enregistrer le coupon.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadCoupon = async () => {
    const code = loadCodeInput.trim().toUpperCase();
    if (code.length === 0) return;
    setIsLoadingCoupon(true);
    try {
      const response = await api.get(`/coupons/share/${code}`);
      if (response.data && response.data.selections) {
        clearSelections(); 
        if (loadSelections) loadSelections(response.data.selections);
        toast({ title: "Coupon chargé !", description: "Les pronostics ont été ajoutés.", className: "bg-white border-green-500" });
        setIsLoadDialogOpen(false);
        setLoadCodeInput('');
      }
    } catch (error: any) {
      toast({ title: "Introuvable", description: "Ce code est invalide.", variant: "destructive" });
    } finally {
      setIsLoadingCoupon(false);
    }
  };

  const copyCodeToClipboard = () => {
    if (!couponCode) return;
    navigator.clipboard.writeText(couponCode);
    toast({ title: "Copié !", description: "Envoyez-le à vos amis !", className: "bg-[#1a2c38] text-white border-none" });
  };

  const getPredictionLabel = (prediction: string) => {
    const rawVal = prediction.includes(':') ? prediction.split(':')[1].trim() : prediction;
    switch (rawVal) {
      case '1': case 'V1': return 'V1';
      case 'X': case 'Nul': return 'X';
      case '2': case 'V2': return 'V2';
      default: return rawVal;
    }
  };

  // Calcul du décalage visuel dynamique pendant le swipe
  const dynamicTransform = swipeOffset !== 0 ? `translateY(${swipeOffset}px)` : '';

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-[400px] font-sans animate-in fade-in duration-500">
      <Header showBack title="Coupon" subtitle="Validation du ticket" />
      
      <div className="container mx-auto px-4 py-4 max-w-md">
        
        {/* HEADER PREMIUM */}
        <div className="bg-[#1a2c38] rounded-3xl p-5 text-white shadow-lg mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="border border-white/20 p-2.5 rounded-xl">
              <Ticket className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                {selections.length > 1 ? 'Pari Combiné' : selections.length === 1 ? 'Pari Simple' : 'Mon Ticket'}
              </h1>
              <p className="text-gray-400 text-sm">
                {selections.length} événement(s) ajouté(s)
              </p>
            </div>
          </div>

          <div className="flex gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-gray-300 hover:text-white hover:bg-white/10 rounded-full h-10 w-10">
                  {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <MoreVertical className="w-5 h-5" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl p-2 w-56">
                <DropdownMenuItem onClick={handleSaveCoupon} disabled={selections.length === 0 || isSaving} className="rounded-xl p-3 cursor-pointer mb-1">
                  <Save className="mr-3 h-4 w-4 text-green-600" />
                  <span className="font-bold text-gray-700">Enregistrer & Partager</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsLoadDialogOpen(true)} className="rounded-xl p-3 cursor-pointer">
                  <Download className="mr-3 h-4 w-4 text-blue-600" />
                  <span className="font-bold text-gray-700">Charger un code</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button variant="ghost" size="icon" className="text-gray-300 hover:text-red-400 hover:bg-white/10 rounded-full h-10 w-10" onClick={clearSelections}>
              <Trash2 className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {selections.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-gray-200 shadow-sm mt-4">
            <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Ticket className="w-10 h-10 text-gray-300" />
            </div>
            <h3 className="text-gray-900 font-bold text-lg mb-2">Votre ticket est vide</h3>
            <p className="text-gray-500 text-sm mb-6 px-8">Faites vos pronostics ou chargez le code de pari d'un ami.</p>
            <div className="flex flex-col gap-3 px-8">
              <Button onClick={() => navigate('/')} className="bg-green-600 hover:bg-green-700 text-white rounded-xl h-12 font-bold shadow-md">
                Parcourir les matchs
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* LISTE DES MATCHS */}
            {selections.map((selection) => (
              <Card key={selection.id} className="border-none shadow-sm rounded-2xl overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] font-bold text-gray-500 flex items-center gap-1.5 uppercase tracking-widest">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                      {selection.leagueName || 'PHASE DE POULE'}
                    </span>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full -mr-2" onClick={() => removeSelectionById(selection.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-start gap-3 mb-4 font-bold text-sm text-gray-800">
                    <TeamAvatar logoUrl={selection.homeTeamLogo} name={selection.homeTeam} size="w-6 h-6" />
                    <span>{selection.homeTeam}</span>
                    <span className="text-gray-300 mx-1">-</span>
                    <span>{selection.awayTeam}</span>
                    <TeamAvatar logoUrl={selection.awayTeamLogo} name={selection.awayTeam} size="w-6 h-6" />
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3 flex justify-between items-center">
                    <span className="text-xs text-gray-500 font-medium">
                      Temps réglementaire, 1X2: <span className="font-bold text-gray-900 ml-1">{getPredictionLabel(selection.prediction)}</span>
                    </span>
                    <span className="font-black text-base text-gray-900">{selection.odds.toFixed(3)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* OVERLAY SOMBRE FLUIDE */}
      {isExpanded && selections.length > 0 && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity duration-300 ease-in-out"
          onClick={() => setIsExpanded(false)}
        />
      )}

      {/* TIROIR AVEC GESTION DU SWIPE AMÉLIORÉE */}
      {selections.length > 0 && (
        <div 
          className={`fixed left-0 right-0 z-50 bg-white rounded-t-3xl shadow-[0_-15px_40px_rgba(0,0,0,0.15)] max-w-md mx-auto
            ${swipeOffset === 0 ? 'transition-all duration-300 ease-out' : ''} 
            ${isExpanded ? 'bottom-[65px] pb-6' : 'bottom-[85px] pb-2'}`}
          style={{ transform: dynamicTransform }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          
          {/* POIGNÉE */}
          <div 
            className="w-full flex flex-col items-center pt-3 pb-4 cursor-pointer" 
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mb-1"></div>
            {!isExpanded && (
              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest animate-pulse flex items-center gap-1">
                Glisser vers le haut
              </span>
            )}
            
            {/* LIGNE RÉSUMÉ */}
            <div className="w-full px-6 flex items-center justify-between mt-2">
              <div className="flex items-center gap-8">
                <div className="flex flex-col items-center">
                  <span className="font-black text-gray-900 flex items-center gap-1.5 text-base">
                    <Layers className="w-4 h-4 text-gray-500" /> {selections.length}
                  </span>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Événements</span>
                </div>
                <div className="w-px h-8 bg-gray-200"></div>
                <div className="flex flex-col items-center">
                  <span className="font-black text-gray-900 text-base">{totalOdds.toFixed(3)}</span>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Cote totale</span>
                </div>
              </div>

              {!isExpanded && (
                <Button 
                  className="bg-[#24a852] hover:bg-[#1d8b43] text-white font-bold px-8 h-12 rounded-xl shadow-lg transition-transform active:scale-95"
                  onClick={(e) => { e.stopPropagation(); setIsExpanded(true); }}
                >
                  Parier
                </Button>
              )}
            </div>
          </div>

          {/* CONTENU DÉTAILLÉ - Ajusté pour ne pas être caché par la Navbar */}
          {isExpanded && (
            <div className="px-5 pb-4 animate-in fade-in slide-in-from-bottom-4 duration-300 max-h-[60vh] overflow-y-auto no-scrollbar">
              
              <div className="flex gap-2 mt-2 mb-3">
                <div className="flex-1 flex items-center bg-gray-100 rounded-xl px-1 h-[60px] border border-transparent focus-within:border-[#24a852] focus-within:bg-white transition-all">
                  <Input
                    type="text"
                    value={amount ? parseInt(amount).toLocaleString() : ''}
                    onChange={handleAmountChange}
                    placeholder="Mise"
                    className="border-none bg-transparent h-full font-bold text-lg focus-visible:ring-0 px-3 w-full"
                  />
                  <div className="flex items-center gap-1 pl-2 border-l border-gray-200 py-2">
                    <button className="w-9 h-9 bg-white rounded-lg shadow-sm text-blue-500 font-medium text-xl flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-transform" onClick={() => adjustAmount(-500)}>-</button>
                    <button className="w-9 h-9 bg-white rounded-lg shadow-sm text-blue-500 font-medium text-xl flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-transform" onClick={() => adjustAmount(500)}>+</button>
                  </div>
                </div>
                <Button 
                  className="bg-[#24a852] hover:bg-[#1d8b43] text-white font-bold h-[60px] px-8 rounded-xl shrink-0 text-lg shadow-lg transition-transform active:scale-95"
                  disabled={numericAmount < 90 || isPlacing}
                  onClick={handlePlaceBet}
                >
                  {isPlacing ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Pari'}
                </Button>
              </div>

              <div className="text-[11px] text-gray-400 mb-4 px-2 font-medium">90 F - 11 900 000 F</div>

              <div className="flex items-center gap-1.5 mb-5 px-1">
                <span className="text-gray-800 font-bold text-sm">Gains potentiels:</span>
                <span className="text-[#24a852] font-black text-sm">{potentialWin > 0 ? potentialWin.toLocaleString() : '0'} F</span>
              </div>

              <div className="flex justify-between items-center mb-5 px-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-50 text-[#24a852] rounded-full flex items-center justify-center font-bold text-xl">+</div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Solde</div>
                    <div className="font-bold text-sm text-gray-900">{balance.toLocaleString()} F</div>
                  </div>
                </div>
                <button onClick={() => navigate('/wallet')} className="text-blue-600 text-xs font-bold flex items-center gap-1 hover:underline active:opacity-70 transition-opacity">
                  Recharger le compte <ChevronRight className="w-3 h-3"/>
                </button>
              </div>

              <div className="pt-4 border-t border-gray-100 mb-2">
                <p className="font-bold text-sm text-gray-900 mb-3">Paris rapides</p>
                <div className="grid grid-cols-3 gap-3">
                  {[90, 1000, 2500].map((val) => (
                    <Button key={val} variant="outline" className="bg-[#ebf3fa] border-none text-[#2b7bce] hover:bg-[#dbe9f6] h-[50px] font-bold rounded-xl text-sm transition-transform active:scale-95" onClick={() => setQuickAmount(val)}>
                      {val.toLocaleString()} F
                    </Button>
                  ))}
                </div>
              </div>

            </div>
          )}
        </div>
      )}

      {/* DIALOGS POUR SAUVER/CHARGER LE COUPON */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        {/* ... (Garde tes Dialogs comme ils étaient) */}
      </Dialog>
      
      <Dialog open={isLoadDialogOpen} onOpenChange={setIsLoadDialogOpen}>
        {/* ... (Garde tes Dialogs comme ils étaient) */}
      </Dialog>
      
    </div>
  );
};

export default Coupon;