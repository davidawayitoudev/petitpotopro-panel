import { useState } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────
// 32 teams → 16 R16 matches → 8 QF → 4 SF → 2 Final sides → 1 Champion
// Left bracket: matches 1-8, Right bracket: matches 9-16

const EMOJI_FLAGS = ["🦁","🐺","🦅","🐯","🦈","🦊","🐻","⚡","🌋","🔥","🌊","❄️","🏔","💎","🌙","⭐","🦋","🎯","🛡","⚔️","🌺","🎪","🚀","🎭","🌍","💫","🎆","🏹","🌿","👑","🎸","🦚"];

const TEAMS = [
  "ZEMOZ FC","Atlas Lions","Sahara Kings","Desert Eagles",
  "Red Wolves","Iron Bulls","Golden Hawks","Steel Tigers",
  "Night Owls","Thunder Birds","Storm Crows","Fire Foxes",
  "Blue Sharks","Silver Rays","Deep Sea FC","Ocean Tide",
  "Volcano FC","Lava United","Crater City","Summit SC",
  "Cyber Lions","Neon Vipers","Pixel Raiders","Digital FC",
  "Sand Riders","Dune United","Mirage SC","Oasis FC",
  "Ice Bears","Frost Wolves","Arctic FC","Polar United",
];

// R16: 16 matches of 2 teams each
const R16 = Array.from({length: 16}, (_, i) => ({
  id: i,
  t1: TEAMS[i * 2],
  t2: TEAMS[i * 2 + 1],
  e1: EMOJI_FLAGS[i * 2],
  e2: EMOJI_FLAGS[i * 2 + 1],
}));

// Left side: matches 0-7, Right side: matches 8-15
const LEFT = R16.slice(0, 8);
const RIGHT = R16.slice(8, 16);

// QF winners labels
const QF_LEFT = [
  { t1: "W Match 1", t2: "W Match 2" },
  { t1: "W Match 3", t2: "W Match 4" },
  { t1: "W Match 5", t2: "W Match 6" },
  { t1: "W Match 7", t2: "W Match 8" },
];
const QF_RIGHT = [
  { t1: "W Match 9",  t2: "W Match 10" },
  { t1: "W Match 11", t2: "W Match 12" },
  { t1: "W Match 13", t2: "W Match 14" },
  { t1: "W Match 15", t2: "W Match 16" },
];
const SF_LEFT = [
  { t1: "W QF1", t2: "W QF2" },
  { t1: "W QF3", t2: "W QF4" },
];
const SF_RIGHT = [
  { t1: "W QF5", t2: "W QF6" },
  { t1: "W QF7", t2: "W QF8" },
];

// ─── STYLES ──────────────────────────────────────────────────────────────────
const GOLD = "#f0c040";
const CYAN = "#00d4ff";
const BLUE_DARK = "#03103a";
const BLUE_MID = "#071a5e";
const BLUE_CARD = "#0a2060";
const TEXT = "#ddeeff";
const MUTED = "#7090b0";

// ─── SMALL TEAM SLOT ─────────────────────────────────────────────────────────
function TeamSlot({ emoji, name, highlight, style = {} }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 7,
      padding: "5px 10px",
      background: highlight ? "rgba(240,192,64,0.13)" : "rgba(255,255,255,0.04)",
      borderRadius: 7,
      border: `1px solid ${highlight ? GOLD + "60" : "rgba(255,255,255,0.07)"}`,
      minWidth: 0,
      ...style,
    }}>
      <span style={{ fontSize: 14, lineHeight: 1, flexShrink: 0 }}>{emoji || "⚽"}</span>
      <span style={{
        color: highlight ? GOLD : TEXT,
        fontFamily: "'Bebas Neue', cursive",
        fontSize: 11,
        letterSpacing: 1,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: 110,
      }}>{name}</span>
    </div>
  );
}

