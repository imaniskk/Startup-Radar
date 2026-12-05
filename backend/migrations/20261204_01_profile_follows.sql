CREATE TABLE IF NOT EXISTS public.profile_follow (
    follower_id uuid NOT NULL REFERENCES public."user" (user_id) ON DELETE CASCADE,
    followed_id uuid NOT NULL REFERENCES public."user" (user_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT profile_follow_pkey PRIMARY KEY (follower_id, followed_id),
    CONSTRAINT profile_follow_no_self CHECK (follower_id <> followed_id)
);

ALTER TABLE public.profile_follow ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profile_follow FROM anon, PUBLIC;
GRANT SELECT, INSERT, DELETE ON public.profile_follow TO authenticated;

CREATE POLICY "Users can read their own follows"
    ON public.profile_follow
    FOR SELECT
    TO authenticated
    USING (follower_id = (SELECT auth.uid()));

CREATE POLICY "Users can follow other profiles"
    ON public.profile_follow
    FOR INSERT
    TO authenticated
    WITH CHECK (
        follower_id = (SELECT auth.uid())
        AND followed_id <> (SELECT auth.uid())
    );

CREATE POLICY "Users can unfollow profiles they follow"
    ON public.profile_follow
    FOR DELETE
    TO authenticated
    USING (follower_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.profile_follow_counts(profile_id uuid)
RETURNS TABLE (followers_count bigint, following_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        (SELECT count(*) FROM public.profile_follow AS f WHERE f.followed_id = profile_id),
        (SELECT count(*) FROM public.profile_follow AS f WHERE f.follower_id = profile_id);
$$;

REVOKE ALL ON FUNCTION public.profile_follow_counts(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.profile_follow_counts(uuid) TO anon, authenticated;
