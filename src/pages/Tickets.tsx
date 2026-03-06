import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Ticket, CreditCard, CheckCircle2, MapPin, CalendarDays, Loader2, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const Tickets = () => {
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [purchasedTicket, setPurchasedTicket] = useState<any>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    phone: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstname: user.firstname || '',
        lastname: user.lastname || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const ticketPrice = 150; 

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();

    // SÉCURITÉ : L'API exige un "user" (ID), donc on bloque si non connecté
    if (!user || !user.id) {
      toast({
        title: "Connexion requise",
        description: "Vous devez être connecté pour acheter un ticket.",
        variant: "destructive"
      });
      navigate('/auth');
      return;
    }

    setLoading(true);

    try {
      
      const payload = {
        type: "STANDARD",
        duree: "SIMPLE",
        etat: "VALIDE",
        user: user.id, 
        amount: ticketPrice, 
        date: new Date().toISOString() 
      };

      const response = await api.post('/tickets', payload);

      setPurchasedTicket(response.data);
      setStep('success');
      toast({ title: "Succès", description: "Votre ticket a été généré !" });
      
    } catch (error: any) {
      console.error(error.response?.data);
      toast({
        title: "Erreur de paiement",
        description: error.response?.data?.message || "Impossible de générer le ticket.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-24 font-sans">
      <Header showBack title="Billetterie" subtitle=" tournoie Zemoz " />

      <main className="container mx-auto max-w-md px-4 mt-6">
        
        {step === 'form' && (
          <div className="animate-in slide-in-from-right-4 duration-300">
            
            <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-t-[2rem] p-6 text-white shadow-lg relative overflow-hidden">
              <div className="absolute -right-4 -top-4 opacity-10">
                <Ticket className="w-32 h-32" />
              </div>
              <div className="relative z-10 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-green-200">Accès Unique</span>
                  <h3 className="font-black text-2xl uppercase italic">Pass Zemoz</h3>
                </div>
                <div className="text-3xl font-black bg-white text-green-700 px-3 py-1 rounded-xl shadow-inner">
                  {ticketPrice} F
                </div>
              </div>
            </div>

            <div className="bg-white rounded-b-[2rem] p-6 shadow-xl mb-6">
              {!user ? (
                <div className="text-center py-6">
                  <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                  <h3 className="font-bold text-gray-800 mb-2">Connexion requise</h3>
                  <p className="text-sm text-gray-500 mb-6">Vous devez avoir un compte pour pouvoir générer et lier un ticket d'accès.</p>
                  <Button onClick={() => navigate('/auth')} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl py-6">
                    Se connecter
                  </Button>
                </div>
              ) : (
                <form onSubmit={handlePurchase} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-bold text-gray-500 uppercase">Prénom</Label>
                      <Input readOnly className="bg-gray-100 rounded-xl cursor-not-allowed" value={formData.firstname} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-bold text-gray-500 uppercase">Nom</Label>
                      <Input readOnly className="bg-gray-100 rounded-xl cursor-not-allowed" value={formData.lastname} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-gray-500 uppercase">Numéro (Mobile Money) *</Label>
                    <Input required type="tel" placeholder="+228..." className="bg-gray-50 rounded-xl" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                  </div>

                  <Button type="submit" disabled={loading} className="w-full mt-6 bg-black hover:bg-gray-800 text-white rounded-2xl py-6 font-black text-lg flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95">
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CreditCard className="w-5 h-5" /> Payer {ticketPrice} FCFA</>}
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}

        {step === 'success' && purchasedTicket && (
          <div className="animate-in zoom-in-95 duration-500 flex flex-col items-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-black uppercase tracking-tighter text-center mb-6">Paiement Réussi</h2>

            <div className="w-full bg-white rounded-[2rem] shadow-2xl overflow-hidden relative border border-gray-100">
              <div className="p-6 text-white text-center bg-gradient-to-br from-green-600 to-green-800">
                <h3 className="font-black text-2xl uppercase tracking-widest italic">PASS ZEMOZ</h3>
                <p className="text-green-100 text-xs font-bold uppercase tracking-widest mt-1">
                  Ticket {purchasedTicket.type || 'STANDARD'}
                </p>
              </div>

              <div className="flex justify-between items-center px-[-10px] -mt-3 relative z-10">
                <div className="w-6 h-6 bg-[#f0f2f5] rounded-full -ml-3 shadow-inner"></div>
                <div className="flex-1 border-b-2 border-dashed border-gray-200 mx-2"></div>
                <div className="w-6 h-6 bg-[#f0f2f5] rounded-full -mr-3 shadow-inner"></div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase block">Titulaire</span>
                    <span className="font-bold text-gray-800 leading-tight">{formData.firstname} {formData.lastname}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 font-bold uppercase block">Montant</span>
                    <span className="font-black text-green-600">{purchasedTicket.amount || ticketPrice} FCFA</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase block flex items-center gap-1"><CalendarDays className="w-3 h-3"/> Validité</span>
                    <span className="font-bold text-gray-800 text-sm capitalize">{purchasedTicket.duree || 'Simple'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 font-bold uppercase block flex items-center justify-end gap-1"><MapPin className="w-3 h-3"/> Accès</span>
                    <span className="font-bold text-gray-800 text-sm">Zone Standard</span>
                  </div>
                </div>

                {/* VRAI QR CODE SCANNABLE */}
                <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  {/* On génère l'image depuis l'API QRServer en utilisant l'ID du ticket */}
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${purchasedTicket.id}`} 
                    alt="QR Code Ticket" 
                    className="w-32 h-32 rounded-lg"
                  />
                  <span className="text-[10px] font-mono mt-3 text-gray-500 tracking-widest bg-gray-200 px-2 py-1 rounded">
                    ID: {purchasedTicket.id?.split('-')[0].toUpperCase() || 'XXX'}
                  </span>
                </div>
              </div>
            </div>

            <Button onClick={() => navigate('/')} className="mt-8 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl px-8 shadow-sm">
              Retour à l'accueil
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Tickets;