// ─── MATCH CARD (R16 style, 2 teams) ─────────────────────────────────────────
function MatchCard({ match, label, side = "left", style = {} }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover
          ? `linear-gradient(135deg, #0d2280 0%, #071a5e 100%)`
          : `linear-gradient(135deg, ${BLUE_CARD} 0%, ${BLUE_MID} 100%)`,
        border: `1px solid ${hover ? CYAN + "60" : "rgba(0,180,255,0.18)"}`,
        borderRadius: 10,
        padding: "8px 10px",
        width: 155,
        flexShrink: 0,
        boxShadow: hover ? `0 0 18px ${CYAN}30` : "0 2px 12px #00000060",
        transition: "all 0.2s ease",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        ...style,
      }}>
      {/* Corner glow */}
      <div style={{
        position: "absolute",
        top: 0, [side === "left" ? "right" : "left"]: 0,
        width: 40, height: 40,
        background: `radial-gradient(circle, ${CYAN}18 0%, transparent 80%)`,
        pointerEvents: "none",
      }}/>
      {label && (
        <div style={{
          color: CYAN + "80", fontSize: 8, letterSpacing: 2,
          fontFamily: "'Bebas Neue', cursive", marginBottom: 5,
          textAlign: side === "right" ? "right" : "left",
        }}>{label}</div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <TeamSlot emoji={match.e1} name={match.t1} highlight={undefined} />
        <div style={{
          textAlign: "center",
          color: GOLD, fontSize: 8,
          fontFamily: "'Bebas Neue', cursive", letterSpacing: 2,
          opacity: 0.7,
        }}>VS</div>
        <TeamSlot emoji={match.e2} name={match.t2} highlight={undefined} />
      </div>
    </div>
  );
}

