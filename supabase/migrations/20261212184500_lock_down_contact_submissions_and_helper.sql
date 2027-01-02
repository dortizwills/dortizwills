-- The contact form only inserts; public roles need nothing else on this table.
REVOKE SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.contact_submissions FROM anon, authenticated;
-- Leftover analytics helper, not used by any trigger; keep it but stop public calls.
REVOKE EXECUTE ON FUNCTION public.update_last_activity_column() FROM PUBLIC, anon, authenticated;
