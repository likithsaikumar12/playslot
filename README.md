# PlaySlot

**A full-stack sports venue discovery and booking platform.**

PlaySlot connects players with sports venues and gives venue owners and administrators dedicated tools to manage availability, bookings and accounts. The application supports flexible time-range selection and recurring schedules instead of requiring owners to create every day's slots manually.

## Features

| Player | Venue owner | Administrator |
| --- | --- | --- |
| Browse sports and venues | Manage owned venues | Manage users and owner approvals |
| View availability and select a time range | Configure recurring schedules and date-specific overrides | Manage sports |
| Book a venue and view bookings | Manage venue bookings | Access the administrative dashboard |
| Complete a simulated payment | Access the owner dashboard | Enable or disable accounts |

All three roles have dedicated dashboards, profile editing, password changes and account preferences. Profile avatars use authenticated upload and retrieval. Email notification infrastructure is configured for simulated delivery by default.

> Portfolio demo: payments are simulated. No real money is collected, and production demo emails are not delivered to real recipients.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Axios, React Router |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA, Hibernate |
| Database | MariaDB, Flyway |
| Authentication | JWT bearer tokens, BCrypt password hashing, role-based access |
| Build tools | Maven, npm |

## Architecture

```mermaid
flowchart LR
    A[Player / Owner / Admin] --> B[React frontend]
    B -->|REST API / JWT| C[Spring Boot backend]
    C --> D[(MariaDB)]
    C --> E[Avatar storage]
    F[Flyway migrations] --> D
```

## Project structure

```text
playslot/
├── backend/
│   ├── src/main/java/com/example/backend/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── repository/
│   │   ├── security/
│   │   └── service/
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   ├── application-prod.properties
│   │   └── db/migration/
│   ├── run-backend.ps1
│   └── pom.xml
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Local setup

### Prerequisites

- JDK 21 or newer compatible with the project
- Node.js and npm compatible with the included Vite version
- MariaDB (a local XAMPP installation can be used)
- Git
- Maven wrapper or Maven

### 1. Database and backend

Start MariaDB. Use a dedicated local database account where possible. The default database is `playslot`; the connection URL and username can be overridden with environment variables. For a fresh installation, create an empty database first. Flyway applies the checked-in migrations automatically; Hibernate validates the resulting schema.

From the project root, in Windows PowerShell:

```powershell
cd backend
$env:DB_USERNAME = "YOUR_LOCAL_DATABASE_USER"
.\run-backend.ps1 -PromptDatabasePassword
```

Enter the database password when requested. The launcher supplies a stable local JWT key and the local demo payment setting. If Windows blocks the downloaded launcher, inspect it, then unblock the trusted file with `Unblock-File -LiteralPath .\run-backend.ps1` where permitted by your organization's execution policy.

On a fresh database, use the launcher's `-SetupAdmin` option to configure initial administrator details privately when required. Never commit credentials. For an existing non-Flyway database, back it up and consult the guarded adoption procedure before running migrations.

The backend listens on `http://localhost:8080` by default.

### 2. Frontend

Open a separate terminal at the project root:

```bash
cd frontend
npm install
npm run dev
```

If the repository contains a current package-lock.json, `npm ci` may be used instead of `npm install`.

Open **http://localhost:5173**.

The Vite development proxy forwards `/api` requests to the backend.

### 3. Production build

From the corresponding folders:

```bash
# frontend
npm run build
```

```bash
# backend (Maven installed)
mvn clean package
```

## API overview

| API prefix | Purpose |
| --- | --- |
| `/api/auth` | Registration, login and current profile |
| `/api/sports` | Sports catalogue |
| `/api/venues` | Public venue discovery |
| `/api/player` | Player operations |
| `/api/owner` | Venue owner operations |
| `/api/admin` | Administrative operations |
| `/api/account` | Profile, password, avatar and account preferences |

Protected routes require a valid bearer token and an appropriate role. The backend validates access independently of frontend navigation.

## Deployment configuration

The production profile is activated using `SPRING_PROFILES_ACTIVE=prod`. Configure the actual values privately on the hosting platform rather than in source code.

| Environment variable | Purpose |
| --- | --- |
| `DB_URL` | Hosted MariaDB JDBC URL |
| `DB_USERNAME`, `DB_PASSWORD` | Database credentials |
| `JWT_SECRET` | Stable private signing secret |
| `CORS_ALLOWED_ORIGINS` | Exact allowed frontend origins |
| `PORT` | Backend HTTP port |
| `MOCK_PAYMENT_ENABLED` | Enable simulated payments for a demo |
| `AVATAR_DIRECTORY` | Writable persistent avatar directory, if available |
| `VITE_API_BASE_URL` | Public backend API URL, set before building the frontend |

See the backend and frontend `.env.example` files for variable examples. These are references, not actual credentials. The frontend host needs a single-page application routing fallback. The repository includes database migration source files; it does not require a local database export.

Live hosting instructions and the live demo URL will be added after deployment.

## Roadmap

- Live payment provider integration
- Verified email delivery and account recovery
- Further reporting, automated testing and monitoring

## Author

**Likith Sai Kumar Kurupuri**  
B.Tech Computer Science and Engineering
