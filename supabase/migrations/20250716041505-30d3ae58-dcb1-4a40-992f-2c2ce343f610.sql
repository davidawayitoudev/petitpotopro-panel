-- Add coach_name to teams table
ALTER TABLE public.teams ADD COLUMN coach_name text;

-- Modify players table to have first_name and last_name
ALTER TABLE public.players 
ADD COLUMN first_name text,
ADD COLUMN last_name text;

-- Update existing players data (split name into first_name and last_name)
UPDATE public.players 
SET first_name = split_part(name, ' ', 1),
    last_name = CASE 
      WHEN position(' ' in name) > 0 THEN substring(name from position(' ' in name) + 1)
      ELSE ''
    END
WHERE first_name IS NULL;

-- Drop the old name column
ALTER TABLE public.players DROP COLUMN IF EXISTS name;

-- Make first_name required
ALTER TABLE public.players ALTER COLUMN first_name SET NOT NULL;