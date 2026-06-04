// // pages/admin/Dashboard.tsx
// import { useState, useEffect } from "react";
// import {
//   TrendingUp, TrendingDown, DollarSign, Award,
//   RefreshCw, Download, Wallet, ArrowUpRight,
//   ArrowDownRight, Loader, AlertCircle, Trophy,
//   BarChart2, Activity, Percent
// } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { toast } from "sonner";
// import * as XLSX from "xlsx";
// import { useReport } from "@/hooks/useAdminQueries";

// // Services
// import reportService from "@/api/services/reportService";

// // Types
// import { ReportDisplay } from "@/data/models/Report";

// // ─────────────────────────────────────────────
// // PALETTE
// // Vert    : #006B3F  (bg léger : #E8F5EE)
// // Rouge   : #D21034  (bg léger : #FDEAEA)
// // Jaune   : #FFCB00  (bg léger : #FFFBEA)
// // Bleu    : #1D4ED8  (bg léger : #EFF6FF)
// // Texte   : #1E293B
// // Gris    : #64748B / #F1F5F9 / #E2E8F0
// // ─────────────────────────────────────────────

// // ── STAT CARD ──────────────────────────────────
// const StatCard = ({
//   title, value, icon: Icon,
//   iconBg, iconColor, badge, badgeBg, badgeColor,
// }: {
//   title: string; value: string; icon: any;
//   iconBg: string; iconColor: string;
//   badge?: string; badgeBg?: string; badgeColor?: string;
// }) => (
//   <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col gap-4">
//     <div className="flex items-center justify-between">
//       <span className="text-xs font-semibold uppercase tracking-widest text-[#64748B]">{title}</span>
//       <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: iconBg }}>
//         <Icon className="w-4 h-4" style={{ color: iconColor }} />
//       </div>
//     </div>
//     <div className="flex items-end justify-between">
//       <p className="text-2xl font-bold text-[#1E293B] leading-none">{value}</p>
//       {badge && (
//         <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: badgeBg, color: badgeColor }}>
//           {badge}
//         </span>
//       )}
//     </div>
//   </div>
// );

// // ── SECTION TITLE ───────────────────────────────
// const SectionTitle = ({ children }: { children: React.ReactNode }) => (
//   <h2 className="text-xs font-bold uppercase tracking-widest text-[#64748B] mb-3">{children}</h2>
// );

// // ── ROW (label / valeur) ────────────────────────
// const Row = ({
//   label, value, valueColor = "#1E293B", bold = false, borderTop = false,
// }: {
//   label: string; value: string; valueColor?: string; bold?: boolean; borderTop?: boolean;
// }) => (
//   <div className={`flex items-center justify-between py-2.5 ${borderTop ? "border-t border-[#E2E8F0] mt-1" : "border-b border-[#F1F5F9]"}`}>
//     <span className={`text-sm ${bold ? "font-semibold text-[#1E293B]" : "text-[#64748B]"}`}>{label}</span>
//     <span className={`text-sm ${bold ? "font-bold" : "font-medium"}`} style={{ color: valueColor }}>{value}</span>
//   </div>
// );

// // ── RÉSULTAT BADGE ──────────────────────────────
// const ResultBadge = ({ count, label, bg, color }: { count: number; label: string; bg: string; color: string }) => (
//   <div className="flex flex-col items-center justify-center rounded-lg py-2.5 px-3" style={{ backgroundColor: bg }}>
//     <span className="text-xl font-bold" style={{ color }}>{count}</span>
//     <span className="text-xs font-medium mt-0.5" style={{ color }}>{label}</span>
//   </div>
// );

// // ── PROGRESS BAR ────────────────────────────────
// const Bar = ({ label, value, max, color }: { label: string; value: number; max: number; color: string }) => {
//   const pct = max > 0 ? Math.round((value / max) * 100) : 0;
//   return (
//     <div className="space-y-1.5">
//       <div className="flex justify-between text-xs">
//         <span className="text-[#64748B] font-medium">{label}</span>
//         <span className="font-semibold text-[#1E293B]">
//           {value.toLocaleString("fr-FR")} FCFA
//           <span className="text-[#64748B] font-normal ml-1">({pct}%)</span>
//         </span>
//       </div>
//       <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
//         <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
//       </div>
//     </div>
//   );
// };

// // ── EXPORT EXCEL ────────────────────────────────
// const exportToExcel = (report: ReportDisplay) => {
//   const wb = XLSX.utils.book_new();
//   const period = `${report.period.fromFormatted} – ${report.period.toFormatted}`;

//   const roi = report.summary.totalBetsAmount > 0
//     ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + "%"
//     : "0%";
//   const convRate = report.depositsWithdrawals.totalDeposits > 0
//     ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%"
//     : "0%";
//   const totalCoupons = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount;
//   const miseMoy = totalCoupons > 0
//     ? Math.round(report.bettingActivity.coupons.totalBetsAmount / totalCoupons).toLocaleString("fr-FR") + " FCFA"
//     : "0 FCFA";

//   // Feuille 1 : Résumé
//   const ws1 = XLSX.utils.aoa_to_sheet([
//     ["RAPPORT FINANCIER – TABLEAU DE BORD", "", "", ""],
//     [`Période : ${period}`, "", "", ""],
//     [`Exporté le : ${new Date().toLocaleDateString("fr-FR")}`, "", "", ""],
//     ["", "", "", ""],
//     ["INDICATEURS CLÉS", "", "", ""],
//     ["Indicateur", "Valeur", "", ""],
//     ["Dépôts nets", report.summary.netDepositsFormatted, "", ""],
//     ["Mises totales", report.summary.totalBetsAmountFormatted, "", ""],
//     ["Gains payés", report.summary.totalGainsPaidFormatted, "", ""],
//     ["Bénéfice net", report.summary.netProfitFormatted, "", ""],
//     ["Taux de réussite", report.summary.winRate, "", ""],
//     ["", "", "", ""],
//     ["DÉPÔTS & RETRAITS", "", "", ""],
//     ["Indicateur", "Montant (FCFA)", "Nb transactions", ""],
//     ["Total dépôts", report.depositsWithdrawals.totalDeposits, report.depositsWithdrawals.depositsCount, ""],
//     ["Total retraits", report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.withdrawalsCount, ""],
//     ["Dépôts nets", report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals, "", ""],
//     ["", "", "", ""],
//     ["ACTIVITÉ DES PARIS", "", "", ""],
//     ["Type", "Mises (FCFA)", "Gains payés (FCFA)", "G / P / Attente"],
//     ["Coupons normaux", report.bettingActivity.coupons.totalBetsAmount, report.bettingActivity.coupons.totalGainsPaid, `${report.bettingActivity.coupons.winCount} G · ${report.bettingActivity.coupons.loseCount} P · ${report.bettingActivity.coupons.pendingCount} Att.`],
//     ["Coupons tournoi", report.bettingActivity.tournoiCoupons.totalBetsAmount, report.bettingActivity.tournoiCoupons.totalGainsPaid, `${report.bettingActivity.tournoiCoupons.winCount} G · ${report.bettingActivity.tournoiCoupons.loseCount} P · ${report.bettingActivity.tournoiCoupons.pendingCount} Att.`],
//     ["TOTAL COMBINÉ", report.bettingActivity.combined.totalBetsAmount, report.bettingActivity.combined.totalGainsPaid, ""],
//     ["", "", "", ""],
//     ["BÉNÉFICE NET", "", "", ""],
//     ["Composante", "Montant (FCFA)", "Impact", ""],
//     ["(+) Dépôts", report.depositsWithdrawals.totalDeposits, "Entrée", ""],
//     ["(-) Pertes coupons", report.netProfit.details.couponsLosses, "Sortie", ""],
//     ["(-) Pertes tournoi", report.netProfit.details.tournoiCouponsLosses, "Sortie", ""],
//     ["= BÉNÉFICE NET", report.summary.netProfit, "Solde final", ""],
//     ["", "", "", ""],
//     ["INDICATEURS DE PERFORMANCE", "", "", ""],
//     ["Indicateur", "Valeur", "", ""],
//     ["ROI", roi, "", ""],
//     ["Taux de conversion dépôts → mises", convRate, "", ""],
//     ["Mise moyenne par pari", miseMoy, "", ""],
//     ["Taux de réussite", report.summary.winRate, "", ""],
//   ]);
//   ws1["!cols"] = [{ wch: 38 }, { wch: 22 }, { wch: 22 }, { wch: 26 }];
//   ws1["!merges"] = [
//     { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
//     { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
//     { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
//   ];
//   XLSX.utils.book_append_sheet(wb, ws1, "Résumé");

