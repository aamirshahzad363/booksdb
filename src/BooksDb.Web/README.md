# Bluebird Books

Responsive React and TypeScript frontend for the BooksDb ASP.NET Core API.

## Run locally

Start the API from the repository root:

```sh
export ConnectionStrings__BooksDb='Host=localhost;Port=5432;Database=booksdb;Username=<database-user>'
export Jwt__SigningKey="$(openssl rand -base64 48)"
dotnet run --project src/BooksDb.Api --launch-profile http
```

In another terminal:

```sh
cd src/BooksDb.Web
npm ci
npm run dev
```

Vite runs at `http://localhost:5173`. The API allows this development origin (and `http://127.0.0.1:5173`) through its development CORS policy. The API base URL defaults to `http://localhost:5098`; set `VITE_API_BASE_URL` to override it.

## Features

- Discover books, search loaded catalog entries, paginate, and view details.
- Register, sign in, and edit or delete your own profile.
- Authenticated users can add, edit, and remove books from the shared catalog.
- Mobile navigation, responsive layouts, visible focus states, and accessible form feedback.

JWT access tokens are held in memory and are not written to browser storage. Reloading the page signs the user out.

## Quality checks

```sh
npm run build
npm test
npm run lint
```
