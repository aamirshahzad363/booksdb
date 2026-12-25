BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx
    ON public.users (lower(username));

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx
    ON public.users (lower(email));

CREATE OR REPLACE PROCEDURE public.api_users_admin_create(
    IN p_username varchar(50),
    IN p_email varchar(254),
    IN p_password_hash text,
    IN p_first_name varchar(100),
    IN p_last_name varchar(100),
    IN p_must_change_password boolean,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF nullif(trim(p_first_name), '') IS NULL OR nullif(trim(p_last_name), '') IS NULL THEN
        RAISE EXCEPTION 'First name and last name are required'
            USING ERRCODE = '23514';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.users
        WHERE lower(username) = lower(trim(p_username))
    ) THEN
        RAISE EXCEPTION 'Username already exists'
            USING ERRCODE = '23505';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.users
        WHERE lower(email) = lower(trim(p_email))
    ) THEN
        RAISE EXCEPTION 'Email already exists'
            USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.users (
        username,
        email,
        password_hash,
        first_name,
        last_name,
        role,
        must_change_password
    )
    VALUES (
        trim(p_username),
        lower(trim(p_email)),
        p_password_hash,
        trim(p_first_name),
        trim(p_last_name),
        'User',
        coalesce(p_must_change_password, false)
    )
    RETURNING jsonb_build_object(
        'id', id,
        'username', username,
        'email', email,
        'role', role,
        'mustChangePassword', must_change_password,
        'createdAt', created_at
    ) INTO p_result;
END;
$$;

COMMIT;