//   // Feuille 2 : Données brutes
//   const ws2 = XLSX.utils.aoa_to_sheet([
//     ["Catégorie", "Indicateur", "Valeur numérique", "Valeur formatée", "Type", "Période"],
//     ["Dépôts & Retraits", "Total dépôts", report.depositsWithdrawals.totalDeposits, report.depositsWithdrawals.totalDepositsFormatted, "Crédit", period],
//     ["Dépôts & Retraits", "Total retraits", report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.totalWithdrawalsFormatted, "Débit", period],
//     ["Dépôts & Retraits", "Nb dépôts", report.depositsWithdrawals.depositsCount, String(report.depositsWithdrawals.depositsCount), "Compte", period],
//     ["Dépôts & Retraits", "Nb retraits", report.depositsWithdrawals.withdrawalsCount, String(report.depositsWithdrawals.withdrawalsCount), "Compte", period],
//     ["Dépôts & Retraits", "Dépôts nets", report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.netDepositsFormatted, "Solde", period],
//     ["Paris – Coupons", "Mises totales", report.bettingActivity.coupons.totalBetsAmount, report.bettingActivity.coupons.totalBetsAmountFormatted, "Mise", period],
//     ["Paris – Coupons", "Gains payés", report.bettingActivity.coupons.totalGainsPaid, report.bettingActivity.coupons.totalGainsPaidFormatted, "Gain", period],
//     ["Paris – Coupons", "Gagnés", report.bettingActivity.coupons.winCount, String(report.bettingActivity.coupons.winCount), "Résultat", period],
//     ["Paris – Coupons", "Perdus", report.bettingActivity.coupons.loseCount, String(report.bettingActivity.coupons.loseCount), "Résultat", period],
//     ["Paris – Coupons", "En attente", report.bettingActivity.coupons.pendingCount, String(report.bettingActivity.coupons.pendingCount), "Résultat", period],
//     ["Paris – Tournoi", "Mises totales", report.bettingActivity.tournoiCoupons.totalBetsAmount, report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted, "Mise", period],
//     ["Paris – Tournoi", "Gains payés", report.bettingActivity.tournoiCoupons.totalGainsPaid, report.bettingActivity.tournoiCoupons.totalGainsPaidFormatted, "Gain", period],
//     ["Paris – Tournoi", "Gagnés", report.bettingActivity.tournoiCoupons.winCount, String(report.bettingActivity.tournoiCoupons.winCount), "Résultat", period],
//     ["Paris – Tournoi", "Perdus", report.bettingActivity.tournoiCoupons.loseCount, String(report.bettingActivity.tournoiCoupons.loseCount), "Résultat", period],
//     ["Paris – Tournoi", "En attente", report.bettingActivity.tournoiCoupons.pendingCount, String(report.bettingActivity.tournoiCoupons.pendingCount), "Résultat", period],
//     ["Bénéfice", "Dépôts", report.depositsWithdrawals.totalDeposits, report.netProfit.details.depositsFormatted, "Entrée", period],
//     ["Bénéfice", "Pertes coupons", report.netProfit.details.couponsLosses, report.netProfit.details.couponsLossesFormatted, "Sortie", period],
//     ["Bénéfice", "Pertes tournoi", report.netProfit.details.tournoiCouponsLosses, report.netProfit.details.tournoiCouponsLossesFormatted, "Sortie", period],
//     ["Bénéfice", "Bénéfice net", report.summary.netProfit, report.summary.netProfitFormatted, "Solde", period],
//     ["Performance", "ROI", report.summary.totalBetsAmount > 0 ? report.summary.netProfit / report.summary.totalBetsAmount : 0, roi, "Ratio", period],
//     ["Performance", "Taux de réussite", report.summary.winRate, report.summary.winRate, "Ratio", period],
//     ["Performance", "Mise moyenne", totalCoupons > 0 ? Math.round(report.bettingActivity.coupons.totalBetsAmount / totalCoupons) : 0, miseMoy, "Montant", period],
//   ]);
//   ws2["!cols"] = [{ wch: 20 }, { wch: 28 }, { wch: 20 }, { wch: 22 }, { wch: 12 }, { wch: 28 }];
//   ws2["!autofilter"] = { ref: "A1:F1" };
//   XLSX.utils.book_append_sheet(wb, ws2, "Données brutes");

//   XLSX.writeFile(wb, `rapport_${new Date().toISOString().split("T")[0]}.xlsx`);
// };

// // ─────────────────────────────────────────────
// // COMPOSANT PRINCIPAL
// // ─────────────────────────────────────────────
// const AdminDashboard = () => {
//   const { data: report, isLoading, isError, error, refetch, isFetching } = useReport();
//   const [refreshing, setRefreshing] = useState(false);
//   const [activeTab, setActiveTab] = useState<"overview" | "deposits" | "bets" | "profit">("overview");

//   const loadReport = async (showToast = false) => {
//     setRefreshing(true);
//     try {
//       await refetch();
//       if (showToast) toast.success("Rapport mis à jour");
//     } finally {
//       setRefreshing(false);
//     }
//   };

//   const handleRefresh = () => { loadReport(true); };

//   const handleExport = () => {
//     if (!report) return;
//     try {
//       exportToExcel(report);
//       toast.success("Rapport Excel exporté avec succès");
//     } catch (err) {
//       console.error(err);
//       toast.error("Erreur lors de l'export");
//     }
//   };

//   if (isLoading) {
//     return (
//       <div className="flex items-center justify-center min-h-[400px]">
//         <div className="text-center">
//           <Loader className="w-10 h-10 animate-spin text-[#006B3F] mx-auto mb-3" />
//           <p className="text-sm text-[#64748B]">Chargement du rapport…</p>
//         </div>
//       </div>
//     );
//   }

//   if (isError || !report) {
//     return (
//       <div className="flex items-center justify-center min-h-[400px]">
//         <div className="text-center">
//           <AlertCircle className="w-10 h-10 text-[#D21034] mx-auto mb-3" />
//           <p className="text-sm font-medium text-[#D21034] mb-3">{error?.message ?? 'Erreur lors du chargement du rapport'}</p>
//           <Button onClick={() => loadReport()} className="bg-[#006B3F] text-white hover:bg-[#005530]">
//             Réessayer
//           </Button>
//         </div>
//       </div>
//     );
//   }

//   const tabs = [
//     { id: "overview" as const,  label: "Vue d'ensemble" },
//     { id: "deposits" as const,  label: "Dépôts & Retraits" },
//     { id: "bets"     as const,  label: "Paris" },
//     { id: "profit"   as const,  label: "Profits" },
//   ];

//   const totalDepRet = report.depositsWithdrawals.totalDeposits + report.depositsWithdrawals.totalWithdrawals;
//   const roi = report.summary.totalBetsAmount > 0
//     ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + "%" : "0%";
//   const convRate = report.depositsWithdrawals.totalDeposits > 0
//     ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "0%";
//   const totalCoupons = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount;
//   const miseMoy = totalCoupons > 0
//     ? (report.bettingActivity.coupons.totalBetsAmount / totalCoupons).toLocaleString("fr-FR") + " FCFA" : "0 FCFA";

//   return (
//     <div className="space-y-6 bg-[#F8FAFC] min-h-screen p-6">

//       {/* ── EN-TÊTE ── */}
//       <div className="flex items-start justify-between">
//         <div>
//           <h1 className="text-xl font-bold text-[#1E293B]">Tableau de bord</h1>
//           <p className="text-xs text-[#64748B] mt-0.5">
//             {report.period.fromFormatted} — {report.period.toFormatted}
//           </p>
//         </div>
//         <div className="flex items-center gap-2">
//           <button
//             onClick={handleRefresh}
//             disabled={refreshing}
//             className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] border border-[#E2E8F0] bg-white rounded-lg px-3 py-2 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors"
//           >
//             <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
//             Actualiser
//           </button>
//           <button
//             onClick={handleExport}
//             className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#006B3F] rounded-lg px-3 py-2 hover:bg-[#005530] transition-colors"
//           >
//             <Download className="w-3.5 h-3.5" />
//             Exporter Excel
//           </button>
//         </div>
//       </div>

