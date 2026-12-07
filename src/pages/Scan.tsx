import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, RefreshCcw, Download, CheckCircle2, 
  XCircle, LogOut, AlertTriangle, ScanLine, 
  Database, Ticket, Users 
} from 'lucide-react';
import Dexie, { Table } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { Scanner } from '@yudiel/react-qr-scanner';
import { useSearchParams, useNavigate } from 'react-router-dom';
import ReactGA from 'react-ga4';
import { getSessionGeneration, isCurrentSession, SESSION_CLEARED_EVENT } from '@/session/session';
import { registerSessionCleanup } from '@/session/storeResetRegistry';

// ============================================================================
// 1. CONFIGURATION DE LA BASE DE DONNÉES LOCALE (DEXIE)
// ============================================================================
export interface LocalTicket {
  id: string;
  etat: string; // 'VALIDE', 'UTILISE', 'SORTI'
  type: string;
  duree: string;
  ownerName: string;
  synced: string; // 'true' ou 'false' (Dexie gère mieux les strings/nombres pour les index simples)
  lastScanDate?: string;
}

class TicketDatabase extends Dexie {
  tickets!: Table<LocalTicket>;

  constructor() {
    super('ZemozScannerDB');
    this.version(1).stores({
      tickets: 'id, etat, synced'
    });
  }
}

const db = new TicketDatabase();
registerSessionCleanup(async () => {
  await db.tickets.clear();
});

