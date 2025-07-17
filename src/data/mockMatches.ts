export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  homeScore?: number;
  awayScore?: number;
  status: "upcoming" | "live" | "finished";
  startTime: string;
  odds?: {
    home: number;
    draw: number;
    away: number;
  };
  minute?: number;
  leagueName: string;
  originalStartTime?: string; // Store original datetime for sorting
}

// Mock data for 24 teams in Togo football leagues
export const togoleseTeams = [
  "Etoile Filante", "Gomido FC", "AS Togo-Port", "Dynamo Lomé", 
  "Semassi FC", "US Masseeda", "Agaza FC", "Kotoko Tchaoudjo",
  "Unisport Kara", "AS Douanes", "Maranatha FC", "AS OTR",
  "ASKO Kara", "Foadan FC", "Aigle Azur", "Gbikinti FC",
  "Anges FC", "Lion Bleu", "AC Merlan", "Sporting Kara",
  "AS Police", "Gomido B", "Entente Bassar", "ASC Kégué"
];

export const mockMatches: Match[] = [
  // Live Matches
  {
    id: "1",
    homeTeam: "Etoile Filante",
    awayTeam: "Dynamo Lomé",
    homeScore: 2,
    awayScore: 1,
    status: "live",
    startTime: "15:00",
    minute: 67,
    leagueName: "Championnat National D1",
    odds: {
      home: 1.85,
      draw: 3.20,
      away: 2.10
    }
  },
  {
    id: "2",
    homeTeam: "AS Togo-Port",
    awayTeam: "Semassi FC",
    homeScore: 0,
    awayScore: 0,
    status: "live",
    startTime: "15:30",
    minute: 23,
    leagueName: "Championnat National D1"
  },
  
  // Upcoming Matches
  {
    id: "3",
    homeTeam: "Gomido FC",
    awayTeam: "US Masseeda",
    status: "upcoming",
    startTime: "17:00",
    leagueName: "Championnat National D1",
    odds: {
      home: 2.30,
      draw: 3.10,
      away: 1.95
    }
  },
  {
    id: "4",
    homeTeam: "Agaza FC",
    awayTeam: "Kotoko Tchaoudjo",
    status: "upcoming",
    startTime: "17:30",
    leagueName: "Championnat National D1",
    odds: {
      home: 1.75,
      draw: 3.40,
      away: 2.45
    }
  },
  {
    id: "5",
    homeTeam: "Unisport Kara",
    awayTeam: "AS Douanes",
    status: "upcoming",
    startTime: "18:00",
    leagueName: "Championnat National D2",
    odds: {
      home: 2.80,
      draw: 2.90,
      away: 1.70
    }
  },
  {
    id: "6",
    homeTeam: "Maranatha FC",
    awayTeam: "AS OTR",
    status: "upcoming",
    startTime: "19:00",
    leagueName: "Championnat National D2",
    odds: {
      home: 1.90,
      draw: 3.25,
      away: 2.15
    }
  },
  
  // Finished Matches
  {
    id: "7",
    homeTeam: "ASKO Kara",
    awayTeam: "Foadan FC",
    homeScore: 3,
    awayScore: 1,
    status: "finished",
    startTime: "13:00",
    leagueName: "Championnat National D1"
  },
  {
    id: "8",
    homeTeam: "Aigle Azur",
    awayTeam: "Gbikinti FC",
    homeScore: 1,
    awayScore: 1,
    status: "finished",
    startTime: "13:30",
    leagueName: "Championnat National D2"
  },
  {
    id: "9",
    homeTeam: "Anges FC",
    awayTeam: "Lion Bleu",
    homeScore: 2,
    awayScore: 0,
    status: "finished",
    startTime: "14:00",
    leagueName: "Coupe du Togo"
  }
];