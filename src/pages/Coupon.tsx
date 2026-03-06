import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useComboBet } from '@/contexts/ComboBetContext';
import { useWallet } from '@/contexts/WalletContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Trash2, MoreVertical, ChevronDown, Plus, Minus, Trophy, ArrowRight,
  Save, Download, Copy, Loader2
} from 'lucide-react';
import Header from '@/components/Header';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
// import { supabase } from '@/integrations/supabase/client';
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

  const totalOdds = getTotalOdds();
  const numericAmount = parseInt(amount.replace(/\D/g, '')) || 0;
  const potentialWin = getPotentialWin(numericAmount);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value);
  };

  const adjustAmount = (delta: number) => {
    const newAmount = Math.max(0, numericAmount + delta);
    setAmount(newAmount.toString());
  };

  const setQuickAmount = (val: number) => {
    setAmount(val.toString());
  };

  const handlePlaceBet = async () => {
    if (numericAmount < 90) return;
    setIsPlacing(true);
    const success = await placeComboBet(numericAmount);
    if (success) {
      setAmount('');
      navigate('/paris');
    }
    setIsPlacing(false);
  };

  const handleSaveCoupon = async () => {
    if (selections.length === 0) {
      toast({ title: "Coupon vide", description: "Ajoutez des sélections pour enregistrer.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    toast({ title: "Fonctionnalité désactivée", description: "L'enregistrement de coupon est en cours de maintenance.", variant: "default" });
    setIsSaving(false);
    // try {
    //   const { data, error } = await supabase.rpc('save_coupon', { p_selections: selections });
    //   if (error) throw error;
    //   setCouponCode(data);
    //   setIsSaveDialogOpen(true);
    // } catch (error: any) {
    //   toast({ title: "Erreur", description: error.message || "Impossible d'enregistrer le coupon.", variant: "destructive" });
    // } finally {
    //   setIsSaving(false);
    // }
  };

  const handleLoadCoupon = async () => {
    if (loadCodeInput.trim().length === 0) {
      toast({ title: "Code invalide", description: "Veuillez entrer un code.", variant: "destructive" });
      return;
    }
    setIsLoadingCoupon(true);
    toast({ title: "Fonctionnalité désactivée", description: "Le chargement de coupon est en cours de maintenance.", variant: "default" });
    setIsLoadingCoupon(false);
    // try {
    //   const { data, error } = await supabase.rpc('load_coupon', { p_code: loadCodeInput.trim().toUpperCase() });
    //   if (error) throw error;

    //   if (data) {
    //     loadSelections(data);
    //     toast({ title: "Coupon chargé", description: "Les sélections ont été ajoutées à votre coupon." });
    //     setIsLoadDialogOpen(false);
    //     setLoadCodeInput('');
    //   } else {
    //     toast({ title: "Coupon introuvable", description: "Le code est invalide ou a expiré.", variant: "destructive" });
    //   }
    // } catch (error: any) {
    //   toast({ title: "Erreur", description: error.message || "Impossible de charger le coupon.", variant: "destructive" });
    // } finally {
    //   setIsLoadingCoupon(false);
    // }
  };

  const copyCodeToClipboard = () => {
    if (!couponCode) return;
    navigator.clipboard.writeText(couponCode);
    toast({ title: "Copié !", description: "Le code du coupon a été copié." });
  };

  const getPredictionLabel = (prediction: string) => {
    switch (prediction) {
      case '1': return 'V1';
      case 'X': return 'Nul';
      case '2': return 'V2';
      default: return prediction;
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans animate-in fade-in duration-500">
      <Header />
      
      <div className="container mx-auto px-4 py-4 max-w-md">
        {/* Header du Coupon */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900">
              {selections.length > 1 ? 'Pari Combiné' : 'Pari Simple'}
            </h1>
            <ChevronDown className="w-5 h-5 text-gray-500" />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-red-500" onClick={clearSelections}>
              <Trash2 className="w-5 h-5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-gray-400">
                  {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <MoreVertical className="w-5 h-5" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleSaveCoupon} disabled={selections.length === 0 || isSaving}>
                  <Save className="mr-2 h-4 w-4" />
                  <span>Enregistrer le coupon</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsLoadDialogOpen(true)}>
                  <Download className="mr-2 h-4 w-4" />
                  <span>Charger un coupon</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {selections.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-gray-900 font-bold mb-2">Votre coupon est vide</h3>
            <p className="text-gray-500 text-sm mb-6">Ajoutez des matchs pour commencer à parier</p>
            <Button onClick={() => navigate('/')} className="bg-green-600 hover:bg-green-700 text-white rounded-xl">
              Voir les matchs
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Liste des Matchs */}
            <div className="space-y-3">
              {selections.map((selection) => (
                <Card key={selection.id} className="border-none shadow-sm rounded-2xl overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <div className="bg-gray-100 p-1.5 rounded-full">
                          <Trophy className="w-3 h-3 text-gray-500" />
                        </div>
                        <span className="text-xs font-bold text-gray-500 uppercase">
                          {selection.status === 'live' ? 'En direct' : 'Football'}
                        </span>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 -mr-2 -mt-2 text-gray-300 hover:text-red-500"
                        onClick={() => removeSelectionById(selection.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="flex flex-col items-center gap-1">
                          <TeamAvatar
                            logoUrl={selection.homeTeamLogo}
                            name={selection.homeTeam}
                            gradient="from-primary to-primary-hover"
                            className="border-2 border-white shadow-sm"
                          />
                          <span className="text-[10px] font-bold text-gray-900 text-center max-w-[60px] truncate">
                            {selection.homeTeam}
                          </span>
                        </div>
                        
                        <div className="text-center px-2">
                          <span className="text-xs font-bold text-gray-400">VS</span>
                          {(selection.homeScore !== undefined && selection.awayScore !== undefined) && (
                            <div className="text-sm font-bold text-gray-900">
                              {selection.homeScore} - {selection.awayScore}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-center gap-1">
                          <TeamAvatar
                            logoUrl={selection.awayTeamLogo}
                            name={selection.awayTeam}
                            gradient="from-secondary to-accent"
                            className="border-2 border-white shadow-sm"
                          />
                          <span className="text-[10px] font-bold text-gray-900 text-center max-w-[60px] truncate">
                            {selection.awayTeam}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center bg-gray-50 rounded-xl p-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-0.5">Résultat du match (1X2)</p>
                        <p className="font-bold text-gray-900">{getPredictionLabel(selection.prediction)}</p>
                      </div>
                      <span className="text-xl font-black text-green-600">{selection.odds}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Résumé Cote */}
            <div className="flex justify-between items-center px-2">
              <span className="text-gray-500 font-medium">Cote totale</span>
              <span className="text-2xl font-black text-gray-900">{totalOdds.toFixed(2)}</span>
            </div>

            {/* Zone de Mise */}
            <div className="bg-white p-5 rounded-3xl shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-12 w-12 rounded-xl border-gray-200"
                  onClick={() => adjustAmount(-100)}
                >
                  <Minus className="w-5 h-5 text-gray-600" />
                </Button>
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    value={amount ? parseInt(amount).toLocaleString() : ''}
                    onChange={handleAmountChange}
                    placeholder="Saisissez la mise"
                    className="h-12 text-center text-lg font-bold border-gray-200 rounded-xl focus-visible:ring-green-500"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">F</span>
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-12 w-12 rounded-xl border-gray-200"
                  onClick={() => adjustAmount(100)}
                >
                  <Plus className="w-5 h-5 text-gray-600" />
                </Button>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500">Solde <span className="font-bold text-gray-900">{balance.toLocaleString()} F</span></span>
                <button onClick={() => navigate('/wallet')} className="text-green-600 font-bold hover:underline">
                  Recharger le compte
                </button>
              </div>

              <div className="text-center text-[10px] text-gray-400 font-medium">
                Limites : 90 F - 4 890 000 F
              </div>

              {/* Paris Rapides */}
              <div className="grid grid-cols-3 gap-3">
                {[90, 1000, 2500].map((val) => (
                  <Button
                    key={val}
                    variant="outline"
                    className="bg-blue-50 border-blue-100 text-blue-600 hover:bg-blue-100 hover:text-blue-700 font-bold rounded-xl"
                    onClick={() => setQuickAmount(val)}
                  >
                    {val.toLocaleString()} F
                  </Button>
                ))}
              </div>
            </div>

            {/* Gain Potentiel & Action */}
            <div className="space-y-3 pb-4">
              {numericAmount > 0 && (
                <div className="flex justify-between items-center px-4 py-3 bg-green-50 rounded-2xl border border-green-100">
                  <span className="text-green-800 font-medium">Gain Potentiel</span>
                  <span className="text-xl font-black text-green-700">{potentialWin.toLocaleString()} F</span>
                </div>
              )}
              
              <Button 
                className={`w-full h-14 text-lg font-bold rounded-2xl shadow-lg transition-all ${
                  numericAmount >= 90 
                    ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-200' 
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
                disabled={numericAmount < 90 || isPlacing}
                onClick={handlePlaceBet}
              >
                {isPlacing ? 'Validation...' : 'Parier'}
                {!isPlacing && <ArrowRight className="w-5 h-5 ml-2" />}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Dialog pour charger un coupon */}
      <Dialog open={isLoadDialogOpen} onOpenChange={setIsLoadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Charger un coupon</DialogTitle>
            <DialogDescription>
              Entrez le code à 4 caractères pour charger les sélections d'un ami.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={loadCodeInput}
              onChange={(e) => setLoadCodeInput(e.target.value)}
              placeholder="CODE"
              maxLength={4}
              className="text-center text-2xl font-bold tracking-[0.5em] uppercase"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLoadDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleLoadCoupon} disabled={isLoadingCoupon}>
              {isLoadingCoupon && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Charger
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour afficher le code sauvegardé */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Coupon enregistré !</DialogTitle>
            <DialogDescription>
              Partagez ce code avec vos amis. Il est valable 24 heures.
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 text-center">
            <div className="text-4xl font-black tracking-[0.5em] bg-muted p-4 rounded-lg inline-block">{couponCode}</div>
          </div>
          <DialogFooter>
            <Button onClick={copyCodeToClipboard} className="w-full"><Copy className="mr-2 h-4 w-4" />Copier le code</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Coupon;