// Placeholder card for later rounds
function PlaceholderCard({ label, side = "left", style = {} }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: "1px dashed rgba(0,180,255,0.2)",
      borderRadius: 10,
      padding: "8px 10px",
      width: 140,
      flexShrink: 0,
      ...style,
    }}>
      {label && (
        <div style={{
          color: MUTED, fontSize: 8, letterSpacing: 2,
          fontFamily: "'Bebas Neue', cursive", marginBottom: 5,
        }}>{label}</div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {[0,1].map(i => (
          <div key={i} style={{
            height: 26, borderRadius: 6,
            background: "rgba(255,255,255,0.04)",
            display: "flex", alignItems: "center", padding: "0 8px",
          }}>
            <span style={{ color: MUTED, fontSize: 9, fontFamily: "'Bebas Neue', cursive", letterSpacing: 1 }}>
              {i === 0 ? "À déterminer" : "À déterminer"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── CONNECTOR LINE (SVG) ────────────────────────────────────────────────────
function VConnector({ height, color = CYAN, opacity = 0.25 }) {
  return (
    <svg width="2" height={height} style={{ display: "block" }}>
      <line x1="1" y1="0" x2="1" y2={height} stroke={color} strokeWidth="1.5" strokeOpacity={opacity} strokeDasharray="4 3"/>
    </svg>
  );
}

// ─── BRACKET COLUMN ──────────────────────────────────────────────────────────
// Generic column that takes cards and spaces them
function BracketCol({ children, gap = 12, style = {} }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap,
      alignItems: "center",
      ...style,
    }}>
      {children}
    </div>
  );
}

// ─── HORIZONTAL CONNECTOR ────────────────────────────────────────────────────
function HConnector({ width = 20, color = CYAN, opacity = 0.3 }) {
  return (
    <div style={{
      width, height: 1.5,
      background: color,
      opacity,
      flexShrink: 0,
      alignSelf: "center",
    }}/>
  );
}

// ─── BRACKET SIDE (LEFT or RIGHT) ────────────────────────────────────────────
function BracketSide({ side }) {
  const matches = side === "left" ? LEFT : RIGHT;
  const offset = side === "right" ? 8 : 0;
  // Group matches in pairs for QF
  const pairs = [[0,1],[2,3],[4,5],[6,7]];
  const qfLabels = side === "left"
    ? ["QUART 1","QUART 2","QUART 3","QUART 4"]
    : ["QUART 5","QUART 6","QUART 7","QUART 8"];
  const sfLabels = side === "left" ? ["DEMI 1","DEMI 2"] : ["DEMI 3","DEMI 4"];

  const DIR = side === "left" ? "row" : "row-reverse";
  const H = 18; // horizontal connector width

  return (
    <div style={{ display: "flex", flexDirection: DIR, alignItems: "center", gap: 0 }}>

      {/* ── COL 1: R16 (8 matches) ── */}
      <BracketCol gap={10}>
        {matches.map((m, i) => (
          <MatchCard key={m.id} match={m} label={`MATCH ${m.id + 1}`} side={side} />
        ))}
      </BracketCol>

      {/* Connectors R16 → QF */}
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {pairs.map((pair, pi) => {
          // Each pair of R16 → one QF card
          // We need: 2 cards * (cardH + gap) → center line
          const cardH = 80; const gap = 10;
          const pairH = 2 * cardH + gap;
          return (
            <div key={pi} style={{
              height: pairH + (pi < 3 ? gap : 0),
              display: "flex", alignItems: "center",
              position: "relative",
            }}>
              {/* Bracket shape: two horizontal lines meeting a vertical, then one out */}
              <svg
                width={H + 14}
                height={pairH}
                style={{ overflow: "visible", display: "block" }}
                viewBox={`0 0 ${H + 14} ${pairH}`}
              >
                {/* top horizontal */}
                <line x1={side === "left" ? 0 : H + 14} y1={cardH / 2} x2={side === "left" ? H : 14} y2={cardH / 2}
                  stroke={CYAN} strokeWidth="1.2" strokeOpacity="0.35"/>
                {/* bottom horizontal */}
                <line x1={side === "left" ? 0 : H + 14} y1={cardH + gap + cardH / 2} x2={side === "left" ? H : 14} y2={cardH + gap + cardH / 2}
                  stroke={CYAN} strokeWidth="1.2" strokeOpacity="0.35"/>
                {/* vertical */}
                <line x1={side === "left" ? H : 14} y1={cardH / 2} x2={side === "left" ? H : 14} y2={cardH + gap + cardH / 2}
                  stroke={CYAN} strokeWidth="1.2" strokeOpacity="0.35"/>
                {/* center out */}
                <line
                  x1={side === "left" ? H : 14}
                  y1={(cardH / 2) + (cardH + gap) / 2}
                  x2={side === "left" ? H + 14 : 0}
                  y2={(cardH / 2) + (cardH + gap) / 2}
                  stroke={CYAN} strokeWidth="1.2" strokeOpacity="0.35"/>
              </svg>
            </div>
          );
        })}
      </div>

      {/* ── COL 2: QF (4 matches) ── */}
      <BracketCol gap={52}>
        {pairs.map((pair, pi) => (
          <PlaceholderCard
            key={pi}
            label={qfLabels[pi]}
            side={side}
            style={{ t1: `W M${pair[0] + offset + 1}`, t2: `W M${pair[1] + offset + 1}` }}
          />
        ))}
      </BracketCol>

      {/* Connectors QF → SF */}
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {[[0,1],[2,3]].map((pair, pi) => {
          const cardH = 70; const gap = 52;
          const pairH = 2 * cardH + gap;
          return (
            <div key={pi} style={{
              height: pairH + (pi < 1 ? 52 : 0),
              display: "flex", alignItems: "center",
            }}>
              <svg width={H + 14} height={pairH} style={{ overflow: "visible" }} viewBox={`0 0 ${H + 14} ${pairH}`}>
                <line x1={side === "left" ? 0 : H + 14} y1={cardH / 2} x2={side === "left" ? H : 14} y2={cardH / 2}
                  stroke={GOLD} strokeWidth="1.2" strokeOpacity="0.4"/>
                <line x1={side === "left" ? 0 : H + 14} y1={cardH + gap + cardH / 2} x2={side === "left" ? H : 14} y2={cardH + gap + cardH / 2}
                  stroke={GOLD} strokeWidth="1.2" strokeOpacity="0.4"/>
                <line x1={side === "left" ? H : 14} y1={cardH / 2} x2={side === "left" ? H : 14} y2={cardH + gap + cardH / 2}
                  stroke={GOLD} strokeWidth="1.2" strokeOpacity="0.4"/>
                <line x1={side === "left" ? H : 14} y1={(cardH / 2) + (cardH + gap) / 2}
                  x2={side === "left" ? H + 14 : 0} y2={(cardH / 2) + (cardH + gap) / 2}
                  stroke={GOLD} strokeWidth="1.2" strokeOpacity="0.4"/>
              </svg>
            </div>
          );
        })}
      </div>

      {/* ── COL 3: SF (2 matches) ── */}
      <BracketCol gap={220}>
        {[0, 1].map(i => (
          <PlaceholderCard
            key={i}
            label={sfLabels[i]}
            side={side}
            style={{
              t1: `W ${qfLabels[i * 2]}`,
              t2: `W ${qfLabels[i * 2 + 1]}`,
            }}
          />
        ))}
      </BracketCol>

      {/* Connectors SF → Final */}
      <div style={{
        display: "flex", flexDirection: "column",
        justifyContent: "center", alignSelf: "stretch",
      }}>
        {/* A single bracket connecting 2 SF to 1 final slot */}
        <svg width={H + 14} height={400} style={{ display: "block", overflow: "visible" }} viewBox={`0 0 ${H + 14} 400`}>
          <line x1={side === "left" ? 0 : H + 14} y1={55} x2={side === "left" ? H : 14} y2={55}
            stroke="#e040fb" strokeWidth="1.2" strokeOpacity="0.5"/>
          <line x1={side === "left" ? 0 : H + 14} y1={345} x2={side === "left" ? H : 14} y2={345}
            stroke="#e040fb" strokeWidth="1.2" strokeOpacity="0.5"/>
          <line x1={side === "left" ? H : 14} y1={55} x2={side === "left" ? H : 14} y2={345}
            stroke="#e040fb" strokeWidth="1.2" strokeOpacity="0.5"/>
          <line x1={side === "left" ? H : 14} y1={200}
            x2={side === "left" ? H + 14 : 0} y2={200}
            stroke="#e040fb" strokeWidth="1.5" strokeOpacity="0.6"/>
        </svg>
      </div>

    </div>
  );
}

// ─── CENTER TROPHY ────────────────────────────────────────────────────────────
function CenterFinal() {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 0,
      flexShrink: 0,
      width: 190,
    }}>
      {/* Final match top slot */}
      <div style={{
        background: "linear-gradient(135deg, #1a0a40 0%, #2a1060 100%)",
        border: `2px solid #e040fb60`,
        borderRadius: 10,
        padding: "8px 12px",
        width: 160,
        marginBottom: 10,
      }}>
        <div style={{ color: "#e040fb", fontSize: 8, letterSpacing: 2, fontFamily: "'Bebas Neue', cursive", marginBottom: 4 }}>FINALISTE 1</div>
        <TeamSlot emoji="🏆" name="W DEMI 1" highlight={undefined} />
      </div>

      {/* Trophy */}
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        padding: "18px 20px",
        background: "radial-gradient(ellipse at center, #ffd70025 0%, transparent 70%)",
        borderRadius: 20,
        gap: 8,
      }}>
        <div style={{
          fontSize: 52,
          filter: "drop-shadow(0 0 24px #ffd700)",
          animation: "trophy-glow 2.5s ease-in-out infinite",
        }}>🏆</div>
        <div style={{
          fontFamily: "'Bebas Neue', cursive",
          fontSize: 20,
          letterSpacing: 5,
          background: `linear-gradient(135deg, ${GOLD} 0%, #fff 50%, ${GOLD} 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundSize: "200%",
          animation: "shimmer 3s linear infinite",
          textAlign: "center",
        }}>FINALE</div>
        <div style={{
          color: CYAN + "80", fontSize: 9, letterSpacing: 3,
          fontFamily: "'Bebas Neue', cursive",
        }}>ZEMOZ CUP 2025</div>
      </div>

      {/* Final match bottom slot */}
      <div style={{
        background: "linear-gradient(135deg, #1a0a40 0%, #2a1060 100%)",
        border: `2px solid #e040fb60`,
        borderRadius: 10,
        padding: "8px 12px",
        width: 160,
        marginTop: 10,
      }}>
        <div style={{ color: "#e040fb", fontSize: 8, letterSpacing: 2, fontFamily: "'Bebas Neue', cursive", marginBottom: 4 }}>FINALISTE 2</div>
        <TeamSlot emoji="🏆" name="W DEMI 3" highlight={undefined} />
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function ZemozBracket() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Rajdhani:wght@400;600;700&display=swap');
        @keyframes shimmer {
          0%{background-position:0% center}
          100%{background-position:200% center}
        }
        @keyframes trophy-glow {
          0%,100%{filter:drop-shadow(0 0 18px #ffd700) drop-shadow(0 0 40px #ffd70060);}
          50%{filter:drop-shadow(0 0 30px #ffd700) drop-shadow(0 0 60px #ffd700);}
        }
        @keyframes fadeUp {
          from{opacity:0;transform:translateY(20px)}
          to{opacity:1;transform:translateY(0)}
        }
        * { box-sizing: border-box; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: `radial-gradient(ellipse at 50% 0%, #0d2580 0%, ${BLUE_DARK} 55%)`,
        padding: "30px 0 60px",
        fontFamily: "'Rajdhani', sans-serif",
        animation: "fadeUp 0.5s ease both",
      }}>

        {/* ── HEADER ── */}
        <div style={{ textAlign: "center", marginBottom: 36, padding: "0 20px" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 10,
            padding: "5px 20px",
            border: `1px solid ${GOLD}40`,
            borderRadius: 30,
            marginBottom: 12,
          }}>
            <span style={{ fontSize: 14 }}>⚽</span>
            <span style={{ color: GOLD, fontFamily: "'Bebas Neue', cursive", letterSpacing: 4, fontSize: 11 }}>32 ÉQUIPES • PHASE FINALE</span>
            <span style={{ fontSize: 14 }}>⚽</span>
          </div>

          <h1 style={{
            fontFamily: "'Bebas Neue', cursive",
            fontSize: "clamp(28px, 6vw, 62px)",
            letterSpacing: 10,
            margin: 0,
            background: `linear-gradient(135deg, #fff 0%, ${CYAN} 35%, ${GOLD} 70%, #fff 100%)`,
            backgroundSize: "200% auto",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            animation: "shimmer 5s linear infinite",
          }}>ZEMOZ CUP 2025</h1>
        </div>

        {/* ── ROUND LABELS ── */}
        <div style={{
          display: "flex", justifyContent: "center", alignItems: "center",
          gap: 0, marginBottom: 16, padding: "0 40px",
          overflowX: "auto",
        }}>
          {[
            { label: "8èmes", color: CYAN },
            { label: "", w: 60 },
            { label: "Quarts", color: GOLD },
            { label: "", w: 50 },
            { label: "Demies", color: "#e040fb" },
            { label: "", w: 30 },
            { label: "🏆 FINALE", color: GOLD, big: true },
            { label: "", w: 30 },
            { label: "Demies", color: "#e040fb" },
            { label: "", w: 50 },
            { label: "Quarts", color: GOLD },
            { label: "", w: 60 },
            { label: "8èmes", color: CYAN },
          ].map((item, i) =>
            item.w
              ? <div key={i} style={{ width: item.w, flexShrink: 0 }} />
              : (
                <div key={i} style={{
                  color: item.color,
                  fontFamily: "'Bebas Neue', cursive",
                  fontSize: item.big ? 14 : 11,
                  letterSpacing: item.big ? 4 : 3,
                  textAlign: "center",
                  textShadow: item.big ? `0 0 20px ${item.color}` : "none",
                  minWidth: item.big ? 120 : 80,
                  flexShrink: 0,
                }}>{item.label}</div>
              )
          )}
        </div>

        {/* ── MAIN BRACKET ── */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 0,
          overflowX: "auto",
          padding: "0 20px",
          minWidth: "max-content",
          margin: "0 auto",
        }}>
          <BracketSide side="left" />
          <CenterFinal />
          <BracketSide side="right" />
        </div>

        {/* ── FOOTER ── */}
        <div style={{
          textAlign: "center", marginTop: 40,
          color: MUTED, fontFamily: "'Bebas Neue', cursive",
          fontSize: 11, letterSpacing: 4,
        }}>
          STADE ZEMOZ · LOMÉ · TOGO · 2025
        </div>
      </div>
    </>
  );
}

