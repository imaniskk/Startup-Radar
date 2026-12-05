CREATE TABLE IF NOT EXISTS public.notification (
    notification_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public."user"(user_id) ON DELETE CASCADE,
    type text NOT NULL CHECK (type IN (
        'application_submitted',
        'application_accepted',
        'application_rejected'
    )),
    title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
    body text CHECK (body IS NULL OR length(body) <= 1000),
    link text CHECK (link IS NULL OR length(link) <= 500),
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notification_user_created_idx
    ON public.notification (user_id, created_at DESC);

ALTER TABLE public.notification ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their notifications" ON public.notification;
CREATE POLICY "Users read their notifications"
    ON public.notification FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users mark their notifications read" ON public.notification;
CREATE POLICY "Users mark their notifications read"
    ON public.notification FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()));

GRANT SELECT ON public.notification TO authenticated;
GRANT UPDATE (read_at) ON public.notification TO authenticated;

CREATE OR REPLACE FUNCTION public.radar_create_notification(
    p_user_id uuid,
    p_type text,
    p_title text,
    p_body text DEFAULT NULL,
    p_link text DEFAULT NULL
)
RETURNS public.notification
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    created public.notification%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    IF p_type NOT IN ('application_submitted', 'application_accepted', 'application_rejected') THEN
        RAISE EXCEPTION 'Invalid notification type';
    END IF;

    INSERT INTO public.notification (user_id, type, title, body, link)
    VALUES (
        p_user_id,
        p_type,
        btrim(p_title),
        NULLIF(btrim(p_body), ''),
        NULLIF(btrim(p_link), '')
    )
    RETURNING * INTO created;

    RETURN created;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.radar_create_notification(uuid, text, text, text, text)
    TO authenticated;