//       {/* ── KPI CARDS ── */}
//       <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
//         <StatCard title="Dépôts nets"   value={report.summary.netDepositsFormatted}      icon={Wallet}    iconBg="#E8F5EE" iconColor="#006B3F" badge="Solde"      badgeBg="#E8F5EE" badgeColor="#006B3F" />
//         <StatCard title="Mises totales" value={report.summary.totalBetsAmountFormatted}  icon={BarChart2} iconBg="#EFF6FF" iconColor="#1D4ED8" badge="Paris"      badgeBg="#EFF6FF" badgeColor="#1D4ED8" />
//         <StatCard title="Gains payés"   value={report.summary.totalGainsPaidFormatted}   icon={Award}     iconBg="#FFFBEA" iconColor="#B45309" badge="Remboursé"  badgeBg="#FFFBEA" badgeColor="#B45309" />
//         <StatCard
//           title="Bénéfice net"
//           value={report.summary.netProfitFormatted}
//           icon={report.summary.netProfit >= 0 ? TrendingUp : TrendingDown}
//           iconBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
//           iconColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"}
//           badge={report.summary.winRate}
//           badgeBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
//           badgeColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"}
//         />
//       </div>

//       {/* ── TABS ── */}
//       <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-xl p-1 w-fit">
//         {tabs.map((t) => (
//           <button
//             key={t.id}
//             onClick={() => setActiveTab(t.id)}
//             className={`text-xs font-semibold px-4 py-2 rounded-lg transition-colors ${
//               activeTab === t.id ? "bg-[#006B3F] text-white" : "text-[#64748B] hover:text-[#1E293B]"
//             }`}
//           >
//             {t.label}
//           </button>
//         ))}
//       </div>

//       {/* ════════════════════════ TAB : VUE D'ENSEMBLE ════════════════════════ */}
//       {activeTab === "overview" && (
//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

//           <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <SectionTitle>Dépôts vs Retraits</SectionTitle>
//             <div className="space-y-4 mt-4">
//               <Bar label="Dépôts"   value={report.depositsWithdrawals.totalDeposits}    max={totalDepRet} color="#006B3F" />
//               <Bar label="Retraits" value={report.depositsWithdrawals.totalWithdrawals} max={totalDepRet} color="#D21034" />
//             </div>
//             <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex justify-between items-center">
//               <span className="text-sm font-semibold text-[#1E293B]">Dépôts nets</span>
//               <span className="text-sm font-bold text-[#006B3F]">{report.depositsWithdrawals.netDepositsFormatted}</span>
//             </div>
//           </div>

//           <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <SectionTitle>Répartition des paris</SectionTitle>
//             <div className="space-y-3 mt-4">
//               {[
//                 { label: "Coupons", amount: report.bettingActivity.coupons.totalBetsAmountFormatted, win: report.bettingActivity.coupons.winCount, lose: report.bettingActivity.coupons.loseCount },
//                 { label: "Tournoi", amount: report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted, win: report.bettingActivity.tournoiCoupons.winCount, lose: report.bettingActivity.tournoiCoupons.loseCount },
//               ].map((item) => (
//                 <div key={item.label} className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
//                   <div>
//                     <p className="text-xs font-semibold text-[#64748B] mb-0.5">{item.label}</p>
//                     <p className="text-base font-bold text-[#1E293B]">{item.amount}</p>
//                   </div>
//                   <div className="text-right">
//                     <span className="text-xs text-[#006B3F] font-semibold">{item.win} G</span>
//                     <span className="text-xs text-[#64748B] mx-1">/</span>
//                     <span className="text-xs text-[#D21034] font-semibold">{item.lose} P</span>
//                   </div>
//                 </div>
//               ))}
//             </div>
//             <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
//               <Row label="(+) Dépôts"          value={report.netProfit.details.depositsFormatted}               valueColor="#006B3F" />
//               <Row label="(-) Pertes coupons"   value={report.netProfit.details.couponsLossesFormatted}          valueColor="#D21034" />
//               <Row label="(-) Pertes tournoi"   value={report.netProfit.details.tournoiCouponsLossesFormatted}   valueColor="#D21034" />
//               <Row label="Bénéfice net" value={report.summary.netProfitFormatted}
//                 valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />
//             </div>
//           </div>
//         </div>
//       )}

//       {/* ════════════════════════ TAB : DÉPÔTS & RETRAITS ════════════════════════ */}
//       {activeTab === "deposits" && (
//         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//           <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <div className="flex items-center gap-2 mb-3">
//               <div className="w-8 h-8 rounded-lg bg-[#E8F5EE] flex items-center justify-center">
//                 <ArrowUpRight className="w-4 h-4 text-[#006B3F]" />
//               </div>
//               <p className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Dépôts</p>
//             </div>
//             <p className="text-2xl font-bold text-[#006B3F]">{report.depositsWithdrawals.totalDepositsFormatted}</p>
//             <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.depositsCount} transactions</p>
//           </div>

//           <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <div className="flex items-center gap-2 mb-3">
//               <div className="w-8 h-8 rounded-lg bg-[#FDEAEA] flex items-center justify-center">
//                 <ArrowDownRight className="w-4 h-4 text-[#D21034]" />
//               </div>
//               <p className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Retraits</p>
//             </div>
//             <p className="text-2xl font-bold text-[#D21034]">{report.depositsWithdrawals.totalWithdrawalsFormatted}</p>
//             <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.withdrawalsCount} transactions</p>
//           </div>

//           <div className="bg-[#006B3F] rounded-xl p-5">
//             <div className="flex items-center gap-2 mb-3">
//               <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
//                 <Wallet className="w-4 h-4 text-white" />
//               </div>
//               <p className="text-xs font-bold uppercase tracking-widest text-white/80">Dépôts nets</p>
//             </div>
//             <p className="text-2xl font-bold text-white">{report.depositsWithdrawals.netDepositsFormatted}</p>
//             <p className="text-xs text-white/70 mt-1">Dépôts − Retraits</p>
//           </div>

//           <div className="md:col-span-3 bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <SectionTitle>Statistiques détaillées</SectionTitle>
//             <Row label="Total dépôts"            value={report.depositsWithdrawals.totalDepositsFormatted}   valueColor="#006B3F" />
//             <Row label="Nb transactions dépôts"  value={`${report.depositsWithdrawals.depositsCount} transactions`} />
//             <Row label="Total retraits"           value={report.depositsWithdrawals.totalWithdrawalsFormatted} valueColor="#D21034" />
//             <Row label="Nb transactions retraits" value={`${report.depositsWithdrawals.withdrawalsCount} transactions`} />
//             <Row label="Dépôts nets" value={report.depositsWithdrawals.netDepositsFormatted}
//               valueColor="#006B3F" bold borderTop />
//           </div>
//         </div>
//       )}

//       {/* ════════════════════════ TAB : PARIS ════════════════════════ */}
//       {activeTab === "bets" && (
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//           {[
//             {
//               label: "Coupons normaux", tag: "Standard", tagBg: "#EFF6FF", tagColor: "#1D4ED8",
//               amount: report.bettingActivity.coupons.totalBetsAmountFormatted,
//               gains: report.bettingActivity.coupons.totalGainsPaidFormatted,
//               pending: report.bettingActivity.coupons.pendingCount,
//               win: report.bettingActivity.coupons.winCount,
//               lose: report.bettingActivity.coupons.loseCount,
//             },
//             {
//               label: "Coupons tournoi", tag: "Tournoi", tagBg: "#F5F3FF", tagColor: "#7C3AED",
//               amount: report.bettingActivity.tournoiCoupons.totalBetsAmountFormatted,
//               gains: report.bettingActivity.tournoiCoupons.totalGainsPaidFormatted,
//               pending: report.bettingActivity.tournoiCoupons.pendingCount,
//               win: report.bettingActivity.tournoiCoupons.winCount,
//               lose: report.bettingActivity.tournoiCoupons.loseCount,
//             },
//           ].map((c) => (
//             <div key={c.label} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//               <div className="flex items-center justify-between mb-4">
//                 <SectionTitle>{c.label}</SectionTitle>
//                 <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: c.tagBg, color: c.tagColor }}>{c.tag}</span>
//               </div>
//               <div className="grid grid-cols-2 gap-3 mb-4">
//                 <div>
//                   <p className="text-xs text-[#64748B] mb-0.5">Total mises</p>
//                   <p className="text-lg font-bold text-[#1E293B]">{c.amount}</p>
//                 </div>
//                 <div>
//                   <p className="text-xs text-[#64748B] mb-0.5">Gains payés</p>
//                   <p className="text-lg font-bold text-[#B45309]">{c.gains}</p>
//                 </div>
//               </div>
//               <div className="grid grid-cols-3 gap-2">
//                 <ResultBadge count={c.pending} label="Attente" bg="#FFFBEA" color="#B45309" />
//                 <ResultBadge count={c.win}     label="Gagnés"  bg="#E8F5EE" color="#006B3F" />
//                 <ResultBadge count={c.lose}    label="Perdus"  bg="#FDEAEA" color="#D21034" />
//               </div>
//             </div>
//           ))}

