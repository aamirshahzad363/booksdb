BEGIN;

CREATE OR REPLACE PROCEDURE public.api_users_register(
    IN p_username varchar(50),
    IN p_email varchar(254),
    IN p_password_hash text,
    IN p_first_name varchar(100),
    IN p_last_name varchar(100),
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO public.users (username, email, password_hash, first_name, last_name)
    VALUES (trim(p_username), lower(trim(p_email)), p_password_hash, nullif(trim(p_first_name), ''), nullif(trim(p_last_name), ''))
    RETURNING jsonb_build_object(
        'id', id,
        'username', username,
        'email', email,
        'firstName', first_name,
        'lastName', last_name,
        'createdAt', created_at,
        'updatedAt', updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_find_for_login(
    IN p_login text,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT jsonb_build_object(
        'id', id,
        'username', username,
        'email', email,
        'passwordHash', password_hash,
        'firstName', first_name,
        'lastName', last_name,
        'createdAt', created_at,
        'updatedAt', updated_at
    )
    INTO p_result
    FROM public.users
    WHERE CASE
        WHEN position('@' IN p_login) > 0 THEN email = lower(trim(p_login))
        ELSE username = trim(p_login)
    END
    LIMIT 1;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_get_by_id(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT jsonb_build_object(
        'id', id,
        'username', username,
        'email', email,
        'firstName', first_name,
        'lastName', last_name,
        'createdAt', created_at,
        'updatedAt', updated_at
    )
    INTO p_result
    FROM public.users
    WHERE id = p_id;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_update_profile(
    IN p_id bigint,
    IN p_patch jsonb,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.users AS u
    SET username = CASE WHEN p_patch ? 'username' THEN trim(p_patch->>'username') ELSE u.username END,
        email = CASE WHEN p_patch ? 'email' THEN lower(trim(p_patch->>'email')) ELSE u.email END,
        first_name = CASE WHEN p_patch ? 'firstName' THEN nullif(trim(p_patch->>'firstName'), '') ELSE u.first_name END,
        last_name = CASE WHEN p_patch ? 'lastName' THEN nullif(trim(p_patch->>'lastName'), '') ELSE u.last_name END,
        updated_at = CURRENT_TIMESTAMP
    WHERE u.id = p_id
    RETURNING jsonb_build_object(
        'id', u.id,
        'username', u.username,
        'email', u.email,
        'firstName', u.first_name,
        'lastName', u.last_name,
        'createdAt', u.created_at,
        'updatedAt', u.updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_update_password_hash(
    IN p_id bigint,
    IN p_password_hash text,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.users
    SET password_hash = p_password_hash,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id;
    p_result := jsonb_build_object('updated', FOUND);
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_users_delete(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM public.users WHERE id = p_id;
    p_result := jsonb_build_object('deleted', FOUND);
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_list(
    IN p_limit integer,
    IN p_offset integer,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', b.id,
                'title', b.title,
                'author', b.author,
                'isbn', b.isbn,
                'description', b.description,
                'publisher', b.publisher,
                'publicationYear', b.publication_year,
                'genre', b.genre,
                'createdAt', b.created_at,
                'updatedAt', b.updated_at
            ) ORDER BY b.id
        ),
        '[]'::jsonb
    )
    INTO p_result
    FROM (
        SELECT *
        FROM public.books
        ORDER BY id
        LIMIT p_limit
        OFFSET p_offset
    ) AS b;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_get_by_id(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT jsonb_build_object(
        'id', id,
        'title', title,
        'author', author,
        'isbn', isbn,
        'description', description,
        'publisher', publisher,
        'publicationYear', publication_year,
        'genre', genre,
        'createdAt', created_at,
        'updatedAt', updated_at
    )
    INTO p_result
    FROM public.books
    WHERE id = p_id;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_create(
    IN p_title varchar(255),
    IN p_author varchar(255),
    IN p_isbn varchar(17),
    IN p_description text,
    IN p_publisher varchar(255),
    IN p_publication_year smallint,
    IN p_genre varchar(100),
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO public.books (title, author, isbn, description, publisher, publication_year, genre)
    VALUES (
        trim(p_title),
        trim(p_author),
        nullif(trim(p_isbn), ''),
        p_description,
        nullif(trim(p_publisher), ''),
        p_publication_year,
        nullif(trim(p_genre), '')
    )
    RETURNING jsonb_build_object(
        'id', id,
        'title', title,
        'author', author,
        'isbn', isbn,
        'description', description,
        'publisher', publisher,
        'publicationYear', publication_year,
        'genre', genre,
        'createdAt', created_at,
        'updatedAt', updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_replace(
    IN p_id bigint,
    IN p_title varchar(255),
    IN p_author varchar(255),
    IN p_isbn varchar(17),
    IN p_description text,
    IN p_publisher varchar(255),
    IN p_publication_year smallint,
    IN p_genre varchar(100),
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.books AS b
    SET title = trim(p_title),
        author = trim(p_author),
        isbn = nullif(trim(p_isbn), ''),
        description = p_description,
        publisher = nullif(trim(p_publisher), ''),
        publication_year = p_publication_year,
        genre = nullif(trim(p_genre), ''),
        updated_at = CURRENT_TIMESTAMP
    WHERE b.id = p_id
    RETURNING jsonb_build_object(
        'id', b.id,
        'title', b.title,
        'author', b.author,
        'isbn', b.isbn,
        'description', b.description,
        'publisher', b.publisher,
        'publicationYear', b.publication_year,
        'genre', b.genre,
        'createdAt', b.created_at,
        'updatedAt', b.updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_patch(
    IN p_id bigint,
    IN p_patch jsonb,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.books AS b
    SET title = CASE WHEN p_patch ? 'title' THEN trim(p_patch->>'title') ELSE b.title END,
        author = CASE WHEN p_patch ? 'author' THEN trim(p_patch->>'author') ELSE b.author END,
        isbn = CASE WHEN p_patch ? 'isbn' THEN nullif(trim(p_patch->>'isbn'), '') ELSE b.isbn END,
        description = CASE WHEN p_patch ? 'description' THEN p_patch->>'description' ELSE b.description END,
        publisher = CASE WHEN p_patch ? 'publisher' THEN nullif(trim(p_patch->>'publisher'), '') ELSE b.publisher END,
        publication_year = CASE
            WHEN p_patch ? 'publicationYear' THEN (p_patch->>'publicationYear')::smallint
            ELSE b.publication_year
        END,
        genre = CASE WHEN p_patch ? 'genre' THEN nullif(trim(p_patch->>'genre'), '') ELSE b.genre END,
        updated_at = CURRENT_TIMESTAMP
    WHERE b.id = p_id
    RETURNING jsonb_build_object(
        'id', b.id,
        'title', b.title,
        'author', b.author,
        'isbn', b.isbn,
        'description', b.description,
        'publisher', b.publisher,
        'publicationYear', b.publication_year,
        'genre', b.genre,
        'createdAt', b.created_at,
        'updatedAt', b.updated_at
    ) INTO p_result;
END;
$$;

CREATE OR REPLACE PROCEDURE public.api_books_delete(
    IN p_id bigint,
    INOUT p_result jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM public.books WHERE id = p_id;
    p_result := jsonb_build_object('deleted', FOUND);
END;
$$;

COMMIT;
