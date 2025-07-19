-- Add some test funds to the current user's wallet for testing betting
UPDATE public.wallets 
SET balance = 5000, updated_at = now()
WHERE id = 'ee33117f-f44c-486b-93e3-0d1e74785c64';

-- Insert a transaction record for the balance update
INSERT INTO public.transactions (user_id, amount, type)
VALUES ('ee33117f-f44c-486b-93e3-0d1e74785c64', 5000, 'topup');