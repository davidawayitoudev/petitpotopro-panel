-- Delete the specific match AMAZON FC vs ARGENT LIQUIDE PLUS
DELETE FROM matches 
WHERE id = '44d1a883-598d-4d7e-8117-df09d49ae005';

-- Log the admin action
INSERT INTO admin_logs (admin_user_id, action, details)
VALUES (
  '00000000-0000-0000-0000-000000000000'::uuid,
  'Supprimé un match via requête directe',
  '{"match_id": "44d1a883-598d-4d7e-8117-df09d49ae005", "match_name": "AMAZON FC vs ARGENT LIQUIDE PLUS", "deleted_by": "system_request"}'::jsonb
);