//           <div className="lg:col-span-2 bg-white border-2 border-[#006B3F] rounded-xl p-5">
//             <SectionTitle>Total combiné</SectionTitle>
//             <div className="grid grid-cols-3 gap-4 mt-3">
//               <div className="text-center p-3 bg-[#F8FAFC] rounded-lg">
//                 <p className="text-xs text-[#64748B] mb-1">Mises totales</p>
//                 <p className="text-base font-bold text-[#1E293B]">{report.bettingActivity.combined.totalBetsAmountFormatted}</p>
//               </div>
//               <div className="text-center p-3 bg-[#F8FAFC] rounded-lg">
//                 <p className="text-xs text-[#64748B] mb-1">Gains payés</p>
//                 <p className="text-base font-bold text-[#B45309]">{report.bettingActivity.combined.totalGainsPaidFormatted}</p>
//               </div>
//               <div className="text-center p-3 bg-[#E8F5EE] rounded-lg">
//                 <p className="text-xs text-[#006B3F] mb-1 font-medium">Profit</p>
//                 <p className="text-base font-bold text-[#006B3F]">{report.bettingActivity.combined.totalProfitFormatted}</p>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* ════════════════════════ TAB : PROFITS ════════════════════════ */}
//       {activeTab === "profit" && (
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

//           <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <SectionTitle>Détail du bénéfice net</SectionTitle>
//             <Row label="(+) Dépôts"         value={report.netProfit.details.depositsFormatted}               valueColor="#006B3F" />
//             <Row label="(-) Pertes coupons"  value={report.netProfit.details.couponsLossesFormatted}          valueColor="#D21034" />
//             <Row label="(-) Pertes tournoi"  value={report.netProfit.details.tournoiCouponsLossesFormatted}   valueColor="#D21034" />
//             <Row label="= Bénéfice net" value={report.summary.netProfitFormatted}
//               valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />
//             <p className="text-xs text-[#64748B] mt-3">
//               Taux de réussite : <span className="font-semibold text-[#1E293B]">{report.summary.winRate}</span>
//             </p>
//           </div>

//           <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
//             <SectionTitle>Indicateurs de performance</SectionTitle>
//             <div className="space-y-3 mt-3">
//               {[
//                 { icon: Percent,  bg: "#EFF6FF", color: "#1D4ED8",  label: "ROI",                              value: roi      },
//                 { icon: Activity, bg: "#E8F5EE", color: "#006B3F",  label: "Taux de conversion (dépôts→mises)", value: convRate },
//                 { icon: BarChart2,bg: "#FFFBEA", color: "#B45309",  label: "Mise moyenne par pari",             value: miseMoy  },
//                 { icon: Trophy,   bg: "#E8F5EE", color: "#006B3F",  label: "Taux de réussite",                  value: report.summary.winRate },
//               ].map((item) => (
//                 <div key={item.label} className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
//                   <div className="flex items-center gap-2">
//                     <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ backgroundColor: item.bg }}>
//                       <item.icon className="w-3.5 h-3.5" style={{ color: item.color }} />
//                     </div>
//                     <span className="text-sm text-[#1E293B] font-medium">{item.label}</span>
//                   </div>
//                   <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       )}

//     </div>
//   );
// };

// export default AdminDashboard;




// pages/admin/Dashboard.tsx
import { useState } from "react";
import {
  TrendingUp, TrendingDown, DollarSign, Award,
  RefreshCw, Download, Wallet, ArrowUpRight,
  ArrowDownRight, Loader, AlertCircle, Trophy,
  BarChart2, Activity, Percent, Target, Ticket,
  CreditCard, ChevronRight,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale,
  Title, Tooltip, Legend, Filler,
} from "chart.js";
import { Bar, Line, Doughnut, Radar } from "react-chartjs-2";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { useReport } from "@/hooks/useAdminQueries";
import { ReportDisplay } from "@/data/models/Report";

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale,
  Title, Tooltip, Legend, Filler
);

// ─────────────────────────────────────────────
// PALETTE
// Vert    : #006B3F  (bg léger : #E8F5EE)
// Rouge   : #D21034  (bg léger : #FDEAEA)
// Jaune   : #FFCB00  (bg léger : #FFFBEA)
// Bleu    : #1D4ED8  (bg léger : #EFF6FF)
// Violet  : #7C3AED  (bg léger : #F5F3FF)
// Texte   : #1E293B
// Gris    : #64748B / #F1F5F9 / #E2E8F0
// ─────────────────────────────────────────────

type Tab = "overview" | "deposits" | "bets" | "profit" | "performance";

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

  const ws1 = XLSX.utils.aoa_to_sheet([
    ["RAPPORT FINANCIER – TABLEAU DE BORD", "", "", ""],
    [`Période : ${period}`, "", "", ""],
    [`Exporté le : ${new Date().toLocaleDateString("fr-FR")}`, "", "", ""],
    ["", "", "", ""],
    ["INDICATEURS CLÉS", "", "", ""],
    ["Indicateur", "Valeur"],
    ["Dépôts nets", report.summary.netDepositsFormatted],
    ["Mises totales", report.summary.totalBetsAmountFormatted],
    ["Gains payés", report.summary.totalGainsPaidFormatted],
    ["Bénéfice net", report.summary.netProfitFormatted],
    ["Taux de réussite", report.summary.winRate],
    ["ROI", roi],
    ["Taux de conversion", convRate],
    ["Mise moyenne", miseMoy],
    ["", ""],
    ["DÉPÔTS & RETRAITS", "", "", ""],
    ["Indicateur", "Montant (FCFA)", "Nb transactions"],
    ["Total dépôts", report.depositsWithdrawals.totalDeposits, report.depositsWithdrawals.depositsCount],
    ["Total retraits", report.depositsWithdrawals.totalWithdrawals, report.depositsWithdrawals.withdrawalsCount],
    ["Dépôts nets", report.depositsWithdrawals.totalDeposits - report.depositsWithdrawals.totalWithdrawals],
    ["", ""],
    ["ACTIVITÉ DES PARIS", "", "", ""],
    ["Type", "Mises (FCFA)", "Gains payés (FCFA)", "Gagnés", "Perdus", "Attente"],
    ["Coupons normaux", report.bettingActivity.coupons.totalBetsAmount, report.bettingActivity.coupons.totalGainsPaid, report.bettingActivity.coupons.winCount, report.bettingActivity.coupons.loseCount, report.bettingActivity.coupons.pendingCount],
    ["Coupons tournoi", report.bettingActivity.tournoiCoupons.totalBetsAmount, report.bettingActivity.tournoiCoupons.totalGainsPaid, report.bettingActivity.tournoiCoupons.winCount, report.bettingActivity.tournoiCoupons.loseCount, report.bettingActivity.tournoiCoupons.pendingCount],
  ]);
  ws1["!cols"] = [{ wch: 38 }, { wch: 22 }, { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, ws1, "Résumé");
  XLSX.writeFile(wb, `rapport_${new Date().toISOString().split("T")[0]}.xlsx`);
};

// ── KPI CARD ────────────────────────────────────
const KpiCard = ({
  title, value, icon: Icon, iconBg, iconColor,
  badge, badgeBg, badgeColor, sub,
}: {
  title: string; value: string; icon: any;
  iconBg: string; iconColor: string;
  badge?: string; badgeBg?: string; badgeColor?: string;
  sub?: string;
}) => (
  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">{title}</span>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: iconBg }}>
        <Icon className="w-4 h-4" style={{ color: iconColor }} />
      </div>
    </div>
    <div>
      <p className="text-xl font-bold text-[#1E293B] leading-none mb-1">{value}</p>
      {sub && <p className="text-[11px] text-[#64748B]">{sub}</p>}
      {badge && (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 inline-block"
          style={{ backgroundColor: badgeBg, color: badgeColor }}>
          {badge}
        </span>
      )}
    </div>
  </div>
);

// ── SECTION TITLE ───────────────────────────────
const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#64748B] mb-3">{children}</h3>
);

