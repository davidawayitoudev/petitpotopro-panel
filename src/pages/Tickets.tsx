import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Ticket, CreditCard, CheckCircle2, Loader2, AlertTriangle, Plus, Minus, Download, CircleDashed, Goal, RefreshCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const Tickets = () => {
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'buy' | 'my-tickets'>('buy');
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketCount, setTicketCount] = useState(1);
  const [ticketType, setTicketType] = useState<'STANDARD' | 'VIP'>('STANDARD');
  const [purchasedTickets, setPurchasedTickets] = useState<any[]>([]);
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

  useEffect(() => {
    if (view === 'my-tickets' && user) {
      fetchMyTickets();
    }
  }, [view, user]);

  const fetchMyTickets = async () => {
    setLoadingTickets(true);
    try {
      const response = await api.get('/tickets');
      const allTickets = response.data?.data || response.data || [];
      const validTickets = allTickets.filter((t: any) => 
        (t.user === user?.id || t.user?.id === user?.id) && t.etat === 'VALIDE'
      );
      setMyTickets(validTickets);
    } catch (error) {
    } finally {
      setLoadingTickets(false);
    }
  };

  const TICKET_PRICES = {
    STANDARD: 150,
    VIP: 1000
  };
  const ticketPrice = TICKET_PRICES[ticketType]; 
  const totalPrice = ticketPrice * ticketCount;

  const downloadPDF = async (targetSelector = '.ticket-to-print') => {
    try {
      setLoading(true);
      const html2canvasModule = await import('html2canvas');
      const jsPDFModule = await import('jspdf');
      
      const html2canvas = html2canvasModule.default;
      const jsPDF = jsPDFModule.default || jsPDFModule.jsPDF;

      const pdf = new jsPDF('p', 'mm', 'a4');
      const ticketsElements = document.querySelectorAll(targetSelector);

      if (ticketsElements.length === 0) {
        toast({ title: "Erreur", description: "Aucun ticket trouvé à l'écran.", variant: "destructive" });
        return;
      }

      for (let i = 0; i < ticketsElements.length; i++) {
        const canvas = await html2canvas(ticketsElements[i] as HTMLElement, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      }

      const blob = pdf.output('blob');
      const file = new File([blob], 'Billets_Zemoz.pdf', { type: 'application/pdf' });
      
      // TENTATIVE 1: Le Menu de Partage Natif (Idéal pour les smartphones iOS/Android)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Mes Billets Zemoz',
            text: 'Voici mes billets pour le tournoi !'
          });
          toast({ title: "Succès", description: "Action terminée." });
          return;
        } catch (e) {
        }
      }

      // TENTATIVE 2: Fallback Classique (Téléchargement direct PC, ou affichage blob si l'iPhone refuse le partage)
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      if (isIOS) {
        const url = URL.createObjectURL(blob);
        window.location.href = url; 
      } else {
        pdf.save('Billets_Zemoz_PetitPoto.pdf');
      }
      toast({ title: "Succès", description: "Téléchargement terminé !" });
    } catch (err) {
      toast({ title: "Action requise", description: "Erreur de génération, réessayez.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();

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
      // On boucle pour créer chaque ticket UN PAR UN (séquentiel)
      // Cela évite les bugs de débit sur le wallet du backend
      const newTickets = [];
      
      for (let i = 0; i < ticketCount; i++) {
        const payload = {
          type: ticketType,
          duree: "SIMPLE",
          etat: "VALIDE",
          user: user.id, 
          amount: ticketPrice, 
          date: new Date().toISOString() 
        };
        const response = await api.post('/tickets', payload);
        newTickets.push(response.data);
      }

      setPurchasedTickets(newTickets);
      setStep('success');
      toast({ title: "Succès", description: "Vos tickets ont été générés !" });
      
    } catch (error: any) {
      toast({
        title: "Erreur de paiement",
        description: error.response?.data?.message || "Impossible de générer le ticket.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Composant visuel du ticket pour réutilisation
  const renderTicket = (ticket: any, idx: number, className: string) => (
    <div key={ticket.id || idx} className={`${className} w-full max-w-sm mx-auto bg-white rounded-[2rem] shadow-xl overflow-hidden relative border border-gray-100 mb-6`}>
      <CircleDashed className="absolute -top-10 -right-10 w-48 h-48 text-green-50 opacity-40 pointer-events-none" />
      <Goal className="absolute bottom-10 -left-10 w-32 h-32 text-green-50 opacity-40 pointer-events-none" />
      
      <div className="p-6 text-white text-center bg-gradient-to-br from-[#1a2c38] to-[#2c4a5c] relative z-10">
        <h3 className="font-black text-3xl uppercase tracking-widest italic">ZEMOZ</h3>
        <p className="text-green-400 text-xs font-bold uppercase tracking-widest mt-1">Petit Poto</p>
      </div>

      <div className="flex justify-between items-center -mt-3 relative z-20">
        <div className="w-6 h-6 bg-[#f0f2f5] rounded-full -ml-3 shadow-inner border border-gray-100"></div>
        <div className="flex-1 border-b-2 border-dashed border-gray-300 mx-2"></div>
        <div className="w-6 h-6 bg-[#f0f2f5] rounded-full -mr-3 shadow-inner border border-gray-100"></div>
      </div>

      <div className="p-6 relative z-10">
        <div className="flex justify-between items-center mb-6">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase block tracking-wider">Titulaire</span>
            <span className="font-black text-gray-900 leading-tight uppercase">{formData.firstname} {formData.lastname}</span>
          </div>
          <div className="text-right bg-green-50 px-3 py-1.5 rounded-xl border border-green-100">
            <span className="text-[10px] text-green-700 font-bold uppercase block tracking-wider">Type</span>
            <span className="font-black text-green-700">{ticket.type || 'STANDARD'}</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border-2 border-gray-100 shadow-sm relative">
          <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-green-500 rounded-tl-lg"></div>
          <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-green-500 rounded-tr-lg"></div>
          <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-green-500 rounded-bl-lg"></div>
          <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-green-500 rounded-br-lg"></div>
          
          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=1a2c38&data=${ticket.id}`} alt="QR Code Ticket" className="w-40 h-40 rounded-xl" crossOrigin="anonymous" />
          <span className="text-[10px] font-mono mt-4 text-gray-500 tracking-widest bg-gray-100 px-3 py-1 rounded-full font-bold">
            ID: {ticket.id?.split('-')[0].toUpperCase() || 'XXX'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-36 font-sans">
      <Header showBack title="Billetterie" subtitle=" tournoie Zemoz " />

      <main className="container mx-auto max-w-md px-4 mt-6 pb-12">
        
        {step === 'form' && user && (
          <Tabs value={view} onValueChange={(v: any) => setView(v)} className="w-full mb-6">
            <TabsList className="w-full flex h-12 bg-white rounded-xl shadow-sm border border-gray-100 p-1">
              <TabsTrigger value="buy" className="flex-1 font-bold text-xs rounded-lg data-[state=active]:bg-[#1a2c38] data-[state=active]:text-white">Acheter</TabsTrigger>
              <TabsTrigger value="my-tickets" className="flex-1 font-bold text-xs rounded-lg data-[state=active]:bg-[#1a2c38] data-[state=active]:text-white">Mes Billets</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {step === 'form' && view === 'buy' && (
          <div className="animate-in slide-in-from-right-4 duration-300">
            
            <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-t-[2rem] p-6 text-white shadow-lg relative overflow-hidden">
              <div className="absolute -right-4 -top-4 opacity-10">
                <Ticket className="w-32 h-32" />
              </div>
              <div className="relative z-10 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-green-200">Accès {ticketType}</span>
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

                  <div className="space-y-2 mt-4">
                    <Label className="text-xs font-bold text-gray-500 uppercase">Type de Ticket</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['STANDARD', 'VIP'] as const).map((type) => (
                        <Button key={type} type="button" variant={ticketType === type ? 'default' : 'outline'} onClick={() => setTicketType(type)} className={`font-bold rounded-xl ${ticketType === type ? 'bg-green-600 hover:bg-green-700 text-white border-none' : 'text-gray-600'}`}>
                          {type}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <Label className="text-sm font-bold text-gray-700">Nombre de tickets</Label>
                    <div className="flex items-center gap-4">
                      <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => setTicketCount(Math.max(1, ticketCount - 1))} disabled={loading}>
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="font-black text-lg w-4 text-center">{ticketCount}</span>
                      <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => setTicketCount(ticketCount + 1)} disabled={loading}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <Button type="submit" disabled={loading} className="w-full mt-6 bg-black hover:bg-gray-800 text-white rounded-2xl py-6 font-black text-lg flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95">
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CreditCard className="w-5 h-5" /> Payer {totalPrice} FCFA</>}
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}

        {step === 'success' && purchasedTickets.length > 0 && (
          <div className="animate-in zoom-in-95 duration-500 flex flex-col items-center w-full">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-black uppercase tracking-tighter text-center mb-6">Paiement Réussi</h2>

            <div className="w-full space-y-6">
              {purchasedTickets.map((ticket, idx) => renderTicket(ticket, idx, 'ticket-to-print'))}
            </div>

            <div className="flex gap-3 mt-8 w-full">
              <Button variant="outline" onClick={() => { setStep('form'); setView('my-tickets'); }} className="flex-1 font-bold rounded-xl h-14 border-gray-200">
                Fermer
              </Button>
              <Button onClick={() => downloadPDF('.ticket-to-print')} disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl h-14 shadow-lg flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /> Télécharger PDF</>}
              </Button>
            </div>
          </div>
        )}

        {step === 'form' && view === 'my-tickets' && (
          <div className="animate-in slide-in-from-left-4 duration-300 space-y-4">
            {loadingTickets ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-green-600" /></div>
            ) : myTickets.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
                <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-bold mb-4">Aucun ticket valide trouvé.</p>
                <Button onClick={() => setView('buy')} className="bg-green-600 text-white rounded-xl">Acheter un ticket</Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-green-50 p-4 rounded-2xl border border-green-100 shadow-sm">
                  <div>
                    <h3 className="font-bold text-green-900">Vos tickets valides</h3>
                    <p className="text-xs font-medium text-green-700">{myTickets.length} ticket(s) disponible(s)</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" onClick={fetchMyTickets} className="h-9 w-9 bg-white border-green-200 text-green-600 rounded-xl">
                       <RefreshCcw className={`w-4 h-4 ${loadingTickets ? 'animate-spin' : ''}`} />
                    </Button>
                    <Button onClick={() => downloadPDF('.ticket-history-item')} disabled={loading} size="sm" className="bg-green-600 hover:bg-green-700 text-white h-9 rounded-xl shadow-md">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-6">
                  {myTickets.map((ticket, idx) => renderTicket(ticket, idx, 'ticket-history-item'))}
                </div>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
};

export default Tickets;