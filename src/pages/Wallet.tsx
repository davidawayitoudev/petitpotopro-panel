import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Wallet as WalletIcon, Copy, MessageCircle, ArrowDownLeft, ArrowUpRight, History, ShieldCheck, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { useContactSettings } from "@/hooks/useContactSettings";
import Header from "@/components/Header";
import { useWallet } from "@/contexts/WalletContext"; 

interface Transaction {
  id: string;
  type: string;
  amount: number;
  created_at: string;
  match_id?: string;
  match?: {
    home_team: string;
    away_team: string;
  };
}

export default function Wallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { contactSettings, loading: contactLoading } = useContactSettings();
  
  const { balance, refreshWallet } = useWallet(); 
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchWalletData();
    }
  }, [user]);

  // const fetchWalletData = async () => {
  //   if (!user) {
  //     setTransactions([]);
  //     setLoading(false);
  //     return;
  //   }

  //   setLoading(true);
  //   try {
  //     await refreshWallet(); 
      
  //     // On essaie la route principale des transactions (ou une route spécifique à l'utilisateur si elle existe, ex: /transactions/user/${user.id})
  //     const txRes = await api.get('/transactions').catch(() => api.get('/transactions/search'));
      

  //     let txData = [];
  //     if (Array.isArray(txRes.data)) {
  //       txData = txRes.data;
  //     } else if (txRes.data && Array.isArray(txRes.data.data)) {
  //       txData = txRes.data.data;
  //     } else if (txRes.data && Array.isArray(txRes.data.transactions)) {
  //        txData = txRes.data.transactions;
  //     } else {
  //        txData = []; // On ne crashe pas, on met un tableau vide
  //     }
      
  //     setTransactions(txData.map((t: any) => ({
  //       id: t.id,
  //       type: t.type, 
  //       amount: t.amount,
  //       created_at: t.Created_At || t.createdAt || t.created_at || new Date().toISOString(),
  //     })).reverse()); // Reverse pour avoir les plus récents en haut

  //   } catch (error: any) {
  //     // On retire le toast rouge d'erreur pour la démo. 
  //     // Si la route n'existe pas, l'utilisateur verra simplement "Aucune transaction".
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const fetchWalletData = async () => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      await refreshWallet();
      
      // Récupérer toutes les transactions
      const txRes = await api.get('/transactions').catch(() => api.get('/transactions/search'));
      
      let txData = [];
      if (Array.isArray(txRes.data)) {
        txData = txRes.data;
      } else if (txRes.data && Array.isArray(txRes.data.data)) {
        txData = txRes.data.data;
      } else if (txRes.data && Array.isArray(txRes.data.transactions)) {
        txData = txRes.data.transactions;
      }
      
      // FILTRER : Ne garder que les transactions de l'utilisateur connecté
      const userTransactions = txData.filter((t: any) => {
        // Vérifier si la transaction a un objet user avec l'ID correspondant
        return t.user && t.user.id === user.id;
      });
      
      setTransactions(userTransactions.map((t: any) => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount) || 0, // Convertir en nombre
        created_at: t.createdAt || t.created_at || new Date().toISOString(),
        // Optionnel : garder d'autres infos utiles
        phone: t.phone,
        frais: t.frais,
        admin: t.admin
      })).reverse()); // Plus récent en premier

    } catch (error: any) {
      console.error('Erreur lors de la récupération des transactions:', error);
      // Optionnel : afficher un toast silencieux
    } finally {
      setLoading(false);
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'topup':
      case 'DEPOT':
      case 'win':
        return <ArrowDownLeft className="h-5 w-5" />; // L'argent rentre
      case 'withdrawal':
      case 'RETRAIT':
      case 'bet':
        return <ArrowUpRight className="h-5 w-5" />; // L'argent sort
      default:
        return <WalletIcon className="h-5 w-5" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'topup':
      case 'DEPOT':
      case 'win':
        return { bg: 'bg-green-50', text: 'text-green-600' };
      case 'withdrawal':
      case 'RETRAIT':
      case 'bet':
        return { bg: 'bg-red-50', text: 'text-red-600' };
      default:
        return { bg: 'bg-gray-50', text: 'text-gray-500' };
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case 'topup':
      case 'DEPOT': return 'Rechargement';
      case 'withdrawal':
      case 'RETRAIT': return 'Retrait';
      case 'bet': return 'Pari Placé';
      case 'win': return 'Ticket Gagnant';
      default: return type;
    }
  };

  const copyNumber = (number: string) => {
    navigator.clipboard.writeText(number);
    toast({
      title: "Numéro copié",
      description: `Le numéro ${number} a été copié dans le presse-papiers`,
      className: "bg-white border-green-500"
    });
  };

  const openWhatsAppSpecific = (number: string, actionType: 'DEPOT' | 'RETRAIT') => {
    const text = actionType === 'DEPOT' 
      ? 'Bonjour, je souhaite effectuer une RECHARGE sur mon compte Zemoz. Mon identifiant est : ' 
      : 'Bonjour, je souhaite effectuer un RETRAIT de mes gains Zemoz. Mon identifiant est : ';
    const message = encodeURIComponent(text + (user?.email || ''));
    // Ajout du préfixe 228 pour le Togo
    const whatsappUrl = `https://wa.me/228${number}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  if (contactLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-green-600 mb-4" />
        <p className="text-gray-500 font-medium">Chargement de votre portefeuille...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 font-sans animate-in fade-in duration-500">
      <Header showBack title="Mon Portefeuille" subtitle="Dépôts & Retraits" />
      
      <main className="p-4 max-w-md mx-auto space-y-6">
        
        {/* CARTE DE SOLDE PREMIUM */}
        <div className="bg-gradient-to-br from-primary to-primary-hover rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-green-500 opacity-10 rounded-full blur-3xl"></div>
          
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <span className="text-gray-300 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Compte Principal
              </span>
              <WalletIcon className="w-6 h-6 text-gray-400 opacity-50" />
            </div>
            
            <div>
              <p className="text-gray-400 text-sm mb-1">Solde Disponible</p>
              <div className="flex items-baseline gap-2">
                <h1 className="text-5xl font-black tracking-tighter">{balance.toLocaleString()}</h1>
                <span className="text-xl text-green-400 font-bold">F</span>
              </div>
            </div>
          </div>
        </div>

        {/* BOUTONS D'ACTIONS RAPIDES */}
        <div className="grid grid-cols-2 gap-3">
          {/* DIALOG DEPOT */}
          <Dialog>
            <DialogTrigger asChild>
              <button className="flex flex-col items-center justify-center gap-2 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-green-200 hover:bg-green-50 transition-all group">
                <div className="bg-green-100 p-3 rounded-full text-green-600 group-hover:scale-110 transition-transform">
                  <ArrowDownLeft className="w-6 h-6" />
                </div>
                <span className="font-bold text-gray-800 text-sm">Recharger</span>
              </button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl w-[90%] max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-xl font-black text-center">Faire un dépôt</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="bg-gray-50 p-4 rounded-2xl text-center text-sm text-gray-600">
                  <p className="mb-3">Pour des raisons de sécurité, les recharges se font via notre service client WhatsApp sur l'un de ces numéros :</p>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                       <span className="font-bold text-gray-900 tracking-wider">97 49 50 50</span>
                       <Button size="icon" variant="ghost" onClick={() => copyNumber('97495050')} className="h-8 w-8 text-gray-500 hover:text-green-600"><Copy className="w-4 h-4" /></Button>
                    </div>
                    <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                       <span className="font-bold text-gray-900 tracking-wider">70 12 88 88</span>
                       <Button size="icon" variant="ghost" onClick={() => copyNumber('70128888')} className="h-8 w-8 text-gray-500 hover:text-green-600"><Copy className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Button onClick={() => openWhatsAppSpecific('97495050', 'DEPOT')} className="w-full h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    WhatsApp (97 49 50 50)
                  </Button>
                  <Button onClick={() => openWhatsAppSpecific('70128888', 'DEPOT')} className="w-full h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    WhatsApp (70 12 88 88)
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* DIALOG RETRAIT */}
          <Dialog>
            <DialogTrigger asChild>
              <button className="flex flex-col items-center justify-center gap-2 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-red-200 hover:bg-red-50 transition-all group">
                <div className="bg-red-100 p-3 rounded-full text-red-600 group-hover:scale-110 transition-transform">
                  <ArrowUpRight className="w-6 h-6" />
                </div>
                <span className="font-bold text-gray-800 text-sm">Retirer</span>
              </button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl w-[90%] max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-xl font-black text-center">Retirer mes gains</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="bg-gray-50 p-4 rounded-2xl text-center text-sm text-gray-600">
                  <p className="mb-3">Félicitations ! 🎉 Pour retirer votre argent, contactez notre équipe sur l'un de ces numéros :</p>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                       <span className="font-bold text-gray-900 tracking-wider">97 49 50 50</span>
                       <Button size="icon" variant="ghost" onClick={() => copyNumber('97495050')} className="h-8 w-8 text-gray-500 hover:text-green-600"><Copy className="w-4 h-4" /></Button>
                    </div>
                    <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                       <span className="font-bold text-gray-900 tracking-wider">70 12 88 88</span>
                       <Button size="icon" variant="ghost" onClick={() => copyNumber('70128888')} className="h-8 w-8 text-gray-500 hover:text-green-600"><Copy className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Button onClick={() => openWhatsAppSpecific('97495050', 'RETRAIT')} className="w-full h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    WhatsApp (97 49 50 50)
                  </Button>
                  <Button onClick={() => openWhatsAppSpecific('70128888', 'RETRAIT')} className="w-full h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    WhatsApp (70 12 88 88)
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* HISTORIQUE DES TRANSACTIONS */}
        <div>
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <History className="w-5 h-5 text-gray-400" /> Historique
            </h2>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">5 Dernières</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 bg-white rounded-2xl animate-pulse shadow-sm" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-[2rem] shadow-sm border border-dashed border-gray-200">
              <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                <WalletIcon className="h-6 w-6 text-gray-300" />
              </div>
              <p className="font-bold text-gray-600">Aucune transaction</p>
              <p className="text-xs text-gray-400 mt-1">Vos dépôts et retraits apparaîtront ici.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.slice(0, 5).map((transaction) => {
                const colors = getTransactionColor(transaction.type);
                const isPositive = ['topup', 'DEPOT', 'win'].includes(transaction.type);

                return (
                  <Card key={transaction.id} className="border-none shadow-sm rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${colors.bg} ${colors.text}`}>
                          {getTransactionIcon(transaction.type)}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">
                            {getTransactionLabel(transaction.type)}
                          </p>
                          <p className="text-[11px] font-medium text-gray-400 mt-0.5">
                            {format(new Date(transaction.created_at), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-black text-base ${colors.text}`}>
                          {isPositive ? '+' : '-'}{transaction.amount.toLocaleString()} F
                        </p>
                        <Badge variant="outline" className="mt-1 text-[9px] bg-gray-50 text-gray-500 border-none font-bold uppercase tracking-widest">
                          Succès
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}