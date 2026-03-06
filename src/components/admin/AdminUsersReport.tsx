import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, FileSpreadsheet, Users, TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatFCFA } from '@/lib/fcfa';
import { useAuth } from '@/contexts/AuthContext';
import * as XLSX from 'xlsx';

interface UserReport {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  registration_date: string;
  current_balance: number;
  total_deposited: number;
  total_bet_amount: number;
  total_bets_count: number;
  total_winnings: number;
  total_losses: number;
  net_profit_loss: number;
  pending_bets_amount: number;
  pending_bets_count: number;
  won_bets_count: number;
  lost_bets_count: number;
  combo_total_bet_amount: number;
  combo_total_bets_count: number;
  combo_total_winnings: number;
  combo_total_losses: number;
  combo_net_profit_loss: number;
  combo_pending_bets_amount: number;
  combo_pending_bets_count: number;
  combo_won_bets_count: number;
  combo_lost_bets_count: number;
  last_activity: string;
}

export const AdminUsersReport: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<UserReport[]>([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalDeposited: 0,
    totalBetAmount: 0,
    totalWinnings: 0,
    totalLosses: 0,
    platformProfit: 0
  });
  const { userProfile } = useAuth();
  const { toast } = useToast();

  const generateReport = async () => {
    setLoading(true);
    try {
      const result = await api.get('/admins/report');
      
      if (result.status !== 200) {
        throw new Error('Failed to generate report');
      }
      
      const data = result.data || [];
      setReportData(data);
      
      // Calculate summary statistics
      if (data && Array.isArray(data)) {
        const summary = data.reduce((acc: any, user: any) => ({
          totalUsers: acc.totalUsers + 1,
          totalDeposited: acc.totalDeposited + (user.total_deposited || 0),
          totalBetAmount: acc.totalBetAmount + (user.total_bet_amount || 0) + (user.combo_total_bet_amount || 0),
          totalWinnings: acc.totalWinnings + (user.total_winnings || 0) + (user.combo_total_winnings || 0),
          totalLosses: acc.totalLosses + (user.total_losses || 0) + (user.combo_total_losses || 0),
          platformProfit: acc.platformProfit + (user.total_losses || 0) + (user.combo_total_losses || 0) - (user.total_winnings || 0) - (user.combo_total_winnings || 0)
        }), {
          totalUsers: 0,
          totalDeposited: 0,
          totalBetAmount: 0,
          totalWinnings: 0,
          totalLosses: 0,
          platformProfit: 0
        });
        
        setSummary(summary);
      }
      
      toast({
        title: "Rapport généré",
        description: `Rapport de ${data?.length || 0} utilisateurs généré avec succès.`
      });
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de générer le rapport."
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    if (reportData.length === 0) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Aucune donnée à exporter. Générez d'abord le rapport."
      });
      return;
    }

    try {
      // Prepare data for Excel export
      const excelData = reportData.map(user => ({
        'ID Utilisateur': user.user_id,
        'Email': user.email,
        'Prénom': user.first_name,
        'Nom': user.last_name,
        'Téléphone': user.phone_number,
        'Date d\'inscription': new Date(user.registration_date).toLocaleDateString('fr-FR'),
        'Solde actuel (FCFA)': user.current_balance,
        'Total déposé (FCFA)': user.total_deposited,
        
        // Paris individuels
        'Montant total parié (individuel)': user.total_bet_amount,
        'Nombre de paris (individuel)': user.total_bets_count,
        'Gains total (individuel)': user.total_winnings,
        'Pertes total (individuel)': user.total_losses,
        'Profit/Perte net (individuel)': user.net_profit_loss,
        'Paris en attente montant (individuel)': user.pending_bets_amount,
        'Paris en attente nombre (individuel)': user.pending_bets_count,
        'Paris gagnés (individuel)': user.won_bets_count,
        'Paris perdus (individuel)': user.lost_bets_count,
        
        // Paris combinés
        'Montant total parié (combiné)': user.combo_total_bet_amount,
        'Nombre de paris (combiné)': user.combo_total_bets_count,
        'Gains total (combiné)': user.combo_total_winnings,
        'Pertes total (combiné)': user.combo_total_losses,
        'Profit/Perte net (combiné)': user.combo_net_profit_loss,
        'Paris en attente montant (combiné)': user.combo_pending_bets_amount,
        'Paris en attente nombre (combiné)': user.combo_pending_bets_count,
        'Paris gagnés (combiné)': user.combo_won_bets_count,
        'Paris perdus (combiné)': user.combo_lost_bets_count,
        
        // Totaux
        'Total mis en jeu': (user.total_bet_amount || 0) + (user.combo_total_bet_amount || 0),
        'Total gains': (user.total_winnings || 0) + (user.combo_total_winnings || 0),
        'Total pertes': (user.total_losses || 0) + (user.combo_total_losses || 0),
        'Profit/Perte net total': (user.net_profit_loss || 0) + (user.combo_net_profit_loss || 0),
        
        'Dernière activité': new Date(user.last_activity).toLocaleDateString('fr-FR')
      }));

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      
      // Summary sheet
      const summaryData = [
        ['Statistiques générales', ''],
        ['Total utilisateurs', summary.totalUsers],
        ['Total déposé (FCFA)', summary.totalDeposited],
        ['Total mis en jeu (FCFA)', summary.totalBetAmount],
        ['Total gains payés (FCFA)', summary.totalWinnings],
        ['Total pertes joueurs (FCFA)', summary.totalLosses],
        ['Profit plateforme (FCFA)', summary.platformProfit],
        ['', ''],
        ['Généré le', new Date().toLocaleDateString('fr-FR') + ' à ' + new Date().toLocaleTimeString('fr-FR')]
      ];
      
      const summaryWorksheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Résumé');
      
      // Main data sheet
      const dataWorksheet = XLSX.utils.json_to_sheet(excelData);
      XLSX.utils.book_append_sheet(workbook, dataWorksheet, 'Données détaillées');
      
      // Generate filename with current date
      const filename = `rapport_utilisateurs_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      // Save file
      XLSX.writeFile(workbook, filename);
      
      toast({
        title: "Export réussi",
        description: `Le fichier ${filename} a été téléchargé.`
      });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'export",
        description: "Impossible d'exporter le rapport en Excel."
      });
    }
  };

  // Check admin access
  if (!userProfile?.is_admin) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <h3 className="text-lg font-semibold mb-2 text-red-600">Accès refusé</h3>
            <p className="text-muted-foreground text-center">
              Vous devez être administrateur pour accéder à cette fonctionnalité.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Rapport des utilisateurs</h2>
          <p className="text-muted-foreground">
            Rapport financier détaillé de tous les utilisateurs
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={generateReport}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <Users className="h-4 w-4" />
            {loading ? 'Génération...' : 'Générer rapport'}
          </Button>
          <Button
            onClick={exportToExcel}
            disabled={reportData.length === 0}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {reportData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total utilisateurs</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total déposé</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatFCFA(summary.totalDeposited)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total mis en jeu</CardTitle>
              <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatFCFA(summary.totalBetAmount)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Gains payés</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{formatFCFA(summary.totalWinnings)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pertes joueurs</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{formatFCFA(summary.totalLosses)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Profit plateforme</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summary.platformProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatFCFA(summary.platformProfit)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Data Preview */}
      {reportData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Aperçu des données ({reportData.length} utilisateurs)
            </CardTitle>
            <CardDescription>
              Cliquez sur "Export Excel" pour télécharger le rapport complet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Email</th>
                    <th className="text-left p-2">Nom</th>
                    <th className="text-left p-2">Téléphone</th>
                    <th className="text-right p-2">Solde</th>
                    <th className="text-right p-2">Total déposé</th>
                    <th className="text-right p-2">Total misé</th>
                    <th className="text-right p-2">Gains</th>
                    <th className="text-right p-2">Pertes</th>
                    <th className="text-right p-2">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.slice(0, 10).map((user) => (
                    <tr key={user.user_id} className="border-b">
                      <td className="p-2">{user.email}</td>
                      <td className="p-2">{user.first_name} {user.last_name}</td>
                      <td className="p-2">{user.phone_number}</td>
                      <td className="p-2 text-right">{formatFCFA(user.current_balance)}</td>
                      <td className="p-2 text-right">{formatFCFA(user.total_deposited)}</td>
                      <td className="p-2 text-right">
                        {formatFCFA((user.total_bet_amount || 0) + (user.combo_total_bet_amount || 0))}
                      </td>
                      <td className="p-2 text-right text-green-600">
                        {formatFCFA((user.total_winnings || 0) + (user.combo_total_winnings || 0))}
                      </td>
                      <td className="p-2 text-right text-red-600">
                        {formatFCFA((user.total_losses || 0) + (user.combo_total_losses || 0))}
                      </td>
                      <td className="p-2 text-right">
                        <Badge variant={(user.net_profit_loss + user.combo_net_profit_loss) >= 0 ? "default" : "destructive"}>
                          {formatFCFA((user.net_profit_loss || 0) + (user.combo_net_profit_loss || 0))}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {reportData.length > 10 && (
                <p className="text-center text-muted-foreground mt-4">
                  ... et {reportData.length - 10} autres utilisateurs. Exportez en Excel pour voir toutes les données.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {reportData.length === 0 && !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileSpreadsheet className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Aucun rapport généré</h3>
            <p className="text-muted-foreground text-center mb-4">
              Cliquez sur "Générer rapport" pour créer un rapport financier détaillé de tous les utilisateurs.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};