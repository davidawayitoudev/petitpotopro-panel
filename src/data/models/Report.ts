// data/models/Report.ts
export interface ReportPeriod {
    from: string;
    to: string;
}

export interface DepositsWithdrawals {
    totalDeposits: number;
    totalWithdrawals: number;
    depositsCount: number;
    withdrawalsCount: number;
}

export interface CouponStats {
    totalBetsAmount: number;
    totalGainsPaid: number;
    profit: number;
    lostBetsAmount: number;
    winBetsNetAmount: number;
    winCount: number;
    loseCount: number;
    pendingCount: number;
}

export interface CombinedBettingStats {
    totalBetsAmount: number;
    totalGainsPaid: number;
    totalProfit: number;
}

export interface BettingActivity {
    coupons: CouponStats;
    tournoiCoupons: CouponStats;
    combined: CombinedBettingStats;
}

export interface NetProfitDetails {
    deposits: number;
    couponsLosses: number;
    tournoiCouponsLosses: number;
}

export interface NetProfit {
    totalDeposits: number;
    totalLossesOnBets: number;
    netProfit: number;
    details: NetProfitDetails;
}

export interface Summary {
    totalDeposits: number;
    totalWithdrawals: number;
    netDeposits: number;
    totalBetsAmount: number;
    totalGainsPaid: number;
    netProfit: number;
}

export interface ReportData {
    period: ReportPeriod;
    depositsWithdrawals: DepositsWithdrawals;
    bettingActivity: BettingActivity;
    netProfit: NetProfit;
    summary: Summary;
}

// Interface pour l'affichage avec propriétés formatées
export interface ReportDisplay extends Omit<ReportData, 'period' | 'summary' | 'depositsWithdrawals'> {
    period: {
        from: string;
        to: string;
        fromFormatted: string;
        toFormatted: string;
    };
    depositsWithdrawals: DepositsWithdrawals & {
        totalDepositsFormatted: string;
        totalWithdrawalsFormatted: string;
        netDeposits: number;
        netDepositsFormatted: string;
    };
    summary: Summary & {
        totalDepositsFormatted: string;
        totalWithdrawalsFormatted: string;
        netDepositsFormatted: string;
        totalBetsAmountFormatted: string;
        totalGainsPaidFormatted: string;
        netProfitFormatted: string;
        winRate: string;
    };
    bettingActivity: BettingActivity & {
        coupons: CouponStats & {
            totalBetsAmountFormatted: string;
            totalGainsPaidFormatted: string;
            profitFormatted: string;
            lostBetsAmountFormatted: string;
            winBetsNetAmountFormatted: string;
        };
        tournoiCoupons: CouponStats & {
            totalBetsAmountFormatted: string;
            totalGainsPaidFormatted: string;
            profitFormatted: string;
            lostBetsAmountFormatted: string;
            winBetsNetAmountFormatted: string;
        };
        combined: CombinedBettingStats & {
            totalBetsAmountFormatted: string;
            totalGainsPaidFormatted: string;
            totalProfitFormatted: string;
        };
    };
    netProfit: NetProfit & {
        totalDepositsFormatted: string;
        totalLossesOnBetsFormatted: string;
        netProfitFormatted: string;
        details: NetProfitDetails & {
            depositsFormatted: string;
            couponsLossesFormatted: string;
            tournoiCouponsLossesFormatted: string;
        };
    };
}

// Fonction de transformation pour l'affichage
export const transformReportForDisplay = (report: ReportData): ReportDisplay => {
    const formatNumber = (num: number): string => {
        return num.toLocaleString('fr-FR') + ' FCFA';
    };

    const formatPercent = (value: number, total: number): string => {
        if (total === 0) return '0%';
        return ((value / total) * 100).toFixed(1) + '%';
    };

    // Formatter la date
    const formatDate = (dateStr: string): string => {
        if (dateStr === 'Début Tournoi') return dateStr;
        return new Date(dateStr).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const winRate = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount > 0
        ? formatPercent(
            report.bettingActivity.coupons.winCount,
            report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount
          )
        : '0%';

    return {
        ...report,
        period: {
            ...report.period,
            fromFormatted: formatDate(report.period.from),
            toFormatted: formatDate(report.period.to)
        },
        depositsWithdrawals: {
            ...report.depositsWithdrawals,
            totalDepositsFormatted: formatNumber(report.depositsWithdrawals.totalDeposits),
            totalWithdrawalsFormatted: formatNumber(report.depositsWithdrawals.totalWithdrawals),
            netDeposits: report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals,
            netDepositsFormatted: formatNumber(report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals)
        },
        bettingActivity: {
            ...report.bettingActivity,
            coupons: {
                ...report.bettingActivity.coupons,
                totalBetsAmountFormatted: formatNumber(report.bettingActivity.coupons.totalBetsAmount),
                totalGainsPaidFormatted: formatNumber(report.bettingActivity.coupons.totalGainsPaid),
                profitFormatted: formatNumber(report.bettingActivity.coupons.profit),
                lostBetsAmountFormatted: formatNumber(report.bettingActivity.coupons.lostBetsAmount),
                winBetsNetAmountFormatted: formatNumber(report.bettingActivity.coupons.winBetsNetAmount)
            },
            tournoiCoupons: {
                ...report.bettingActivity.tournoiCoupons,
                totalBetsAmountFormatted: formatNumber(report.bettingActivity.tournoiCoupons.totalBetsAmount),
                totalGainsPaidFormatted: formatNumber(report.bettingActivity.tournoiCoupons.totalGainsPaid),
                profitFormatted: formatNumber(report.bettingActivity.tournoiCoupons.profit),
                lostBetsAmountFormatted: formatNumber(report.bettingActivity.tournoiCoupons.lostBetsAmount),
                winBetsNetAmountFormatted: formatNumber(report.bettingActivity.tournoiCoupons.winBetsNetAmount)
            },
            combined: {
                ...report.bettingActivity.combined,
                totalBetsAmountFormatted: formatNumber(report.bettingActivity.combined.totalBetsAmount),
                totalGainsPaidFormatted: formatNumber(report.bettingActivity.combined.totalGainsPaid),
                totalProfitFormatted: formatNumber(report.bettingActivity.combined.totalProfit)
            }
        },
        netProfit: {
            ...report.netProfit,
            totalDepositsFormatted: formatNumber(report.netProfit.totalDeposits),
            totalLossesOnBetsFormatted: formatNumber(report.netProfit.totalLossesOnBets),
            netProfitFormatted: formatNumber(report.netProfit.netProfit),
            details: {
                ...report.netProfit.details,
                depositsFormatted: formatNumber(report.netProfit.details.deposits),
                couponsLossesFormatted: formatNumber(report.netProfit.details.couponsLosses),
                tournoiCouponsLossesFormatted: formatNumber(report.netProfit.details.tournoiCouponsLosses)
            }
        },
        summary: {
            ...report.summary,
            totalDepositsFormatted: formatNumber(report.summary.totalDeposits),
            totalWithdrawalsFormatted: formatNumber(report.summary.totalWithdrawals),
            netDepositsFormatted: formatNumber(report.summary.netDeposits),
            totalBetsAmountFormatted: formatNumber(report.summary.totalBetsAmount),
            totalGainsPaidFormatted: formatNumber(report.summary.totalGainsPaid),
            netProfitFormatted: formatNumber(report.summary.netProfit),
            winRate
        }
    };
};