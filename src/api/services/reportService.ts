// api/services/reportService.ts
import { ReportData, ReportDisplay, transformReportForDisplay } from '@/data/models/Report';
import axios from 'axios';
import { adminEndpoints } from '../endpoints/admins';

class ReportService {
    /**
     * Récupérer le rapport global
     */
    async getReport(): Promise<ReportDisplay> {
        try {
            const response = await adminEndpoints.getReport();
            console.log('API Response report:', response.data);
            
            const reportData = response.data.data || response.data;
            
            // Transformer les données pour l'affichage
            return transformReportForDisplay(reportData);
        } catch (error) {
            console.error('Erreur chargement rapport:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement du rapport');
            }
            throw error;
        }
    }

    /**
     * Calculer les pourcentages d'évolution
     */
    calculateTrends(current: ReportDisplay, previous?: ReportDisplay) {
        if (!previous) return null;

        const calculatePercentChange = (current: number, previous: number): string => {
            if (previous === 0) return '+100%';
            const change = ((current - previous) / previous) * 100;
            return (change > 0 ? '+' : '') + change.toFixed(1) + '%';
        };

        return {
            deposits: calculatePercentChange(
                current.depositsWithdrawals.totalDeposits,
                previous.depositsWithdrawals.totalDeposits
            ),
            withdrawals: calculatePercentChange(
                current.depositsWithdrawals.totalWithdrawals,
                previous.depositsWithdrawals.totalWithdrawals
            ),
            betsAmount: calculatePercentChange(
                current.bettingActivity.combined.totalBetsAmount,
                previous.bettingActivity.combined.totalBetsAmount
            ),
            profit: calculatePercentChange(
                current.summary.netProfit,
                previous.summary.netProfit
            )
        };
    }

    /**
     * Formater les données pour l'export CSV
     */
    formatForExport(report: ReportDisplay): any[] {
        return [
            {
                'Période du': report.period.fromFormatted,
                'Période au': report.period.toFormatted,
            },
            {},
            { '=== DÉPÔTS & RETRAITS ===': '' },
            {
                'Total dépôts': report.depositsWithdrawals.totalDepositsFormatted,
                'Total retraits': report.depositsWithdrawals.totalWithdrawalsFormatted,
                'Dépôts nets': report.depositsWithdrawals.netDepositsFormatted,
                'Nombre dépôts': report.depositsWithdrawals.depositsCount,
                'Nombre retraits': report.depositsWithdrawals.withdrawalsCount,
            },
            {},
            { '=== ACTIVITÉ DES PARIS ===': '' },
            { 'Type': 'Coupons', 'Mises': report.bettingActivity.coupons.totalBetsAmountFormatted, 
            'Gains': report.bettingActivity.coupons.totalGainsPaidFormatted, 
            'Profit': report.bettingActivity.coupons.profitFormatted,
            'Gagnés': report.bettingActivity.coupons.winCount,
            'Perdus': report.bettingActivity.coupons.loseCount,
            'En attente': report.bettingActivity.coupons.pendingCount },
            { 'Type': 'Tournoi', 'Mises': report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted, 
            'Gains': report.bettingActivity.tournoiCoupons.totalGainsPaidFormatted, 
            'Profit': report.bettingActivity.tournoiCoupons.profitFormatted,
            'Gagnés': report.bettingActivity.tournoiCoupons.winCount,
            'Perdus': report.bettingActivity.tournoiCoupons.loseCount,
            'En attente': report.bettingActivity.tournoiCoupons.pendingCount },
            { 'Type': 'TOTAL COMBINÉ', 'Mises': report.bettingActivity.combined.totalBetsAmountFormatted,
            'Gains': report.bettingActivity.combined.totalGainsPaidFormatted,
            'Profit': report.bettingActivity.combined.totalProfitFormatted },
            {},
            { '=== ANALYSE DES PROFITS ===': '' },
            {
                'Dépôts': report.netProfit.details.depositsFormatted,
                'Pertes coupons': report.netProfit.details.couponsLossesFormatted,
                'Pertes tournoi': report.netProfit.details.tournoiCouponsLossesFormatted,
                'Bénéfice net': report.summary.netProfitFormatted,
                'Taux de réussite': report.summary.winRate,
            },
            {},
            { '=== INDICATEURS DE PERFORMANCE ===': '' },
            {
                'ROI': report.summary.totalBetsAmount > 0 
                    ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + '%'
                    : '0%',
                'Taux conversion': report.depositsWithdrawals.totalDeposits > 0
                    ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + '%'
                    : '0%',
                'Mise moyenne': report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount > 0
                    ? (report.bettingActivity.coupons.totalBetsAmount / 
                    (report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount))
                        .toLocaleString() + ' FCFA'
                    : '0 FCFA',
            }
        ];
    }
}

export default new ReportService();