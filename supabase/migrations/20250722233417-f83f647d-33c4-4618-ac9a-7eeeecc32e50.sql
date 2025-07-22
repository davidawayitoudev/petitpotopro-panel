-- Delete related data first, then the match
-- Delete transactions related to this match
DELETE FROM transactions WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Delete bets related to this match
DELETE FROM bets WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Delete favorite_matches related to this match
DELETE FROM favorite_matches WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Delete match_events related to this match
DELETE FROM match_events WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Delete match_votes related to this match
DELETE FROM match_votes WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Delete notifications related to this match
DELETE FROM notifications WHERE match_id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Finally delete the match
DELETE FROM matches WHERE id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Log the admin action
INSERT INTO admin_logs (admin_user_id, action, details)
VALUES (
  '00000000-0000-0000-0000-000000000000'::uuid,
  'Supprimé un match et toutes ses données associées',
  '{"match_id": "44d1a883-598d-4d7e-8117-df09d49ae005", "match_name": "AMAZON FC vs ARGENT LIQUIDE PLUS", "deleted_by": "system_request"}'::jsonb
);