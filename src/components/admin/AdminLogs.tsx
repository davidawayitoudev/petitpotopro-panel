import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FileText, Search, RefreshCw, Filter } from 'lucide-react';

// Types
interface AdminLog {
  id: string;
  action: string;
  admin_user_id: string;
  details: any;
  created_at: string;
}

// Clé pour le stockage local
const ADMIN_LOGS_STORAGE_KEY = 'admin_logs';

// Données de logs par défaut
const DEFAULT_LOGS: AdminLog[] = [
  {
    id: 'log1',
    action: 'Connexion administrateur',
    admin_user_id: 'admin_001',
    details: { ip: '192.168.1.100', user_agent: 'Chrome/120.0.0' },
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString() // 5 minutes
  },
  {
    id: 'log2',
    action: 'Modification paramètres',
    admin_user_id: 'admin_001',
    details: { 
      section: 'contact_settings',
      changes: { whatsapp_number: '+228 70 12 88 88' }
    },
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString() // 15 minutes
  },
  {
    id: 'log3',
    action: 'Création information',
    admin_user_id: 'admin_002',
    details: { 
      title: 'Nouveau match',
      content: 'Information sur le match PSG vs OM'
    },
    created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString() // 1 heure
  },
  {
    id: 'log4',
    action: 'Mise à jour pari',
    admin_user_id: 'admin_001',
    details: { 
      bet_id: 'bet_123',
      old_status: 'pending',
      new_status: 'won'
    },
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() // 2 heures
  },
  {
    id: 'log5',
    action: 'Suppression utilisateur',
    admin_user_id: 'admin_003',
    details: { 
      user_id: 'user_456',
      reason: 'Compte inactif'
    },
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() // 1 jour
  },
  {
    id: 'log6',
    action: 'Configuration système',
    admin_user_id: 'admin_002',
    details: { 
      maintenance_mode: true,
      scheduled_duration: '2h'
    },
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString() // 2 jours
  },
  {
    id: 'log7',
    action: 'Envoi notification',
    admin_user_id: 'admin_001',
    details: { 
      type: 'mass_notification',
      recipients: 150,
      message: 'Maintenance prévue'
    },
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString() // 3 jours
  }
];

// export const AdminLogs: React.FC = () => {
//   const { toast } = useToast();
//   const [logs, setLogs] = useState<AdminLog[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [filterType, setFilterType] = useState<string>('all');

//   useEffect(() => {
//     loadLogs();
//   }, []);

//   // Fonction pour récupérer les logs depuis le localStorage
//   const getStoredLogs = (): AdminLog[] => {
//     try {
//       const stored = localStorage.getItem(ADMIN_LOGS_STORAGE_KEY);
//       if (stored) {
//         return JSON.parse(stored);
//       }
//       // Si pas de données stockées, utiliser les valeurs par défaut
//       localStorage.setItem(ADMIN_LOGS_STORAGE_KEY, JSON.stringify(DEFAULT_LOGS));
//       return DEFAULT_LOGS;
//     } catch (error) {
//       console.error('Error reading admin logs from localStorage:', error);
//       return DEFAULT_LOGS;
//     }
//   };

//   // Fonction pour sauvegarder les logs dans le localStorage
//   const saveLogsToStorage = (newLogs: AdminLog[]) => {
//     try {
//       localStorage.setItem(ADMIN_LOGS_STORAGE_KEY, JSON.stringify(newLogs));
//     } catch (error) {
//       console.error('Error saving admin logs to localStorage:', error);
//     }
//   };

//   const loadLogs = async () => {
//     try {
//       setLoading(true);
      
//       // Simuler un délai de chargement
//       await new Promise(resolve => setTimeout(resolve, 600));
      
//       const storedLogs = getStoredLogs();
      
//       // Trier par date (plus récent d'abord)
//       const sortedLogs = storedLogs.sort((a, b) => 
//         new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
//       );
      
//       setLogs(sortedLogs);
//     } catch (error) {
//       console.error('Error loading admin logs:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les logs d'administration",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };
