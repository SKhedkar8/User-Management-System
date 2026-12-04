# User Management System

A full-stack user-management CRUD application with an authenticated React interface, a Spring Boot REST API, and PostgreSQL. Local development serves the frontend and API over HTTPS.

## Installed software checked on this computer

| Software | Installed version | Project requirement / note |
| --- | --- | --- |
| Java (default PATH) | Eclipse Temurin 25.0.5 | Java 17 is also installed; the VS Code backend task selects Temurin 17.0.21 |
| Java 17 | Eclipse Temurin 17.0.21 | Used by the backend |
| Maven | Not on PATH | Use the included Maven Wrapper |
| Node.js | 26.13.1 | Used by Vite |
| npm | 11.20.0 | Used to install and run the frontend |
| PostgreSQL | 18.7 | Service `postgresql-x64-18` is running on port 5432 |
| VS Code | 1.146.0 | Open this project folder as a workspace |
| Spring Boot | 3.5.7 | Pinned in `backend/pom.xml` |
| React | 19.3.1 | Pinned in `frontend/package.json` |
| Vite | 8.3.8 | Frontend dev server and production build |
| Maven Wrapper | 3.3.2 / Maven 3.9.9 | Downloads Maven on its first backend run |

PostgreSQL is running, but connecting as `postgres` requires that account's password. Configure it locally as described below; do not commit credentials.

## Architecture and request flow

```text
Browser (React/Vite :5500)
    ├── https://localhost:5500/login and /register → session authentication with email/password and CSRF protection
    └── /dashboard → user form and searchable directory with inline edit and soft delete
            │ fetch with credentials + XSRF header
            ▼
Spring Boot REST API (HTTPS :8443)
    ├── AuthController → registers accounts, authenticates users, and manages the session
    ├── UserController → validates and routes user CRUD requests
    ├── UserService → normalizes data and enforces unique email addresses
    ├── ApiExceptionHandler → consistent JSON validation/error responses
    └── Spring Data JPA → PostgreSQL
```

Authentication is cookie/session based. The browser first fetches a CSRF token, sends it on state-changing requests, and includes the session cookie. Logging out invalidates the server-side session. User records are separate from the seeded administrator account.

The login page links to a registration form. New accounts must use a unique email address and a password of at least eight characters; passwords are stored as BCrypt hashes. A successful registration signs the account in immediately, and the same credentials can be used to sign in again later. As requested, registered accounts can access the full user CRUD dashboard; open registration with full directory permissions is intended for a local demo, not a public production deployment.

## PostgreSQL and pgAdmin setup on Windows

1. Start the Windows service **postgresql-x64-18** (it is already running on this system).
2. Open **pgAdmin 4**. Register a server if one is not listed: right-click **Servers → Register → Server**; name it `Local PostgreSQL`; under **Connection**, use host `localhost`, port `5432`, maintenance database `postgres`, username `postgres`, and the password chosen during PostgreSQL installation.
3. If you have not created an application login yet, open **Tools → Query Tool** on the connected `postgres` database and run the following statements separately, replacing the example password with your own strong local password:

   ```sql
   CREATE ROLE user_management_app LOGIN PASSWORD 'replace-with-your-local-password';
   ```

   ```sql
   CREATE DATABASE user_management OWNER user_management_app;
   ```

   If `user_management` already exists, right-click it, open **Properties → Security**, and grant the `user_management_app` role the required database privileges; alternatively, use the `postgres` account and its installation password in the app task.
4. In pgAdmin, expand **Servers → Local PostgreSQL → Databases** and verify `user_management` is listed. Do not save or commit a database password in the project.
5. In VS Code, set up HTTPS as described below, then run **Terminal → Run Task → Start User Management System**. The backend terminal prompts for the `user_management_app` database password. The VS Code task is configured for this dedicated database account. If instead you use `postgres`, change `DB_USERNAME` in the backend task's `options.env` to `postgres`. Open **https://localhost:5500/login**.

