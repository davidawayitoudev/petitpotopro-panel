-- Supprimer la vue problématique coupon_summary qui cause des problèmes de sécurité
DROP VIEW IF EXISTS public.coupon_summary;