// ── ROW ─────────────────────────────────────────
const Row = ({
  label, value, valueColor = "#1E293B", bold = false, borderTop = false,
}: {
  label: string; value: string; valueColor?: string; bold?: boolean; borderTop?: boolean;
}) => (
  <div className={`flex items-center justify-between py-2.5 ${borderTop
    ? "border-t border-[#E2E8F0] mt-1"
    : "border-b border-[#F1F5F9]"}`}>
    <span className={`text-sm ${bold ? "font-semibold text-[#1E293B]" : "text-[#64748B]"}`}>{label}</span>
    <span className={`text-sm ${bold ? "font-bold" : "font-medium"}`} style={{ color: valueColor }}>{value}</span>
  </div>
);

// ── PILL ────────────────────────────────────────
const Pill = ({
  children, color = "green",
}: {
  children: React.ReactNode;
  color?: "green" | "red" | "blue" | "yellow" | "purple";
}) => {
  const map = {
    green:  { bg: "#E8F5EE", text: "#005530" },
    red:    { bg: "#FDEAEA", text: "#A32D2D" },
    blue:   { bg: "#EFF6FF", text: "#1D4ED8" },
    yellow: { bg: "#FFFBEA", text: "#854F0B" },
    purple: { bg: "#F5F3FF", text: "#7C3AED" },
  };
  return (
    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
      style={{ backgroundColor: map[color].bg, color: map[color].text }}>
      {children}
    </span>
  );
};

// ── PROGRESS BAR ────────────────────────────────
const ProgressBar = ({
  label, value, max, color, formatted,
}: {
  label: string; value: number; max: number; color: string; formatted: string;
}) => {
  const pct = max > 0 ? Math.min(Math.round((value / max) * 100), 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-[#64748B] font-medium">{label}</span>
        <span className="font-semibold text-[#1E293B]">
          {formatted}
          <span className="text-[#64748B] font-normal ml-1">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
};

// ── STAT BOX ────────────────────────────────────
const StatBox = ({
  label, value, color = "#1E293B",
}: {
  label: string; value: string | number; color?: string;
}) => (
  <div className="flex flex-col items-center justify-center bg-[#F8FAFC] rounded-lg py-3 px-2">
    <span className="text-xl font-bold" style={{ color }}>{value}</span>
    <span className="text-[11px] text-[#64748B] mt-0.5 text-center">{label}</span>
  </div>
);

// ── PERF ITEM ───────────────────────────────────
const PerfItem = ({
  icon: Icon, iconBg, iconColor, label, value, valueColor,
}: {
  icon: any; iconBg: string; iconColor: string;
  label: string; value: string; valueColor: string;
}) => (
  <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ backgroundColor: iconBg }}>
        <Icon className="w-4 h-4" style={{ color: iconColor }} />
      </div>
      <span className="text-sm text-[#1E293B] font-medium">{label}</span>
    </div>
    <span className="text-sm font-bold" style={{ color: valueColor }}>{value}</span>
  </div>
);