// import { Plus, Edit, Trash2, MoreVertical, Trophy, Calendar, Users } from "lucide-react";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import {
//   DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";

// const mockTournaments = [
//   { id: 1, name: "ZEMOZ Cup 2025", teams: 16, groups: 4, matches: 24, status: "active", startDate: "2025-02-01", endDate: "2025-04-30" },
//   { id: 2, name: "ZEMOZ Super League", teams: 8, groups: 2, matches: 12, status: "upcoming", startDate: "2025-05-15", endDate: "2025-07-30" },
//   { id: 3, name: "ZEMOZ Cup 2024", teams: 12, groups: 3, matches: 18, status: "finished", startDate: "2024-06-01", endDate: "2024-08-15" },
// ];

// const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
//   active: { label: "En cours", variant: "default" },
//   upcoming: { label: "À venir", variant: "secondary" },
//   finished: { label: "Terminé", variant: "outline" },
// };

// const AdminTournaments = () => {
//   return (
//     <div>
//       <div className="flex items-center justify-between mb-6">
//         <div>
//           <h1 className="font-display text-2xl font-bold text-foreground mb-1">Gestion des Tournois</h1>
//           <p className="text-muted-foreground text-sm">Créez et gérez vos compétitions</p>
//         </div>
//         <Dialog>
//           <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-2" />Nouveau tournoi</Button></DialogTrigger>
//           <DialogContent>
//             <DialogHeader><DialogTitle>Créer un tournoi</DialogTitle></DialogHeader>
//             <div className="space-y-4 pt-2">
//               <div className="space-y-2"><Label>Nom du tournoi</Label><Input placeholder="Ex: ZEMOZ Cup 2025" /></div>
//               <div className="grid grid-cols-2 gap-3">
//                 <div className="space-y-2"><Label>Date de début</Label><Input type="date" /></div>
//                 <div className="space-y-2"><Label>Date de fin</Label><Input type="date" /></div>
//               </div>
//               <div className="grid grid-cols-2 gap-3">
//                 <div className="space-y-2"><Label>Nombre d'équipes</Label><Input type="number" placeholder="16" /></div>
//                 <div className="space-y-2"><Label>Nombre de poules</Label><Input type="number" placeholder="4" /></div>
//               </div>
//               <Button className="w-full">Créer le tournoi</Button>
//             </div>
//           </DialogContent>
//         </Dialog>
//       </div>

