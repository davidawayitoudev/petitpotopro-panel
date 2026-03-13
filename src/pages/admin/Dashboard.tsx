// pages/admin/Dashboard.tsx
import { useState, useEffect } from "react";
import {
  TrendingUp, TrendingDown, DollarSign, Award,
  RefreshCw, Download, Wallet, ArrowUpRight,
  ArrowDownRight, Loader, AlertCircle, Trophy,
  BarChart2, Activity, Percent
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import * as XLSX from "xlsx";

// Services
import reportService from "@/api/services/reportService";

// Types
import { ReportDisplay } from "@/data/models/Report";

// ─────────────────────────────────────────────
// PALETTE
// Vert    : #006B3F  (bg léger : #E8F5EE)
// Rouge   : #D21034  (bg léger : #FDEAEA)
// Jaune   : #FFCB00  (bg léger : #FFFBEA)
// Bleu    : #1D4ED8  (bg léger : #EFF6FF)
// Texte   : #1E293B
// Gris    : #64748B / #F1F5F9 / #E2E8F0
// ─────────────────────────────────────────────

// ── STAT CARD ──────────────────────────────────
const StatCard = ({
  title, value, icon: Icon,
  iconBg, iconColor, badge, badgeBg, badgeColor,
}: {
  title: string; value: string; icon: any;
  iconBg: string; iconColor: string;
  badge?: string; badgeBg?: string; badgeColor?: string;
}) => (
  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col gap-4">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold uppercase tracking-widest text-[#64748B]">{title}</span>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: iconBg }}>
        <Icon className="w-4 h-4" style={{ color: iconColor }} />
      </div>
    </div>
    <div className="flex items-end justify-between">
      <p className="text-2xl font-bold text-[#1E293B] leading-none">{value}</p>
      {badge && (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: badgeBg, color: badgeColor }}>
          {badge}
        </span>
      )}
    </div>
  </div>
);

// ── SECTION TITLE ───────────────────────────────
const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-xs font-bold uppercase tracking-widest text-[#64748B] mb-3">{children}</h2>
);

// ── ROW (label / valeur) ────────────────────────
const Row = ({
  label, value, valueColor = "#1E293B", bold = false, borderTop = false,
}: {
  label: string; value: string; valueColor?: string; bold?: boolean; borderTop?: boolean;
}) => (
  <div className={`flex items-center justify-between py-2.5 ${borderTop ? "border-t border-[#E2E8F0] mt-1" : "border-b border-[#F1F5F9]"}`}>
    <span className={`text-sm ${bold ? "font-semibold text-[#1E293B]" : "text-[#64748B]"}`}>{label}</span>
    <span className={`text-sm ${bold ? "font-bold" : "font-medium"}`} style={{ color: valueColor }}>{value}</span>
  </div>
);

// ── RÉSULTAT BADGE ──────────────────────────────
const ResultBadge = ({ count, label, bg, color }: { count: number; label: string; bg: string; color: string }) => (
  <div className="flex flex-col items-center justify-center rounded-lg py-2.5 px-3" style={{ backgroundColor: bg }}>
    <span className="text-xl font-bold" style={{ color }}>{count}</span>
    <span className="text-xs font-medium mt-0.5" style={{ color }}>{label}</span>
  </div>
);