// ── SCORECARD ROW ───────────────────────────────
const ScorecardRow = ({
  indicator, actual, target, diff, status,
}: {
  indicator: string; actual: string; target: string;
  diff: string; status: "ok" | "warn" | "fail";
}) => {
  const pill = status === "ok"
    ? <Pill color="green">Dépassé</Pill>
    : status === "warn"
    ? <Pill color="yellow">À surveiller</Pill>
    : <Pill color="red">En dessous</Pill>;
  const diffColor = status === "fail" ? "#D21034" : "#006B3F";
  return (
    <tr className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]">
      <td className="py-2.5 px-3 text-sm text-[#1E293B]">{indicator}</td>
      <td className="py-2.5 px-3 text-sm font-semibold text-[#1E293B]">{actual}</td>
      <td className="py-2.5 px-3 text-sm text-[#64748B]">{target}</td>
      <td className="py-2.5 px-3 text-sm font-semibold" style={{ color: diffColor }}>{diff}</td>
      <td className="py-2.5 px-3">{pill}</td>
    </tr>
  );
};

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
const AdminDashboard = () => {
  const { data: report, isLoading, isError, error, refetch } = useReport();
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const loadReport = async (showToast = false) => {
    setRefreshing(true);
    try {
      await refetch();
      if (showToast) toast.success("Rapport mis à jour");
    } finally {
      setRefreshing(false);
    }
  };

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

  // ── Loading ──
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader className="w-10 h-10 animate-spin text-[#006B3F] mx-auto mb-3" />
          <p className="text-sm text-[#64748B]">Chargement du rapport…</p>
        </div>
      </div>
    );
  }

  // ── Error ──
  if (isError || !report) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-[#D21034] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#D21034] mb-3">
            {error?.message ?? "Erreur lors du chargement du rapport"}
          </p>
          <Button onClick={() => loadReport()} className="bg-[#006B3F] text-white hover:bg-[#005530]">
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  // ── Computed values ──
  const roi = report.summary.totalBetsAmount > 0
    ? ((report.summary.netProfit / report.summary.totalBetsAmount) * 100).toFixed(1) + "%"
    : "0%";
  const roiNum = report.summary.totalBetsAmount > 0
    ? (report.summary.netProfit / report.summary.totalBetsAmount) * 100
    : 0;
  const convRate = report.depositsWithdrawals.totalDeposits > 0
    ? ((report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%"
    : "0%";
  const convRateNum = report.depositsWithdrawals.totalDeposits > 0
    ? (report.summary.totalBetsAmount / report.depositsWithdrawals.totalDeposits) * 100
    : 0;
  const totalCoupons = report.bettingActivity.coupons.winCount + report.bettingActivity.coupons.loseCount;
  const miseMoy = totalCoupons > 0
    ? Math.round(report.bettingActivity.coupons.totalBetsAmount / totalCoupons).toLocaleString("fr-FR") + " FCFA"
    : "0 FCFA";
  const totalDepRet = report.depositsWithdrawals.totalDeposits + report.depositsWithdrawals.totalWithdrawals;
  const totalCouponsAll =
    report.bettingActivity.coupons.winCount +
    report.bettingActivity.coupons.loseCount +
    report.bettingActivity.coupons.pendingCount +
    report.bettingActivity.tournoiCoupons.winCount +
    report.bettingActivity.tournoiCoupons.loseCount +
    report.bettingActivity.tournoiCoupons.pendingCount;
  const winRateNum = totalCoupons > 0
    ? (report.bettingActivity.coupons.winCount / totalCoupons) * 100
    : 0;
  const marginNum = report.bettingActivity.combined.totalBetsAmount > 0
    ? ((report.bettingActivity.combined.totalBetsAmount - report.bettingActivity.combined.totalGainsPaid)
      / report.bettingActivity.combined.totalBetsAmount) * 100
    : 0;

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview",    label: "Vue d'ensemble" },
    { id: "deposits",    label: "Dépôts & Retraits" },
    { id: "bets",        label: "Paris" },
    { id: "profit",      label: "Profits" },
    { id: "performance", label: "Performance" },
  ];

  // ── Chart.js defaults ──
  const chartDefaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  // ── Monthly flux chart (Bar) ──
  const monthlyChartData = {
    labels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"],
    datasets: [
      {
        label: "Mises",
        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, report.summary.totalBetsAmount],
        backgroundColor: "#185FA5CC",
        borderRadius: 4,
        barPercentage: 0.5,
      },
      {
        label: "Gains payés",
        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, report.summary.totalGainsPaid],
        backgroundColor: "#FFCB00CC",
        borderRadius: 4,
        barPercentage: 0.5,
      },
    ],
  };

  // ── Doughnut (répartition paris) ──
  const betsTotal = report.bettingActivity.coupons.totalBetsAmount + report.bettingActivity.tournoiCoupons.totalBetsAmount;
  const couponsRatio = betsTotal > 0
    ? Math.round((report.bettingActivity.coupons.totalBetsAmount / betsTotal) * 100) : 74;
  const tournoiRatio = 100 - couponsRatio;
  const doughnutData = {
    labels: ["Coupons normaux", "Coupons tournoi"],
    datasets: [{
      data: [couponsRatio, tournoiRatio],
      backgroundColor: ["#185FA5", "#7C3AED"],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  };

  // ── Bar groupé résultats ──
  const resultsData = {
    labels: ["Normaux", "Tournoi"],
    datasets: [
      {
        label: "Gagnés",
        data: [report.bettingActivity.coupons.winCount, report.bettingActivity.tournoiCoupons.winCount],
        backgroundColor: "#006B3F",
        borderRadius: 4,
        barPercentage: 0.6,
      },
      {
        label: "Perdus",
        data: [report.bettingActivity.coupons.loseCount, report.bettingActivity.tournoiCoupons.loseCount],
        backgroundColor: "#D21034",
        borderRadius: 4,
        barPercentage: 0.6,
      },
      {
        label: "Attente",
        data: [report.bettingActivity.coupons.pendingCount, report.bettingActivity.tournoiCoupons.pendingCount],
        backgroundColor: "#FFCB00",
        borderRadius: 4,
        barPercentage: 0.6,
      },
    ],
  };

  // ── Waterfall (waterfall simulé en bar) ──
  const waterfallData = {
    labels: ["(+) Dépôts", "(−) Pertes\nCoupons", "(−) Pertes\nTournoi", "= Bénéfice\nnet"],
    datasets: [{
      label: "Montant",
      data: [
        report.depositsWithdrawals.totalDeposits,
        report.netProfit.details.couponsLosses,
        report.netProfit.details.tournoiCouponsLosses,
        report.summary.netProfit,
      ],
      backgroundColor: [
        "#006B3F",
        "#D21034",
        "#D21034",
        report.summary.netProfit >= 0 ? "#185FA5" : "#D21034",
      ],
      borderRadius: 4,
      barPercentage: 0.55,
    }],
  };

  // ── Line dépôts (simulé) ──
  const depLineData = {
    labels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"],
    datasets: [{
      label: "Dépôts",
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, report.depositsWithdrawals.totalDeposits],
      borderColor: "#006B3F",
      backgroundColor: "rgba(0,107,63,.08)",
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: "#006B3F",
    }],
  };

  // ── Radar performance ──
  const radarData = {
    labels: ["ROI", "Win rate", "Conversion", "Marge", "Engagement", "Rétention"],
    datasets: [{
      label: "Performance",
      data: [
        Math.min(roiNum * 2, 100),
        Math.min(winRateNum, 100),
        Math.min(convRateNum, 100),
        Math.min(marginNum * 2, 100),
        68,
        72,
      ],
      borderColor: "#006B3F",
      backgroundColor: "rgba(0,107,63,.15)",
      pointBackgroundColor: "#006B3F",
      pointRadius: 4,
    }],
  };

  return (
    <div className="space-y-5 bg-[#F8FAFC] min-h-screen p-5">

      {/* ── EN-TÊTE ── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#1E293B]">Tableau de bord analytique</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            {report.period.fromFormatted} — {report.period.toFormatted}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadReport(true)}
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

      {/* ── KPI GRID (8 cartes) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <KpiCard title="Dépôts nets"   value={report.summary.netDepositsFormatted}
          icon={Wallet}    iconBg="#E8F5EE" iconColor="#006B3F"
          badge="Solde" badgeBg="#E8F5EE" badgeColor="#006B3F" />
        <KpiCard title="Mises totales" value={report.summary.totalBetsAmountFormatted}
          icon={BarChart2} iconBg="#EFF6FF" iconColor="#1D4ED8"
          sub="Coupons + tournoi" />
        <KpiCard title="Gains payés"   value={report.summary.totalGainsPaidFormatted}
          icon={Award}     iconBg="#FFFBEA" iconColor="#B45309"
          sub="Remboursements" />
        <KpiCard title="Bénéfice net"
          value={report.summary.netProfitFormatted}
          icon={report.summary.netProfit >= 0 ? TrendingUp : TrendingDown}
          iconBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
          iconColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"}
          badge={report.summary.winRate}
          badgeBg={report.summary.netProfit >= 0 ? "#E8F5EE" : "#FDEAEA"}
          badgeColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} />
        <KpiCard title="ROI"           value={roi}
          icon={Percent}   iconBg="#E8F5EE" iconColor="#006B3F"
          sub="Bénéfice / mises" />
        <KpiCard title="Conversion"    value={convRate}
          icon={ChevronRight} iconBg="#EFF6FF" iconColor="#1D4ED8"
          sub="Dépôts → mises" />
        <KpiCard title="Coupons total" value={String(totalCouponsAll)}
          icon={Ticket}    iconBg="#F5F3FF" iconColor="#7C3AED"
          sub="Normaux + tournoi" />
        <KpiCard title="Mise moyenne"  value={miseMoy}
          icon={CreditCard} iconBg="#FFFBEA" iconColor="#B45309"
          sub="Par coupon" />
      </div>

      {/* ── TABS ── */}
      <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-xl p-1 flex-wrap w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`text-xs font-semibold px-4 py-2 rounded-lg transition-colors ${
              activeTab === t.id
                ? "bg-[#006B3F] text-white"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════ TAB : VUE D'ENSEMBLE ════════════ */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {/* Graphiques haut */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Flux mensuel */}
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Flux financier — mises vs gains payés</SectionTitle>
              <div className="flex gap-4 mb-3">
                <span className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <span className="w-2.5 h-2.5 rounded-sm inline-block bg-[#185FA5]" />Mises
                </span>
                <span className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <span className="w-2.5 h-2.5 rounded-sm inline-block bg-[#FFCB00]" />Gains payés
                </span>
              </div>
              <div style={{ height: 220 }}>
                <Bar
                  data={monthlyChartData}
                  options={{
                    ...chartDefaults,
                    scales: {
                      y: { grid: { color: "rgba(100,116,139,.08)" }, ticks: { font: { size: 11 } } },
                      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                    },
                    plugins: {
                      ...chartDefaults.plugins,
                      tooltip: {
                        callbacks: {
                          label: (c) => `${c.dataset.label}: ${Number(c.raw).toLocaleString("fr-FR")} FCFA`,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Répartition */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Répartition des mises</SectionTitle>
              <div style={{ height: 160 }}>
                <Doughnut
                  data={doughnutData}
                  options={{ ...chartDefaults, cutout: "65%" }}
                />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#64748B]">
                    <span className="w-2.5 h-2.5 rounded-sm inline-block bg-[#185FA5]" />Coupons
                  </span>
                  <span className="font-semibold text-[#1E293B]">{couponsRatio}%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#64748B]">
                    <span className="w-2.5 h-2.5 rounded-sm inline-block bg-[#7C3AED]" />Tournoi
                  </span>
                  <span className="font-semibold text-[#1E293B]">{tournoiRatio}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Barres + résumé */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <SectionTitle>Dépôts vs retraits vs mises</SectionTitle>
              <ProgressBar label="Dépôts"   value={report.depositsWithdrawals.totalDeposits}    max={totalDepRet} color="#006B3F" formatted={report.depositsWithdrawals.totalDepositsFormatted} />
              <ProgressBar label="Retraits" value={report.depositsWithdrawals.totalWithdrawals} max={totalDepRet} color="#D21034" formatted={report.depositsWithdrawals.totalWithdrawalsFormatted} />
              <ProgressBar label="Mises"    value={report.summary.totalBetsAmount}              max={totalDepRet} color="#185FA5" formatted={report.summary.totalBetsAmountFormatted} />
              <ProgressBar label="Gains"    value={report.summary.totalGainsPaid}               max={totalDepRet} color="#FFCB00" formatted={report.summary.totalGainsPaidFormatted} />
              <div className="flex justify-between items-center pt-3 border-t border-[#E2E8F0]">
                <span className="text-sm font-semibold text-[#1E293B]">Dépôts nets</span>
                <span className="text-sm font-bold text-[#006B3F]">{report.depositsWithdrawals.netDepositsFormatted}</span>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Bénéfice — résumé</SectionTitle>
              <Row label="(+) Dépôts"        value={report.netProfit.details.depositsFormatted}             valueColor="#006B3F" />
              <Row label="(−) Pertes coupons" value={report.netProfit.details.couponsLossesFormatted}        valueColor="#D21034" />
              <Row label="(−) Pertes tournoi" value={report.netProfit.details.tournoiCouponsLossesFormatted} valueColor="#D21034" />
              <Row label="= Bénéfice net"     value={report.summary.netProfitFormatted}
                valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <StatBox label="ROI"      value={roi}                    color="#006B3F" />
                <StatBox label="Win rate" value={report.summary.winRate} color="#006B3F" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ TAB : DÉPÔTS & RETRAITS ════════════ */}
      {activeTab === "deposits" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border-l-4 border-l-[#006B3F] border border-[#E2E8F0] rounded-xl p-5" style={{ borderLeftWidth: 4 }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[#E8F5EE] flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4 text-[#006B3F]" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Total dépôts</p>
              </div>
              <p className="text-2xl font-bold text-[#006B3F]">{report.depositsWithdrawals.totalDepositsFormatted}</p>
              <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.depositsCount} transactions</p>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5" style={{ borderLeftWidth: 4, borderLeftColor: "#D21034" }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[#FDEAEA] flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4 text-[#D21034]" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Total retraits</p>
              </div>
              <p className="text-2xl font-bold text-[#D21034]">{report.depositsWithdrawals.totalWithdrawalsFormatted}</p>
              <p className="text-xs text-[#64748B] mt-1">{report.depositsWithdrawals.withdrawalsCount} transactions</p>
            </div>

            <div className="bg-[#006B3F] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                  <Wallet className="w-4 h-4 text-white" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">Dépôts nets</p>
              </div>
              <p className="text-2xl font-bold text-white">{report.depositsWithdrawals.netDepositsFormatted}</p>
              <p className="text-xs text-white/60 mt-1">Dépôts − Retraits</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Line chart dépôts */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Évolution des dépôts</SectionTitle>
              <div style={{ height: 220 }}>
                <Line
                  data={depLineData}
                  options={{
                    ...chartDefaults,
                    scales: {
                      y: { grid: { color: "rgba(100,116,139,.08)" }, ticks: { font: { size: 11 } } },
                      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                    },
                  }}
                />
              </div>
            </div>

            {/* Tableau analytique dépôts */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Analyse des transactions</SectionTitle>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left py-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#64748B] border-b border-[#E2E8F0]">Métrique</th>
                    <th className="text-right py-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#64748B] border-b border-[#E2E8F0]">Dépôts</th>
                    <th className="text-right py-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#64748B] border-b border-[#E2E8F0]">Retraits</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { m: "Total", d: report.depositsWithdrawals.totalDepositsFormatted, r: report.depositsWithdrawals.totalWithdrawalsFormatted },
                    { m: "Nb transactions", d: String(report.depositsWithdrawals.depositsCount), r: String(report.depositsWithdrawals.withdrawalsCount) },
                    {
                      m: "Moy / transaction",
                      d: report.depositsWithdrawals.depositsCount > 0
                        ? Math.round(report.depositsWithdrawals.totalDeposits / report.depositsWithdrawals.depositsCount).toLocaleString("fr-FR") + " FCFA"
                        : "—",
                      r: report.depositsWithdrawals.withdrawalsCount > 0
                        ? Math.round(report.depositsWithdrawals.totalWithdrawals / report.depositsWithdrawals.withdrawalsCount).toLocaleString("fr-FR") + " FCFA"
                        : "—",
                    },
                  ].map((row) => (
                    <tr key={row.m} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-2 text-[#64748B]">{row.m}</td>
                      <td className="py-2.5 px-2 text-right font-medium text-[#006B3F]">{row.d}</td>
                      <td className="py-2.5 px-2 text-right font-medium text-[#D21034]">{row.r}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 px-2 font-semibold text-[#1E293B]">Dépôts nets</td>
                    <td colSpan={2} className="py-2.5 px-2 text-right font-bold text-[#006B3F]">
                      {report.depositsWithdrawals.netDepositsFormatted}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
                <SectionTitle>Ratio dépôts / retraits</SectionTitle>
                {totalDepRet > 0 && (
                  <ProgressBar
                    label="Dépôts"
                    value={report.depositsWithdrawals.totalDeposits}
                    max={totalDepRet}
                    color="#006B3F"
                    formatted={`${Math.round((report.depositsWithdrawals.totalDeposits / totalDepRet) * 100)}%`}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ TAB : PARIS ════════════ */}
      {activeTab === "bets" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                label: "Coupons normaux", tag: "Standard", tagColor: "blue" as const,
                amount: report.bettingActivity.coupons.totalBetsAmountFormatted,
                gains: report.bettingActivity.coupons.totalGainsPaidFormatted,
                pending: report.bettingActivity.coupons.pendingCount,
                win: report.bettingActivity.coupons.winCount,
                lose: report.bettingActivity.coupons.loseCount,
              },
              {
                label: "Coupons tournoi", tag: "Tournoi", tagColor: "purple" as const,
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
                  <Pill color={c.tagColor}>{c.tag}</Pill>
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
                  <StatBox label="Attente" value={c.pending} color="#B45309" />
                  <StatBox label="Gagnés"  value={c.win}    color="#006B3F" />
                  <StatBox label="Perdus"  value={c.lose}   color="#D21034" />
                </div>
              </div>
            ))}
          </div>

          {/* Graphique résultats */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Résultats comparés — normaux vs tournoi</SectionTitle>
            <div className="flex gap-4 mb-3">
              {[
                { color: "#006B3F", label: "Gagnés" },
                { color: "#D21034", label: "Perdus" },
                { color: "#FFCB00", label: "Attente" },
              ].map((l) => (
                <span key={l.label} className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: l.color }} />
                  {l.label}
                </span>
              ))}
            </div>
            <div style={{ height: 220 }}>
              <Bar
                data={resultsData}
                options={{
                  ...chartDefaults,
                  plugins: {
                    ...chartDefaults.plugins,
                    legend: { display: false },
                  },
                  scales: {
                    y: { grid: { color: "rgba(100,116,139,.08)" }, ticks: { font: { size: 11 } } },
                    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                  },
                }}
              />
            </div>
          </div>

          {/* Tableau détaillé */}
          <div className="bg-white border-2 border-[#006B3F] rounded-xl p-5">
            <SectionTitle>Tableau analytique — vue détaillée</SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0]">
                    {["Type", "Mises", "Gains payés", "Profit", "Marge", "Gagnés", "Perdus", "Attente", "Win rate"].map((h) => (
                      <th key={h} className="text-left py-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const c = report.bettingActivity.coupons;
                    const t = report.bettingActivity.tournoiCoupons;
                    const cProfit = c.totalBetsAmount - c.totalGainsPaid;
                    const tProfit = t.totalBetsAmount - t.totalGainsPaid;
                    const cMarge  = c.totalBetsAmount > 0 ? ((cProfit / c.totalBetsAmount) * 100).toFixed(1) + "%" : "—";
                    const tMarge  = t.totalBetsAmount > 0 ? ((tProfit / t.totalBetsAmount) * 100).toFixed(1) + "%" : "—";
                    const cWin    = (c.winCount + c.loseCount) > 0 ? ((c.winCount / (c.winCount + c.loseCount)) * 100).toFixed(1) + "%" : "—";
                    const tWin    = (t.winCount + t.loseCount) > 0 ? ((t.winCount / (t.winCount + t.loseCount)) * 100).toFixed(1) + "%" : "—";
                    const rows = [
                      { type: "Normaux", color: "blue" as const, mises: c.totalBetsAmountFormatted, gains: c.totalGainsPaidFormatted, profit: cProfit.toLocaleString("fr-FR") + " FCFA", marge: cMarge, win: c.winCount, lose: c.loseCount, pend: c.pendingCount, wr: cWin },
                      { type: "Tournoi", color: "purple" as const, mises: t.totalBetsAmountFormatted, gains: t.totalGainsPaidFormatted, profit: tProfit.toLocaleString("fr-FR") + " FCFA", marge: tMarge, win: t.winCount, lose: t.loseCount, pend: t.pendingCount, wr: tWin },
                    ];
                    return rows.map((r) => (
                      <tr key={r.type} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-3"><Pill color={r.color}>{r.type}</Pill></td>
                        <td className="py-2.5 px-3 font-medium text-[#1E293B]">{r.mises}</td>
                        <td className="py-2.5 px-3 font-medium text-[#B45309]">{r.gains}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#006B3F]">{r.profit}</td>
                        <td className="py-2.5 px-3"><Pill color="green">{r.marge}</Pill></td>
                        <td className="py-2.5 px-3 font-semibold text-[#006B3F]">{r.win}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#D21034]">{r.lose}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#B45309]">{r.pend}</td>
                        <td className="py-2.5 px-3"><Pill color="green">{r.wr}</Pill></td>
                      </tr>
                    ));
                  })()}
                  <tr className="bg-[#F8FAFC] font-semibold">
                    <td className="py-2.5 px-3 text-[#1E293B]">Total</td>
                    <td className="py-2.5 px-3 text-[#1E293B]">{report.bettingActivity.combined.totalBetsAmountFormatted}</td>
                    <td className="py-2.5 px-3 text-[#B45309]">{report.bettingActivity.combined.totalGainsPaidFormatted}</td>
                    <td className="py-2.5 px-3 text-[#006B3F]">{report.bettingActivity.combined.totalProfitFormatted}</td>
                    <td className="py-2.5 px-3"><Pill color="green">{marginNum.toFixed(1)}%</Pill></td>
                    <td className="py-2.5 px-3 text-[#006B3F]">{report.bettingActivity.coupons.winCount + report.bettingActivity.tournoiCoupons.winCount}</td>
                    <td className="py-2.5 px-3 text-[#D21034]">{report.bettingActivity.coupons.loseCount + report.bettingActivity.tournoiCoupons.loseCount}</td>
                    <td className="py-2.5 px-3 text-[#B45309]">{report.bettingActivity.coupons.pendingCount + report.bettingActivity.tournoiCoupons.pendingCount}</td>
                    <td className="py-2.5 px-3"><Pill color="green">{winRateNum.toFixed(1)}%</Pill></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ TAB : PROFITS ════════════ */}
      {activeTab === "profit" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Waterfall */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Cascade du bénéfice net</SectionTitle>
              <div className="flex gap-4 mb-3">
                {[
                  { color: "#006B3F", label: "Entrée" },
                  { color: "#D21034", label: "Sortie" },
                  { color: "#185FA5", label: "Solde final" },
                ].map((l) => (
                  <span key={l.label} className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: l.color }} />
                    {l.label}
                  </span>
                ))}
              </div>
              <div style={{ height: 220 }}>
                <Bar
                  data={waterfallData}
                  options={{
                    ...chartDefaults,
                    scales: {
                      y: { grid: { color: "rgba(100,116,139,.08)" }, ticks: { font: { size: 11 } } },
                      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                    },
                    plugins: {
                      ...chartDefaults.plugins,
                      tooltip: {
                        callbacks: {
                          label: (c) => `${Number(c.raw).toLocaleString("fr-FR")} FCFA`,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Décomposition */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Décomposition du bénéfice</SectionTitle>
              <Row label="(+) Dépôts"         value={report.netProfit.details.depositsFormatted}             valueColor="#006B3F" />
              <Row label="(−) Pertes coupons"  value={report.netProfit.details.couponsLossesFormatted}        valueColor="#D21034" />
              <Row label="(−) Pertes tournoi"  value={report.netProfit.details.tournoiCouponsLossesFormatted} valueColor="#D21034" />
              <Row label="= Bénéfice net"       value={report.summary.netProfitFormatted}
                valueColor={report.summary.netProfit >= 0 ? "#006B3F" : "#D21034"} bold borderTop />

              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#64748B]">Rentabilité mises</span>
                    <span className="font-semibold text-[#006B3F]">{marginNum.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-[#006B3F]" style={{ width: `${Math.min(marginNum, 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#64748B]">Ratio gains / mises</span>
                    <span className="font-semibold text-[#B45309]">
                      {report.summary.totalBetsAmount > 0
                        ? ((report.summary.totalGainsPaid / report.summary.totalBetsAmount) * 100).toFixed(1) + "%"
                        : "—"}
                    </span>
                  </div>
                  <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-[#FFCB00]"
                      style={{
                        width: `${report.summary.totalBetsAmount > 0
                          ? Math.min((report.summary.totalGainsPaid / report.summary.totalBetsAmount) * 100, 100)
                          : 0}%`,
                      }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tableau synthèse */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Tableau de synthèse financière</SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0]">
                    {["Composante", "Montant (FCFA)", "% des dépôts", "Impact"].map((h) => (
                      <th key={h} className="text-left py-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { comp: "(+) Dépôts bruts", val: report.depositsWithdrawals.totalDepositsFormatted, pct: "100%", impact: "green" as const, impactLabel: "Entrée" },
                    { comp: "(−) Retraits", val: report.depositsWithdrawals.totalWithdrawalsFormatted,
                      pct: report.depositsWithdrawals.totalDeposits > 0 ? ((report.depositsWithdrawals.totalWithdrawals / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "—",
                      impact: "red" as const, impactLabel: "Sortie" },
                    { comp: "(−) Pertes coupons", val: report.netProfit.details.couponsLossesFormatted,
                      pct: report.depositsWithdrawals.totalDeposits > 0 ? ((report.netProfit.details.couponsLosses / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "—",
                      impact: "red" as const, impactLabel: "Sortie" },
                    { comp: "(−) Pertes tournoi", val: report.netProfit.details.tournoiCouponsLossesFormatted,
                      pct: report.depositsWithdrawals.totalDeposits > 0 ? ((report.netProfit.details.tournoiCouponsLosses / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "—",
                      impact: "red" as const, impactLabel: "Sortie" },
                    { comp: "= Bénéfice net", val: report.summary.netProfitFormatted,
                      pct: report.depositsWithdrawals.totalDeposits > 0 ? ((report.summary.netProfit / report.depositsWithdrawals.totalDeposits) * 100).toFixed(1) + "%" : "—",
                      impact: report.summary.netProfit >= 0 ? "green" as const : "red" as const, impactLabel: "Solde" },
                  ].map((r) => (
                    <tr key={r.comp} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-3 font-medium text-[#1E293B]">{r.comp}</td>
                      <td className="py-2.5 px-3 font-semibold" style={{ color: r.impact === "green" ? "#006B3F" : "#D21034" }}>{r.val}</td>
                      <td className="py-2.5 px-3 text-[#64748B]">{r.pct}</td>
                      <td className="py-2.5 px-3"><Pill color={r.impact}>{r.impactLabel}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════ TAB : PERFORMANCE ════════════ */}
      {activeTab === "performance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* KPI liste */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2">
              <SectionTitle>Indicateurs clés de performance</SectionTitle>
              <PerfItem icon={Percent}   iconBg="#EFF6FF" iconColor="#1D4ED8"  label="ROI"                             value={roi}          valueColor="#1D4ED8" />
              <PerfItem icon={Activity}  iconBg="#E8F5EE" iconColor="#006B3F"  label="Taux de conversion dépôts→mises" value={convRate}      valueColor="#006B3F" />
              <PerfItem icon={DollarSign}iconBg="#FFFBEA" iconColor="#B45309"  label="Mise moyenne par coupon"          value={miseMoy}      valueColor="#B45309" />
              <PerfItem icon={Trophy}    iconBg="#E8F5EE" iconColor="#006B3F"  label="Taux de réussite"                 value={report.summary.winRate} valueColor="#006B3F" />
              <PerfItem icon={Target}    iconBg="#F5F3FF" iconColor="#7C3AED"  label="Marge opérationnelle"             value={`${marginNum.toFixed(1)}%`} valueColor="#7C3AED" />
              <PerfItem icon={TrendingDown}iconBg="#FDEAEA" iconColor="#D21034" label="Ratio gains / mises"
                value={report.summary.totalBetsAmount > 0
                  ? ((report.summary.totalGainsPaid / report.summary.totalBetsAmount) * 100).toFixed(1) + "%"
                  : "—"}
                valueColor="#D21034" />
            </div>

            {/* Radar */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <SectionTitle>Radar de performance multi-axes</SectionTitle>
              <div style={{ height: 280 }}>
                <Radar
                  data={radarData}
                  options={{
                    ...chartDefaults,
                    scales: {
                      r: {
                        min: 0,
                        max: 100,
                        ticks: { display: false },
                        grid: { color: "rgba(100,116,139,.12)" },
                        pointLabels: { font: { size: 11 } },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>

          {/* Scorecard */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <SectionTitle>Scorecard analytique — comparaison objectifs</SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0]">
                    {["Indicateur", "Valeur actuelle", "Objectif", "Écart", "Statut"].map((h) => (
                      <th key={h} className="text-left py-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <ScorecardRow indicator="ROI"                 actual={roi}              target="20%"  diff={`+${(roiNum - 20).toFixed(1)}pp`}      status={roiNum >= 20 ? "ok" : "fail"} />
                  <ScorecardRow indicator="Win rate"            actual={report.summary.winRate} target="60%"  diff={`+${(winRateNum - 60).toFixed(1)}pp`} status={winRateNum >= 60 ? "ok" : "fail"} />
                  <ScorecardRow indicator="Taux de conversion"  actual={convRate}          target="70%"  diff={`+${(convRateNum - 70).toFixed(1)}pp`}  status={convRateNum >= 70 ? "ok" : "warn"} />
                  <ScorecardRow indicator="Marge opérationnelle" actual={`${marginNum.toFixed(1)}%`} target="25%"
                    diff={marginNum >= 25 ? `+${(marginNum - 25).toFixed(1)}pp` : `${(marginNum - 25).toFixed(1)}pp`}
                    status={marginNum >= 25 ? "ok" : marginNum >= 20 ? "warn" : "fail"} />
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;