-- REVIEW ONLY: validate on a fresh synthetic instance using schema.sql plus schema_analytics.sql.
-- Do not run against a live database or against the incompatible legacy supabase_schema.sql.
BEGIN;
DROP POLICY IF EXISTS "Public cards are viewable by everyone." ON public.cards;
DROP POLICY IF EXISTS "Users can view own cards." ON public.cards;
CREATE POLICY "Card owner can read full card" ON public.cards FOR SELECT TO authenticated
    USING (auth.uid() = user_id);
REVOKE SELECT ON public.cards FROM anon;
ALTER TABLE public.cards ALTER COLUMN is_private SET DEFAULT true;
ALTER TABLE public.cards ALTER COLUMN is_phone_private SET DEFAULT true;
ALTER TABLE public.cards ALTER COLUMN is_email_private SET DEFAULT true;

CREATE OR REPLACE FUNCTION public.get_public_card(requested_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT jsonb_build_object(
       'id', c.id, 'username_slug', c.username_slug, 'name', c.name,
       'role', c.role, 'company', c.company, 'bio', c.bio,
       'phone', CASE WHEN c.is_phone_private IS FALSE THEN c.phone ELSE NULL END,
       'email', CASE WHEN c.is_email_private IS FALSE THEN c.email ELSE NULL END,
       'is_phone_private', COALESCE(c.is_phone_private, true),
       'is_email_private', COALESCE(c.is_email_private, true),
       'theme', c.theme, 'social_links', c.social_links,
       'profile_image', c.profile_image, 'brand_logo', c.brand_logo,
       'primary_cta', c.primary_cta, 'is_private', false
    )
    FROM public.cards c
    WHERE c.username_slug = requested_slug AND c.is_private IS FALSE
    LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_public_card(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_card(text) TO anon, authenticated;

-- Anonymous telemetry is not trustworthy. Until a validated server-side endpoint
-- exists, do not let untrusted clients manufacture or flood events.
DROP POLICY IF EXISTS "Anyone can insert analytics events." ON public.analytics;
REVOKE INSERT ON public.analytics FROM anon, authenticated;
COMMIT;
