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
