# BooksDb API

An ASP.NET Core REST API backed by PostgreSQL stored procedures. It uses the existing local `booksdb` database and its `users` and `books` tables.

## Requirements

- .NET 11 SDK
- PostgreSQL running on `localhost:5432`
- The `booksdb` database and the existing `users` and `books` tables

## Configure the database

Apply the stored procedures to the existing database:

```sh
psql -h localhost -U <database-user> -d booksdb -v ON_ERROR_STOP=1 -f database/001_api_procedures.sql
```

The database role in the API connection string needs permission to execute the procedures and access the underlying tables.

To populate the catalog with a curated set of 200 well-known books after applying the procedures, run:

```sh
psql -h localhost -U <database-user> -d booksdb -v ON_ERROR_STOP=1 -f database/002_seed_famous_books.sql
```

The seed script uses the book-creation procedure, skips title/author pairs that already exist, and is safe to rerun.

## Configure and run

Set the connection string and a private signing key in your shell. Do not commit the signing key.

```sh
export ConnectionStrings__BooksDb='Host=localhost;Port=5432;Database=booksdb;Username=<database-user>'
export Jwt__SigningKey="$(openssl rand -base64 48)"
dotnet restore
dotnet test
dotnet run --project src/BooksDb.Api
```

`GET /health` checks that the API process is responding. The signing key must be at least 32 bytes. In production, serve the API over HTTPS and use a managed secret store for the key and database credentials.

## Routes

### Authentication and account

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` / `HEAD` | `/api/users/me` | Authenticated |
| `PUT` / `PATCH` / `DELETE` | `/api/users/me` | Authenticated |

Registration and login accept a username or email plus password as appropriate. Passwords are hashed by ASP.NET Core Identity before storage. Tokens are signed JWTs with a 15-minute lifetime. User API responses never contain password hashes, and users cannot list or access other accounts.

### Books

| Method | Route | Access |
| --- | --- | --- |
| `GET` / `HEAD` | `/api/books` | Public |
| `GET` / `HEAD` | `/api/books/{id}` | Public |
| `POST` | `/api/books` | Authenticated |
| `PUT` / `PATCH` / `DELETE` | `/api/books/{id}` | Authenticated |
| `OPTIONS` | `/api/books` or `/api/books/{id}` | Public |

Book listing supports `limit` (1–100, default 100) and `offset` (default 0). The current schema models a shared catalog, so any authenticated user can modify any book. Add book ownership before using this as a per-user library.

All data operations are performed by the procedures in `database/001_api_procedures.sql`. Unique-value conflicts return `409`; invalid input returns `400`; missing resources return `404`.

## Administration

Apply `database/003_admin_roles.sql`, then start the API once. It creates or promotes `admin` with email `aamirshahzadasif@msn.com` and initial password `admiPass`, and marks the account for first-login password change. Change that password immediately; the initial plaintext password is for bootstrap only and is never stored.

Only users with the `Admin` role can create, update, or delete books. Administrators can search and promote users from `/admin/users` in the React app.

Apply `database/004_user_password_and_admin_create.sql` for case-insensitive username/email uniqueness and administrator-created users. Administrators can create users from `/admin/users`; created users require first and last names and can be flagged to change password on first login.

## React application

The responsive React/TypeScript frontend lives in `src/BooksDb.Web`. It uses the blue/silver palette, connects to the API at `http://localhost:5098` by default, and keeps access tokens in memory rather than browser storage.

The ASP.NET Core development configuration allows the Vite origins `http://localhost:5173` and `http://127.0.0.1:5173`. Configure `Cors__AllowedOrigins__0` (and additional indexed values as needed) for the deployed frontend origin.

Run the API from one terminal, then start the frontend from another:

```sh
export ConnectionStrings__BooksDb='Host=localhost;Port=5432;Database=booksdb;Username=<database-user>'
export Jwt__SigningKey="$(openssl rand -base64 48)"
dotnet run --project src/BooksDb.Api --launch-profile http
```

```sh
cd src/BooksDb.Web
npm ci
npm run dev
```

Set `VITE_API_BASE_URL` when the API is hosted at a different address; see `src/BooksDb.Web/.env.example`. The frontend checks are:

```sh
npm run build
npm test
npm run lint
```

Registration and login create short-lived JWT sessions held in memory. Refreshing the page signs the user out; add a server-managed refresh-token flow before requiring persistent sessions. Book records belong to the shared catalog, and any signed-in user can edit them.