The backend uses `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to connect to the database. On startup, Hibernate creates the application's `admin_users`, `registered_accounts`, and `managed_users` tables in `user_management`.

## Local HTTPS setup

1. In VS Code, run **Terminal → Run Task → Setup local HTTPS certificate**. It reuses or creates a two-year localhost certificate and trusts it only for your current Windows user.
2. The task creates a password-protected PKCS#12 file and stores its randomly generated password using Windows DPAPI for the current user. Both files are under `.local-https\`, which is ignored by Git.
3. Run **Terminal → Run Task → Start User Management System**. The HTTPS certificate password is loaded automatically; the backend terminal prompts only for the PostgreSQL password.
4. Open **https://localhost:5500/login** (Vite may also show **https://127.0.0.1:5500**; both local origins are supported). The frontend calls the API at **https://localhost:8443**. Both use the local certificate; the API restricts CORS to the HTTPS frontend origins and marks CSRF/session cookies secure.

The local certificate is for development on this Windows account only. Do not copy it or its private key to production. A public deployment needs a hostname and a certificate issued by a publicly trusted certificate authority.

If registration shows a backend connection error, check that the backend terminal is still running, that it started successfully on port `8080`, and that its startup log does not report a PostgreSQL authentication or missing-database error. The login page itself can load while the backend is stopped, but registration and sign-in require both services.

## Database setup

Create a database named `user_management` using pgAdmin or `psql` with an account that can create databases:

```sql
CREATE DATABASE user_management;
```

For a manual backend start in PowerShell, configure the database credentials first:

```powershell
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "your-local-postgres-password"
```

The default connection is `jdbc:postgresql://localhost:5432/user_management`. Override it with `DB_URL` if needed. The backend requires `DB_PASSWORD` to be set rather than silently trying a default PostgreSQL password. Hibernate creates or updates the application's tables on startup.

Set the administrator email and a strong password before running the application:

```powershell
$env:APP_ADMIN_EMAIL = "admin@example.com"
$env:APP_ADMIN_PASSWORD = "choose-a-strong-local-password"
```

`APP_ADMIN_PASSWORD` and `DB_PASSWORD` are required; the application does not provide default credentials. The first successful startup stores the administrator password as a BCrypt hash; changing the environment password later does not replace an already-created administrator.

## Install and run

Open the workspace root in VS Code. In its integrated terminal, install frontend dependencies once:

```powershell
$env:Path = "C:\Program Files\nodejs;$env:Path"
Set-Location .\frontend
npm install
Set-Location ..
```

Start both services using **Terminal → Run Task → Start User Management System**. VS Code prompts for your local PostgreSQL password and the initial administrator password, then starts the backend and frontend in separate integrated terminals, with their working directories set to `backend` and `frontend`. The frontend task also adds the installed Node.js directory to its PATH.

The first backend run uses `backend\mvnw.cmd` and downloads Maven/dependencies if they are not cached. With the local HTTPS profile enabled, the frontend is at **https://localhost:5500/login** and the API is at **https://localhost:8443**.

To run either service separately, use its VS Code task, or run these commands from the corresponding folder:

```powershell
# backend (with DB_USERNAME, DB_PASSWORD, APP_ADMIN_EMAIL, APP_ADMIN_PASSWORD set)
.\mvnw.cmd spring-boot:run

# frontend
npm run dev
```

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/auth/csrf` | Obtain a CSRF token |
| POST | `/api/auth/login` | Sign in (`{"email":"...","password":"..."}`) |
| POST | `/api/auth/register` | Register and sign in (`{"email":"...","password":"..."}`) |
| GET | `/api/auth/me` | Get the current administrator |
| POST | `/api/auth/logout` | Invalidate the current session |
| GET | `/api/users` | List active users |
| GET | `/api/users?includeInactive=true` | List active and inactive users |
| GET | `/api/users/{id}` | Get one user |
| POST | `/api/users` | Create a user |
| PUT | `/api/users/{id}` | Update a user |
| DELETE | `/api/users/{id}` | Mark a user inactive without removing its data |

User request JSON shape: `{"fullName":"Alex Morgan","email":"alex@example.com","phone":"+1 555 010 1234","department":"Engineering"}`. Name and email are required; email is validated and unique; phone and department are optional. User responses also include an `active` boolean. Invalid input returns HTTP 400 with `fieldErrors`, duplicates return 409, unknown or inactive IDs return 404, and unauthenticated API requests return 401.

The user directory shows active users by default. Deleting a user marks the record inactive in the database; use the **Show inactive** option in the directory to display inactive records and their status.

Import `postman\UserManagement.postman_collection.json` into Postman. Set the collection variables `baseUrl`, `adminEmail`, and `adminPassword`, then run requests in order; Postman retains the session and CSRF cookies.

## Tests

```powershell
# Backend unit tests
Set-Location .\backend
.\mvnw.cmd test

# Frontend tests and production build
$env:Path = "C:\Program Files\nodejs;$env:Path"
Set-Location ..\frontend
npm test
npm run build
```

The backend tests include an H2-backed end-to-end API test for registration, authenticated session, and all user CRUD operations. H2 is test-only; the running application continues to use PostgreSQL.
