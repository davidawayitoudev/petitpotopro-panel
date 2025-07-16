-- Create players table
CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  position text,
  jersey_number integer,
  created_at timestamp WITH TIME ZONE DEFAULT now(),
  updated_at timestamp WITH TIME ZONE DEFAULT now()
);

-- Create match_events table for goals and other events
CREATE TABLE public.match_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid REFERENCES matches(id) ON DELETE CASCADE NOT NULL,
  team_id uuid REFERENCES teams(id) NOT NULL,
  player_id uuid REFERENCES players(id),
  type text CHECK (type IN ('goal', 'card', 'substitution')) NOT NULL,
  minute integer,
  details jsonb,
  created_at timestamp WITH TIME ZONE DEFAULT now()
);

-- Create match_votes table for fan voting
CREATE TABLE public.match_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  match_id uuid REFERENCES matches(id) ON DELETE CASCADE NOT NULL,
  player_id uuid REFERENCES players(id) NOT NULL,
  created_at timestamp WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, match_id)
);

-- Enable RLS on all new tables
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_votes ENABLE ROW LEVEL SECURITY;

-- RLS policies for players table
CREATE POLICY "Players are publicly readable" 
ON public.players 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage players" 
ON public.players 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- RLS policies for match_events table
CREATE POLICY "Match events are publicly readable" 
ON public.match_events 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage match events" 
ON public.match_events 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- RLS policies for match_votes table
CREATE POLICY "Users can view all match votes" 
ON public.match_votes 
FOR SELECT 
USING (true);

CREATE POLICY "Users can insert their own votes" 
ON public.match_votes 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own votes" 
ON public.match_votes 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add triggers for updated_at
CREATE TRIGGER update_players_updated_at
  BEFORE UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add indexes for better performance
CREATE INDEX idx_players_team_id ON public.players(team_id);
CREATE INDEX idx_match_events_match_id ON public.match_events(match_id);
CREATE INDEX idx_match_events_player_id ON public.match_events(player_id);
CREATE INDEX idx_match_votes_match_id ON public.match_votes(match_id);
CREATE INDEX idx_match_votes_user_match ON public.match_votes(user_id, match_id);