// ============================================================================
// 2. COMPOSANT PRINCIPAL SCAN
// ============================================================================
const Scan = () => {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const [scanResult, setScanResult] = useState<{ 
    ticket: LocalTicket | null, 
    status: 'success' | 'error' | 'warning', 
    message: string 
  } | null>(null);

  // Vérification du jeton d'accès journalier
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const resetScanner = () => {
      setIsAuthorized(false);
      setScanResult(null);
      setIsScanning(false);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, resetScanner);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, resetScanner);
  }, []);

  // Statistiques en temps réel de la DB locale
  const stats = useLiveQuery(async () => {
    const total = await db.tickets.count();
    const utilises = await db.tickets.where('etat').equals('UTILISE').count();
    const sortis = await db.tickets.where('etat').equals('SORTI').count();
    const pendingSync = await db.tickets.where('synced').equals('false').count();
    return { total, utilises, sortis, pendingSync };
  }, []);

  // Vérifier si le token dans l'URL correspond à celui d'aujourd'hui
  useEffect(() => {
    const tokenInUrl = searchParams.get('token');
    const expectedToken = btoa('zemoz-scan-' + new Date().toISOString().split('T')[0]);
    const today = new Date().toISOString().split('T')[0];

    if (tokenInUrl === expectedToken) {
      // 1. Jeton valide dans l'URL : on autorise, on sauvegarde en session, et on nettoie l'URL
      setIsAuthorized(true);
      sessionStorage.setItem('scan_authorized_date', today);
      navigate('/scan', { replace: true }); // Fait disparaître le ?token=...
    } else {
      // 2. Pas de jeton dans l'URL : on vérifie si l'agent a déjà été autorisé aujourd'hui
      const authorizedDate = sessionStorage.getItem('scan_authorized_date');
      if (authorizedDate === today) {
        setIsAuthorized(true);
      }
    }
  }, [searchParams, navigate]);

  // --------------------------------------------------------------------------
  // ACTIONS RESEAU & SYNCHRONISATION
  // --------------------------------------------------------------------------
  const downloadTickets = async () => {
    const requestGeneration = getSessionGeneration();
    setIsDownloading(true);
    try {
      // Récupération de tous les tickets depuis l'API
      const response = await api.get('/tickets');
      if (!isCurrentSession(requestGeneration)) return;
      const apiTickets = response.data?.data || response.data || [];
      
      const localTickets: LocalTicket[] = apiTickets.map((t: any) => ({
        id: t.id,
        etat: t.etat || 'VALIDE',
        type: t.type || 'STANDARD',
        duree: t.duree || 'SIMPLE',
        ownerName: t.user ? `${t.user.firstname || ''} ${t.user.lastname || ''}`.trim() : 'Inconnu',
        synced: 'true',
        lastScanDate: t.updatedAt ? new Date(t.updatedAt).toISOString().split('T')[0] : undefined
      }));

      // On sauvegarde dans Dexie de façon sécurisée
      await db.transaction('rw', db.tickets, async () => {
        const unsynced = await db.tickets.where('synced').equals('false').toArray();
        const existingTickets = await db.tickets.toArray();
        const existingMap = new Map(existingTickets.map(t => [t.id, t]));

        const mergedTickets = localTickets.map(t => ({
          ...t,
          lastScanDate: existingMap.get(t.id)?.lastScanDate || t.lastScanDate
        }));

        await db.tickets.clear();
        await db.tickets.bulkPut(mergedTickets);
        
        // Ne pas écraser les tickets modifiés localement non encore synchronisés
        if (unsynced.length > 0) {
            await db.tickets.bulkPut(unsynced); 
        }
      });

      if (localTickets.length === 0) {
        toast({ title: "Mise à jour", description: "Aucun ticket n'est disponible sur le serveur." });
      } else {
        toast({ title: "Base téléchargée", description: `${localTickets.length} ticket(s) téléchargé(s) avec succès pour le mode hors ligne.` });
      }
    } catch (error) {
      toast({ title: "Erreur réseau", description: "Impossible de récupérer les tickets.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  const syncTickets = async () => {
    const requestGeneration = getSessionGeneration();
    setIsSyncing(true);
    try {
      const unsyncedTickets = await db.tickets.where('synced').equals('false').toArray();
      if (!isCurrentSession(requestGeneration)) return;
      
      if (unsyncedTickets.length === 0) {
        toast({ title: "À jour", description: "Aucune modification locale à synchroniser." });
        setIsSyncing(false);
        return;
      }

      let successCount = 0;
      for (const t of unsyncedTickets) {
        if (!isCurrentSession(requestGeneration)) return;
        try {
          // Met à jour l'état du ticket sur le serveur
          await api.patch(`/tickets/${t.id}`, { etat: t.etat });
          if (!isCurrentSession(requestGeneration)) return;
          await db.tickets.update(t.id, { synced: 'true' });
          successCount++;
        } catch (e) {
          console.error("Erreur sync ticket", t.id);
        }
      }

      toast({ title: "Synchronisation terminée", description: `${successCount}/${unsyncedTickets.length} tickets mis à jour sur le serveur.` });
    } catch (error) {
      toast({ title: "Erreur", description: "Échec de la synchronisation vers le serveur.", variant: "destructive" });
    } finally {
      setIsSyncing(false);
    }
  };

  // --------------------------------------------------------------------------
  // GESTION DU SCAN
  // --------------------------------------------------------------------------
  const handleScan = async (scannedId: string) => {
    if (!scannedId) return;
    const requestGeneration = getSessionGeneration();
    
    // On met en pause le scanner pour afficher le résultat
    setIsScanning(false);
    
    try {
      const ticket = await db.tickets.get(scannedId);
      if (!isCurrentSession(requestGeneration)) return;

      if (!ticket) {
        // 📊 Envoi de l'événement Fraude à Google Analytics
        ReactGA.event({
          category: "Sécurité_Admin",
          action: "Tentative_Fraude_Scan",
          label: `Faux ID scanné: ${scannedId}`
        });
        setScanResult({ ticket: null, status: 'error', message: "TICKET INTROUVABLE. Fraude suspectée ou base non à jour." });
        return;
      }

      const today = new Date().toISOString().split('T')[0];

      // LOGIQUE METIER ZEMOZ
      if (ticket.etat === 'VALIDE') {
        // Premier scan : Le gars rentre
        if (!isCurrentSession(requestGeneration)) return;
        await db.tickets.update(ticket.id, { etat: 'UTILISE', synced: 'false', lastScanDate: today });
        ticket.etat = 'UTILISE';
        ticket.lastScanDate = today;
        setScanResult({ ticket, status: 'success', message: "ENTRÉE AUTORISÉE. Bon match !" });
        
      } else if (ticket.etat === 'UTILISE' || ticket.etat === 'SORTI') {
        // GESTION DE L'EXPIRATION DES TICKETS SIMPLES
        if (ticket.duree === 'SIMPLE' && ticket.lastScanDate && ticket.lastScanDate !== today) {
          // 📊 Envoi de l'événement Expiré à Google Analytics
          ReactGA.event({
            category: "Sécurité_Admin",
            action: "Ticket_Expire_Scan",
            label: `ID: ${ticket.id}`
          });
          setScanResult({ ticket, status: 'error', message: `TICKET EXPIRÉ. Utilisé le ${ticket.lastScanDate.split('-').reverse().join('/')}.` });
          return;
        }

        if (ticket.etat === 'UTILISE') {
          setScanResult({ ticket, status: 'warning', message: "DÉJÀ SCANNÉ. Oubli de scan à la sortie ?" });
        } else if (ticket.etat === 'SORTI') {
          if (!isCurrentSession(requestGeneration)) return;
          await db.tickets.update(ticket.id, { etat: 'UTILISE', synced: 'false', lastScanDate: today });
          ticket.etat = 'UTILISE';
          ticket.lastScanDate = today;
          setScanResult({ ticket, status: 'success', message: "RE-ENTRÉE AUTORISÉE." });
        }
      }
    } catch (err) {
      setScanResult({ ticket: null, status: 'error', message: "Erreur lors de la lecture du ticket." });
    }
  };

  // L'agent de sécurité clique ici si la personne sort
  const markAsExit = async () => {
    if (scanResult?.ticket) {
      const requestGeneration = getSessionGeneration();
      const today = new Date().toISOString().split('T')[0];
      await db.tickets.update(scanResult.ticket.id, { etat: 'SORTI', synced: 'false', lastScanDate: today });
      if (!isCurrentSession(requestGeneration)) return;
      setScanResult({ 
        ticket: { ...scanResult.ticket, etat: 'SORTI', lastScanDate: today }, 
        status: 'success', 
        message: "SORTIE ENREGISTRÉE. Le ticket est réactivé pour aujourd'hui." 
      });
    }
  };

  // Si la personne a oublié de scanner en sortant et revient
  const forceEntry = async () => {
    if (scanResult?.ticket) {
      const requestGeneration = getSessionGeneration();
      const today = new Date().toISOString().split('T')[0];
      await db.tickets.update(scanResult.ticket.id, { etat: 'UTILISE', synced: 'false', lastScanDate: today });
      if (!isCurrentSession(requestGeneration)) return;
      setScanResult({ 
        ticket: { ...scanResult.ticket, etat: 'UTILISE', lastScanDate: today }, 
        status: 'success', 
        message: "RE-ENTRÉE FORCÉE. La personne est à nouveau à l'intérieur." 
      });
    }
  };

  const resetScan = () => {
    setScanResult(null);
    setIsScanning(true);
  };

  // Si le gars n'a pas le bon lien (ou que c'est le lien d'hier), on le recale !
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center font-sans">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-4 animate-bounce" />
        <h1 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-tight">Accès Refusé</h1>
        <p className="text-gray-500 font-medium max-w-sm">Le lien de scan est invalide ou a expiré. Ce lien change tous les jours pour des raisons de sécurité. Veuillez demander le nouveau lien à l'administrateur.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 font-sans animate-in fade-in duration-500">
      <Header title="Contrôle d'Accès" subtitle="Scan & Hors-ligne" />

      <main className="container mx-auto px-4 py-6 max-w-md space-y-6">
        
        {/* STATS & ACTIONS HORS-LIGNE */}
        <div className="bg-gradient-to-br from-primary to-primary-hover rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
          
          <div className="flex justify-between items-start mb-6 relative z-10">
            <div>
              <span className="text-gray-300 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 mb-1">
                <Database className="w-3 h-3 text-blue-400" /> Mode Local
              </span>
              <h2 className="text-2xl font-black">{stats?.total || 0} Tickets</h2>
            </div>
            <div className="flex gap-2">
              <Button 
                size="icon" 
                variant="ghost" 
                onClick={downloadTickets} 
                disabled={isDownloading}
                className="bg-white/10 hover:bg-white/20 rounded-xl h-10 w-10 text-white"
              >
                <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
              </Button>
              <Button 
                size="icon" 
                variant="ghost" 
                onClick={syncTickets} 
                disabled={isSyncing || stats?.pendingSync === 0}
                className="bg-white/10 hover:bg-white/20 rounded-xl h-10 w-10 text-white relative"
              >
                <RefreshCcw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                {(stats?.pendingSync || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border border-primary"></span>
                  </span>
                )}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10 relative z-10">
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1"><Users className="w-3 h-3" /> À l'intérieur</p>
              <p className="font-black text-lg text-green-400">{stats?.utilises || 0}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1"><LogOut className="w-3 h-3" /> Sortis</p>
              <p className="font-black text-lg text-orange-400">{stats?.sortis || 0}</p>
            </div>
          </div>
        </div>

        {/* ZONE DE SCAN */}
      <div className="bg-white rounded-[2rem] p-4 shadow-sm border border-gray-100 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden mb-8">
          
            <div className="w-full space-y-4">
              <div className="text-center">
                <h3 className="font-black text-gray-900 flex items-center justify-center gap-2">
                  <ScanLine className="w-5 h-5 text-blue-600" /> Scannez le QR Code
                </h3>
                <p className="text-xs text-gray-500 mt-1">Placez le ticket dans le cadre.</p>
              </div>
              
            <div className="rounded-2xl overflow-hidden shadow-inner bg-black w-full aspect-square relative border-4 border-gray-50 flex items-center justify-center">
              {cameraError ? (
                <div className="text-center p-6 text-white">
                  <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-2" />
                  <p className="font-bold text-sm">Caméra indisponible</p>
                  <p className="text-xs text-gray-400 mt-1">{cameraError}</p>
                  <Button onClick={() => setCameraError(null)} variant="outline" size="sm" className="mt-4 text-black">Réessayer</Button>
                </div>
              ) : isScanning ? (
                <>
                <Scanner 
                  onScan={(result) => {
                    if (result && result.length > 0) {
                      handleScan(result[0].rawValue);
                    }
                  }}
                    onError={(e: any) => {
                      console.error("Scan error", e);
                      if (e?.name === "NotAllowedError" || e?.message?.includes("Permission")) {
                        setCameraError("Caméra bloquée. Autorisez l'accès dans les réglages.");
                      } else {
                        setCameraError("La caméra nécessite une connexion HTTPS ou localhost.");
                      }
                    }}
                  formats={['qr_code']}
                  components={{ finder: false }}
                />
                {/* UI Overlay Scanner */}
                <div className="absolute inset-0 border-[40px] border-black/40 z-10 pointer-events-none">
                  <div className="w-full h-full border-2 border-green-500 rounded-xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]">
                     <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-500 -mt-1 -ml-1"></div>
                     <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-500 -mt-1 -mr-1"></div>
                     <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-500 -mb-1 -ml-1"></div>
                     <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-500 -mb-1 -mr-1"></div>
                  </div>
                </div>
                </>
              ) : (
                <div className="text-center p-6 text-white flex flex-col items-center animate-in zoom-in duration-300">
                  <CheckCircle2 className="w-12 h-12 text-green-500 mb-2" />
                  <p className="font-bold text-lg">Ticket Scanné</p>
                  <p className="text-xs text-gray-400 mt-1">Consultez le résultat ci-dessous</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </main>

    {/* FIXED BOTTOM RESULT PANEL */}
    {!isScanning && scanResult && (
      <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[2rem] shadow-[0_-15px_40px_rgba(0,0,0,0.2)] p-6 z-50 animate-in slide-in-from-bottom-full duration-300 max-w-md mx-auto">
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-4"></div>
        
        <div className="flex items-center gap-4 mb-5">
          <div className={`w-14 h-14 rounded-full flex shrink-0 items-center justify-center shadow-lg ${
            scanResult?.status === 'success' ? 'bg-green-100 text-green-600' :
            scanResult?.status === 'warning' ? 'bg-amber-100 text-amber-600' :
            'bg-red-100 text-red-600'
          }`}>
            {scanResult?.status === 'success' && <CheckCircle2 className="w-8 h-8" />}
            {scanResult?.status === 'warning' && <AlertTriangle className="w-8 h-8" />}
            {scanResult?.status === 'error' && <XCircle className="w-8 h-8" />}
          </div>
          <div>
            <h3 className={`font-black text-lg uppercase tracking-wider leading-tight ${
              scanResult?.status === 'success' ? 'text-green-700' :
              scanResult?.status === 'warning' ? 'text-amber-700' :
              'text-red-700'
            }`}>
              {scanResult?.message}
            </h3>
          </div>
        </div>

        {/* Info Ticket */}
        {scanResult?.ticket && (
          <div className="bg-gray-50 rounded-2xl p-4 w-full mb-5 border border-gray-100 text-left space-y-2">
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-xs font-bold text-gray-400 uppercase">Titulaire</span>
              <span className="font-black text-gray-900">{scanResult.ticket.ownerName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-gray-400 uppercase">Type</span>
              <span className="font-black text-blue-600">{scanResult.ticket.type}</span>
            </div>
          </div>
        )}

        {/* Actions dynamiques */}
        <div className="flex flex-col gap-3 w-full">
          {scanResult?.status === 'warning' && (
            <div className="flex gap-2 w-full">
              <Button onClick={markAsExit} className="flex-1 h-12 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold shadow-md text-xs">
                <LogOut className="w-4 h-4 mr-1" /> Il sort (Valider)
              </Button>
              <Button onClick={forceEntry} className="flex-1 h-12 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold shadow-md text-xs">
                <CheckCircle2 className="w-4 h-4 mr-1" /> Il re-rentre
              </Button>
            </div>
          )}
          <Button onClick={resetScan} variant={scanResult?.status === 'warning' ? "outline" : "default"} className={`h-14 rounded-xl font-bold w-full ${scanResult?.status === 'warning' ? 'border-gray-200 text-gray-700 bg-white' : 'bg-primary hover:bg-primary-hover text-white shadow-md'}`}>
            <ScanLine className="w-5 h-5 mr-2" /> Scanner un autre
          </Button>
        </div>
      </div>
    )}

    </div>
  );
};

export default Scan;