// ── PROGRESS BAR ────────────────────────────────
const Bar = ({ label, value, max, color }: { label: string; value: number; max: number; color: string }) => {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-[#64748B] font-medium">{label}</span>
        <span className="font-semibold text-[#1E293B]">
          {value.toLocaleString("fr-FR")} FCFA
          <span className="text-[#64748B] font-normal ml-1">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
};

// ── EXPORT EXCEL ────────────────────────────────
const exportToExcel = (report: ReportDisplay) => {
  const wb = XLSX.utils.book_new();
  const period = `${report.period.fromFormatted} – ${report.period.toFormatted}`;

  const roi = report.summary.totalBetsAmount > 0
    ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + "%"
    : "0%";
  const convRate = report.depositsWithdrawals.totalDeposits > 0
    ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%"
    : "0%";
  const totalCoupons = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount;
  const miseMoy = totalCoupons > 0
    ? Math.round(report.bettingActivity.coupons.totalBetsAmount / totalCoupons).toLocaleString("fr-FR") + " FCFA"
    : "0 FCFA";

  // Feuille 1 : Résumé
  const ws1 = XLSX.utils.aoa_to_sheet([
    ["RAPPORT FINANCIER – TABLEAU DE BORD", "", "", ""],
    [`Période : ${period}`, "", "", ""],
    [`Exporté le : ${new Date().toLocaleDateString("fr-FR")}`, "", "", ""],
    ["", "", "", ""],
    ["INDICATEURS CLÉS", "", "", ""],
    ["Indicateur", "Valeur", "", ""],
    ["Dépôts nets", report.summary.netDepositsFormatted, "", ""],
    ["Mises totales", report.summary.totalBetsAmountFormatted, "", ""],
    ["Gains payés", report.summary.totalGainsPaidFormatted, "", ""],
    ["Bénéfice net", report.summary.netProfitFormatted, "", ""],
    ["Taux de réussite", report.summary.winRate, "", ""],
    ["", "", "", ""],
    ["DÉPÔTS & RETRAITS", "", "", ""],
    ["Indicateur", "Montant (FCFA)", "Nb transactions", ""],
    ["Total dépôts", report.depositsWithdrawals.totalDeposits, report.depositsWithdrawals.depositsCount, ""],
    ["Total retraits", report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.withdrawalsCount, ""],
    ["Dépôts nets", report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals, "", ""],
    ["", "", "", ""],
    ["ACTIVITÉ DES PARIS", "", "", ""],
    ["Type", "Mises (FCFA)", "Gains payés (FCFA)", "G / P / Attente"],
    ["Coupons normaux", report.bettingActivity.coupons.totalBetsAmount, report.bettingActivity.coupons.totalGainsPaid, `${report.bettingActivity.coupons.winCount} G · ${report.bettingActivity.coupons.loseCount} P · ${report.bettingActivity.coupons.pendingCount} Att.`],
    ["Coupons tournoi", report.bettingActivity.tournoiCoupons.totalBetsAmount, report.bettingActivity.tournoiCoupons.totalGainsPaid, `${report.bettingActivity.tournoiCoupons.winCount} G · ${report.bettingActivity.tournoiCoupons.loseCount} P · ${report.bettingActivity.tournoiCoupons.pendingCount} Att.`],
    ["TOTAL COMBINÉ", report.bettingActivity.combined.totalBetsAmount, report.bettingActivity.combined.totalGainsPaid, ""],
    ["", "", "", ""],
    ["BÉNÉFICE NET", "", "", ""],
    ["Composante", "Montant (FCFA)", "Impact", ""],
    ["(+) Dépôts", report.depositsWithdrawals.totalDeposits, "Entrée", ""],
    ["(-) Pertes coupons", report.netProfit.details.couponsLosses, "Sortie", ""],
    ["(-) Pertes tournoi", report.netProfit.details.tournoiCouponsLosses, "Sortie", ""],
    ["= BÉNÉFICE NET", report.summary.netProfit, "Solde final", ""],
    ["", "", "", ""],
    ["INDICATEURS DE PERFORMANCE", "", "", ""],
    ["Indicateur", "Valeur", "", ""],
    ["ROI", roi, "", ""],
    ["Taux de conversion dépôts → mises", convRate, "", ""],
    ["Mise moyenne par pari", miseMoy, "", ""],
    ["Taux de réussite", report.summary.winRate, "", ""],
  ]);
  ws1["!cols"] = [{ wch: 38 }, { wch: 22 }, { wch: 22 }, { wch: 26 }];
  ws1["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "Résumé");

  // Feuille 2 : Données brutes
  const ws2 = XLSX.utils.aoa_to_sheet([
    ["Catégorie", "Indicateur", "Valeur numérique", "Valeur formatée", "Type", "Période"],
    ["Dépôts & Retraits", "Total dépôts", report.depositsWithdrawals.totalDeposits, report.depositsWithdrawals.totalDepositsFormatted, "Crédit", period],
    ["Dépôts & Retraits", "Total retraits", report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.totalWithdrawalsFormatted, "Débit", period],
    ["Dépôts & Retraits", "Nb dépôts", report.depositsWithdrawals.depositsCount, String(report.depositsWithdrawals.depositsCount), "Compte", period],
    ["Dépôts & Retraits", "Nb retraits", report.depositsWithdrawals.withdrawalsCount, String(report.depositsWithdrawals.withdrawalsCount), "Compte", period],
    ["Dépôts & Retraits", "Dépôts nets", report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.netDepositsFormatted, "Solde", period],
    ["Paris – Coupons", "Mises totales", report.bettingActivity.coupons.totalBetsAmount, report.bettingActivity.coupons.totalBetsAmountFormatted, "Mise", period],
    ["Paris – Coupons", "Gains payés", report.bettingActivity.coupons.totalGainsPaid, report.bettingActivity.coupons.totalGainsPaidFormatted, "Gain", period],
    ["Paris – Coupons", "Gagnés", report.bettingActivity.coupons.winCount, String(report.bettingActivity.coupons.winCount), "Résultat", period],
    ["Paris – Coupons", "Perdus", report.bettingActivity.coupons.loseCount, String(report.bettingActivity.coupons.loseCount), "Résultat", period],
    ["Paris – Coupons", "En attente", report.bettingActivity.coupons.pendingCount, String(report.bettingActivity.coupons.pendingCount), "Résultat", period],
    ["Paris – Tournoi", "Mises totales", report.bettingActivity.tournoiCoupons.totalBetsAmount, report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted, "Mise", period],
    ["Paris – Tournoi", "Gains payés", report.bettingActivity.tournoiCoupons.totalGainsPaid, report.bettingActivity.tournoiCoupons.totalGainsPaidFormatted, "Gain", period],
    ["Paris – Tournoi", "Gagnés", report.bettingActivity.tournoiCoupons.winCount, String(report.bettingActivity.tournoiCoupons.winCount), "Résultat", period],
    ["Paris – Tournoi", "Perdus", report.bettingActivity.tournoiCoupons.loseCount, String(report.bettingActivity.tournoiCoupons.loseCount), "Résultat", period],
    ["Paris – Tournoi", "En attente", report.bettingActivity.tournoiCoupons.pendingCount, String(report.bettingActivity.tournoiCoupons.pendingCount), "Résultat", period],
    ["Bénéfice", "Dépôts", report.depositsWithdrawals.totalDeposits, report.netProfit.details.depositsFormatted, "Entrée", period],
    ["Bénéfice", "Pertes coupons", report.netProfit.details.couponsLosses, report.netProfit.details.couponsLossesFormatted, "Sortie", period],
    ["Bénéfice", "Pertes tournoi", report.netProfit.details.tournoiCouponsLosses, report.netProfit.details.tournoiCouponsLossesFormatted, "Sortie", period],
    ["Bénéfice", "Bénéfice net", report.summary.netProfit, report.summary.netProfitFormatted, "Solde", period],
    ["Performance", "ROI", report.summary.totalBetsAmount > 0 ? report.summary.netProfit / report.summary.totalBetsAmount : 0, roi, "Ratio", period],
    ["Performance", "Taux de réussite", report.summary.winRate, report.summary.winRate, "Ratio", period],
    ["Performance", "Mise moyenne", totalCoupons > 0 ? Math.round(report.bettingActivity.coupons.totalBetsAmount / totalCoupons) : 0, miseMoy, "Montant", period],
  ]);
  ws2["!cols"] = [{ wch: 20 }, { wch: 28 }, { wch: 20 }, { wch: 22 }, { wch: 12 }, { wch: 28 }];
  ws2["!autofilter"] = { ref: "A1:F1" };
  XLSX.utils.book_append_sheet(wb, ws2, "Données brutes");

  XLSX.writeFile(wb, `rapport_${new Date().toISOString().split("T")[0]}.xlsx`);
};

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportDisplay | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "deposits" | "bets" | "profit">("overview");

  useEffect(() => { loadReport(); }, []);

  const loadReport = async (showToast = false) => {
    try {
      setLoading(true);
      const data = await reportService.getReport();
      setReport(data);
      setError(null);
      if (showToast) toast.success("Rapport mis à jour");
    } catch (err) {
      setError("Erreur lors du chargement du rapport");
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => { setRefreshing(true); loadReport(true); };

  const handleExport = () => {
    if (!report) return;
    try {
      exportToExcel(report);
      toast.success("Rapport Excel exporté avec succès");
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'export");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader className="w-10 h-10 animate-spin text-[#006B3F] mx-auto mb-3" />
          <p className="text-sm text-[#64748B]">Chargement du rapport…</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-[#D21034] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#D21034] mb-3">{error}</p>
          <Button onClick={() => loadReport()} className="bg-[#006B3F] text-white hover:bg-[#005530]">
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview" as const,  label: "Vue d'ensemble" },
    { id: "deposits" as const,  label: "Dépôts & Retraits" },
    { id: "bets"     as const,  label: "Paris" },
    { id: "profit"   as const,  label: "Profits" },
  ];

  const totalDepRet = report.depositsWithdrawals.totalDeposits + report.depositsWithdrawals.totalWithdrawals;
  const roi = report.summary.totalBetsAmount > 0
    ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + "%" : "0%";
  const convRate = report.depositsWithdrawals.totalDeposits > 0
    ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "0%";
  const totalCoupons = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount;
  const miseMoy = totalCoupons > 0
    ? (report.bettingActivity.coupons.totalBetsAmount / totalCoupons).toLocaleString("fr-FR") + " FCFA" : "0 FCFA";

  return (
    <div className="space-y-6 bg-[#F8FAFC] min-h-screen p-6">

      {/* ── EN-TÊTE ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B]">Tableau de bord</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            {report.period.fromFormatted} — {report.period.toFormatted}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] border border-[#E2E8F0] bg-white rounded-lg px-3 py-2 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualiser
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#006B3F] rounded-lg px-3 py-2 hover:bg-[#005530] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Exporter Excel
          </button>
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Dépôts nets"   value={report.summary.netDepositsFormatted}      icon={Wallet}    iconBg="#E8F5EE" iconColor="#006B3F" badge="Solde"      badgeBg="#E8F5EE" badgeColor="#006B3F" />
        <StatCard title="Mises totales" value={report.summary.totalBetsAmountFormatted}  icon={BarChart2} iconBg="#EFF6FF" iconColor="#1D4ED8" badge="Paris"      badgeBg="#EFF6FF" badgeColor="#1D4ED8" />
        <StatCard title="Gains payés"   value={report.summary.totalGainsPaidFormatted}   icon={Award}     iconBg="#FFFBEA" iconColor="#B45309" badge="Remboursé"  badgeBg="#FFFBEA" badgeColor="#B45309" />
        <StatCard
          title="Bénéfice net"
          value={report.summary.netProfitFormatted}
          icon={report.summary.netProfit >= 0 ? TrendingUp : TrendingDown}
          iconBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
          iconColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"}
          badge={report.summary.winRate}
          badgeBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
          badgeColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"}
        />
      </div>

      {/* ── TABS ── */}
      <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-xl p-1 w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`text-xs font-semibold px-4 py-2 rounded-lg transition-colors ${
              activeTab === t.id ? "bg-[#006B3F] text-white" : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════ TAB : VUE D'ENSEMBLE ════════════════════════ */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Dépôts vs Retraits</SectionTitle>
            <div className="space-y-4 mt-4">
              <Bar label="Dépôts"   value={report.depositsWithdrawals.totalDeposits}    max={totalDepRet} color="#006B3F" />
              <Bar label="Retraits" value={report.depositsWithdrawals.totalWithdrawals} max={totalDepRet} color="#D21034" />
            </div>
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex justify-between items-center">
              <span className="text-sm font-semibold text-[#1E293B]">Dépôts nets</span>
              <span className="text-sm font-bold text-[#006B3F]">{report.depositsWithdrawals.netDepositsFormatted}</span>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Répartition des paris</SectionTitle>
            <div className="space-y-3 mt-4">
              {[
                { label: "Coupons", amount: report.bettingActivity.coupons.totalBetsAmountFormatted, win: report.bettingActivity.coupons.winCount, lose: report.bettingActivity.coupons.loseCount },
                { label: "Tournoi", amount: report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted, win: report.bettingActivity.tournoiCoupons.winCount, lose: report.bettingActivity.tournoiCoupons.loseCount },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B] mb-0.5">{item.label}</p>
                    <p className="text-base font-bold text-[#1E293B]">{item.amount}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#006B3F] font-semibold">{item.win} G</span>
                    <span className="text-xs text-[#64748B] mx-1">/</span>
                    <span className="text-xs text-[#D21034] font-semibold">{item.lose} P</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
              <Row label="(+) Dépôts"          value={report.netProfit.details.depositsFormatted}               valueColor="#006B3F" />
              <Row label="(-) Pertes coupons"   value={report.netProfit.details.couponsLossesFormatted}          valueColor="#D21034" />
              <Row label="(-) Pertes tournoi"   value={report.netProfit.details.tournoiCouponsLossesFormatted}   valueColor="#D21034" />
              <Row label="Bénéfice net" value={report.summary.netProfitFormatted}
                valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════ TAB : DÉPÔTS & RETRAITS ════════════════════════ */}
      {activeTab === "deposits" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#E8F5EE] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-[#006B3F]" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Dépôts</p>
            </div>
            <p className="text-2xl font-bold text-[#006B3F]">{report.depositsWithdrawals.totalDepositsFormatted}</p>
            <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.depositsCount} transactions</p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#FDEAEA] flex items-center justify-center">
                <ArrowDownRight className="w-4 h-4 text-[#D21034]" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Retraits</p>
            </div>
            <p className="text-2xl font-bold text-[#D21034]">{report.depositsWithdrawals.totalWithdrawalsFormatted}</p>
            <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.withdrawalsCount} transactions</p>
          </div>

          <div className="bg-[#006B3F] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-white/80">Dépôts nets</p>
            </div>
            <p className="text-2xl font-bold text-white">{report.depositsWithdrawals.netDepositsFormatted}</p>
            <p className="text-xs text-white/70 mt-1">Dépôts − Retraits</p>
          </div>

          <div className="md:col-span-3 bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Statistiques détaillées</SectionTitle>
            <Row label="Total dépôts"            value={report.depositsWithdrawals.totalDepositsFormatted}   valueColor="#006B3F" />
            <Row label="Nb transactions dépôts"  value={`${report.depositsWithdrawals.depositsCount} transactions`} />
            <Row label="Total retraits"           value={report.depositsWithdrawals.totalWithdrawalsFormatted} valueColor="#D21034" />
            <Row label="Nb transactions retraits" value={`${report.depositsWithdrawals.withdrawalsCount} transactions`} />
            <Row label="Dépôts nets" value={report.depositsWithdrawals.netDepositsFormatted}
              valueColor="#006B3F" bold borderTop />
          </div>
        </div>
      )}

      {/* ════════════════════════ TAB : PARIS ════════════════════════ */}
      {activeTab === "bets" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            {
              label: "Coupons normaux", tag: "Standard", tagBg: "#EFF6FF", tagColor: "#1D4ED8",
              amount: report.bettingActivity.coupons.totalBetsAmountFormatted,
              gains: report.bettingActivity.coupons.totalGainsPaidFormatted,
              pending: report.bettingActivity.coupons.pendingCount,
              win: report.bettingActivity.coupons.winCount,
              lose: report.bettingActivity.coupons.loseCount,
            },
            {
              label: "Coupons tournoi", tag: "Tournoi", tagBg: "#F5F3FF", tagColor: "#7C3AED",
              amount: report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted,
              gains: report.bettingActivity.tournoiCoupons.totalGainsPaidFormatted,
              pending: report.bettingActivity.tournoiCoupons.pendingCount,
              win: report.bettingActivity.tournoiCoupons.winCount,
              lose: report.bettingActivity.tournoiCoupons.loseCount,
            },
          ].map((c) => (
            <div key={c.label} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <SectionTitle>{c.label}</SectionTitle>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: c.tagBg, color: c.tagColor }}>{c.tag}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <p className="text-xs text-[#64748B] mb-0.5">Total mises</p>
                  <p className="text-lg font-bold text-[#1E293B]">{c.amount}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B] mb-0.5">Gains payés</p>
                  <p className="text-lg font-bold text-[#B45309]">{c.gains}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <ResultBadge count={c.pending} label="Attente" bg="#FFFBEA" color="#B45309" />
                <ResultBadge count={c.win}     label="Gagnés"  bg="#E8F5EE" color="#006B3F" />
                <ResultBadge count={c.lose}    label="Perdus"  bg="#FDEAEA" color="#D21034" />
              </div>
            </div>
          ))}

          <div className="lg:col-span-2 bg-white border-2 border-[#006B3F] rounded-xl p-5">
            <SectionTitle>Total combiné</SectionTitle>
            <div className="grid grid-cols-3 gap-4 mt-3">
              <div className="text-center p-3 bg-[#F8FAFC] rounded-lg">
                <p className="text-xs text-[#64748B] mb-1">Mises totales</p>
                <p className="text-base font-bold text-[#1E293B]">{report.bettingActivity.combined.totalBetsAmountFormatted}</p>
              </div>
              <div className="text-center p-3 bg-[#F8FAFC] rounded-lg">
                <p className="text-xs text-[#64748B] mb-1">Gains payés</p>
                <p className="text-base font-bold text-[#B45309]">{report.bettingActivity.combined.totalGainsPaidFormatted}</p>
              </div>
              <div className="text-center p-3 bg-[#E8F5EE] rounded-lg">
                <p className="text-xs text-[#006B3F] mb-1 font-medium">Profit</p>
                <p className="text-base font-bold text-[#006B3F]">{report.bettingActivity.combined.totalProfitFormatted}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════ TAB : PROFITS ════════════════════════ */}
      {activeTab === "profit" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Détail du bénéfice net</SectionTitle>
            <Row label="(+) Dépôts"         value={report.netProfit.details.depositsFormatted}               valueColor="#006B3F" />
            <Row label="(-) Pertes coupons"  value={report.netProfit.details.couponsLossesFormatted}          valueColor="#D21034" />
            <Row label="(-) Pertes tournoi"  value={report.netProfit.details.tournoiCouponsLossesFormatted}   valueColor="#D21034" />
            <Row label="= Bénéfice net" value={report.summary.netProfitFormatted}
              valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />
            <p className="text-xs text-[#64748B] mt-3">
              Taux de réussite : <span className="font-semibold text-[#1E293B]">{report.summary.winRate}</span>
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Indicateurs de performance</SectionTitle>
            <div className="space-y-3 mt-3">
              {[
                { icon: Percent,  bg: "#EFF6FF", color: "#1D4ED8",  label: "ROI",                              value: roi      },
                { icon: Activity, bg: "#E8F5EE", color: "#006B3F",  label: "Taux de conversion (dépôts→mises)", value: convRate },
                { icon: BarChart2,bg: "#FFFBEA", color: "#B45309",  label: "Mise moyenne par pari",             value: miseMoy  },
                { icon: Trophy,   bg: "#E8F5EE", color: "#006B3F",  label: "Taux de réussite",                  value: report.summary.winRate },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ backgroundColor: item.bg }}>
                      <item.icon className="w-3.5 h-3.5" style={{ color: item.color }} />
                    </div>
                    <span className="text-sm text-[#1E293B] font-medium">{item.label}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;