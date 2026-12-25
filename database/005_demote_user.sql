BEGIN;

CREATE OR REPLACE PROCEDURE public.api_users_demote(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql AS $$
DECLARE
    target_role text;
    admin_count integer;
BEGIN
    SELECT role INTO target_role
    FROM public.users
    WHERE id = p_id;

    IF target_role IS NULL THEN
        p_result := NULL;
        RETURN;
    END IF;

    IF target_role <> 'Admin' THEN
        SELECT jsonb_build_object(
            'id', id,
            'username', username,
            'email', email,
            'role', role,
            'mustChangePassword', must_change_password,
            'createdAt', created_at
        ) INTO p_result
        FROM public.users
        WHERE id = p_id;
        RETURN;
    END IF;

    SELECT count(*) INTO admin_count
    FROM public.users
    WHERE role = 'Admin';

    IF admin_count <= 1 THEN
        RAISE EXCEPTION 'Cannot demote the last administrator'
            USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.users
    SET role = 'User', updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id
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