//       <div className="grid gap-4">
//         {mockTournaments.map(t => (
//           <div key={t.id} className="bg-card rounded-xl border border-border p-6">
//             <div className="flex items-start justify-between mb-4">
//               <div className="flex items-center gap-3">
//                 <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
//                   <Trophy className="w-6 h-6 text-primary" />
//                 </div>
//                 <div>
//                   <h3 className="font-display font-bold text-lg text-foreground">{t.name}</h3>
//                   <Badge variant={statusMap[t.status].variant}>{statusMap[t.status].label}</Badge>
//                 </div>
//               </div>
//               <DropdownMenu>
//                 <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
//                 <DropdownMenuContent align="end">
//                   <DropdownMenuItem><Edit className="w-4 h-4 mr-2" />Modifier</DropdownMenuItem>
//                   <DropdownMenuItem className="text-destructive"><Trash2 className="w-4 h-4 mr-2" />Supprimer</DropdownMenuItem>
//                 </DropdownMenuContent>
//               </DropdownMenu>
//             </div>
//             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
//               {[
//                 { icon: Users, label: "Équipes", value: t.teams },
//                 { icon: Trophy, label: "Poules", value: t.groups },
//                 { icon: Calendar, label: "Matchs", value: t.matches },
//                 { icon: Calendar, label: "Période", value: `${t.startDate.slice(5)} → ${t.endDate.slice(5)}` },
//               ].map(s => (
//                 <div key={s.label} className="bg-muted/50 rounded-lg p-3">
//                   <div className="flex items-center gap-1.5 mb-1"><s.icon className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-xs text-muted-foreground">{s.label}</span></div>
//                   <p className="font-bold text-foreground">{s.value}</p>
//                 </div>
//               ))}
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// };

// export default AdminTournaments;
