-- Update the check constraint on transactions table to allow withdrawal type
ALTER TABLE public.transactions DROP CONSTRAINT transactions_type_check;

-- Add the updated constraint that includes withdrawal
ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check 
CHECK (type = ANY (ARRAY['topup'::text, 'bet'::text, 'win'::text, 'withdrawal'::text]));