BEGIN;

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'User',
    ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'users_role_check' AND conrelid = 'public.users'::regclass
    ) THEN
        ALTER TABLE public.users
            ADD CONSTRAINT users_role_check CHECK (role IN ('User', 'Admin'));
    END IF;
END;
$$;

UPDATE public.users SET role = 'User' WHERE role IS NULL OR role NOT IN ('User', 'Admin');
UPDATE public.users SET must_change_password = false WHERE must_change_password IS NULL;

CREATE OR REPLACE PROCEDURE public.api_users_register(
    IN p_username varchar(50),
    IN p_email varchar(254),
    IN p_password_hash text,
    IN p_first_name varchar(100),
    IN p_last_name varchar(100),
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO public.users (username, email, password_hash, first_name, last_name, role, must_change_password)
    VALUES (trim(p_username), lower(trim(p_email)), p_password_hash, nullif(trim(p_first_name), ''),
            nullif(trim(p_last_name), ''), 'User', false)
    RETURNING jsonb_build_object(
        'id', id, 'username', username, 'email', email, 'firstName', first_name, 'lastName', last_name,
        'role', role, 'mustChangePassword', must_change_password, 'createdAt', created_at, 'updatedAt', updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_find_for_login(
    IN p_login text,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    SELECT jsonb_build_object(
        'id', id, 'username', username, 'email', email, 'passwordHash', password_hash,
        'firstName', first_name, 'lastName', last_name, 'role', role,
        'mustChangePassword', must_change_password, 'createdAt', created_at, 'updatedAt', updated_at
    ) INTO p_result
    FROM public.users
    WHERE (position('@' IN p_login) > 0 AND email = lower(trim(p_login)))
       OR (position('@' IN p_login) = 0 AND username = trim(p_login))
    LIMIT 1;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_get_by_id(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    SELECT jsonb_build_object(
        'id', id, 'username', username, 'email', email, 'firstName', first_name, 'lastName', last_name,
        'role', role, 'mustChangePassword', must_change_password, 'createdAt', created_at, 'updatedAt', updated_at
    ) INTO p_result
    FROM public.users
    WHERE id = p_id;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_update_profile(
    IN p_id bigint,
    IN p_patch jsonb,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE public.users AS u
    SET username = CASE WHEN p_patch ? 'username' THEN trim(p_patch->>'username') ELSE u.username END,
        email = CASE WHEN p_patch ? 'email' THEN lower(trim(p_patch->>'email')) ELSE u.email END,
        first_name = CASE WHEN p_patch ? 'firstName' THEN nullif(trim(p_patch->>'firstName'), '') ELSE u.first_name END,
        last_name = CASE WHEN p_patch ? 'lastName' THEN nullif(trim(p_patch->>'lastName'), '') ELSE u.last_name END,
        updated_at = CURRENT_TIMESTAMP
    WHERE u.id = p_id
    RETURNING jsonb_build_object(
        'id', u.id, 'username', u.username, 'email', u.email, 'firstName', u.first_name, 'lastName', u.last_name,
        'role', u.role, 'mustChangePassword', u.must_change_password, 'createdAt', u.created_at, 'updatedAt', u.updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_change_password(
    IN p_id bigint,
    IN p_password_hash text,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE public.users
    SET password_hash = p_password_hash, must_change_password = false, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id;
    p_result := jsonb_build_object('changed', FOUND);
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_list(
    IN p_search text,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    SELECT coalesce(jsonb_agg(
        jsonb_build_object(
            'id', id, 'username', username, 'email', email, 'role', role,
            'mustChangePassword', must_change_password, 'createdAt', created_at
        ) ORDER BY username
    ), '[]'::jsonb)
    INTO p_result
    FROM public.users
    WHERE nullif(trim(p_search), '') IS NULL
       OR username ILIKE '%' || trim(p_search) || '%'
       OR email ILIKE '%' || trim(p_search) || '%';
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_promote(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE public.users
    SET role = 'Admin', updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id
    RETURNING jsonb_build_object(
        'id', id, 'username', username, 'email', email, 'role', role,
        'mustChangePassword', must_change_password, 'createdAt', created_at
    ) INTO p_result;
END;
$$;

COMMIT;
