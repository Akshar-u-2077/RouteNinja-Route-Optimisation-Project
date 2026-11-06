# RouteNinja — Module 4

**Smart and Explainable Route Optimization System**

This branch contains the current work for **Module 4: User Workspace & Route Management**. Module 4 provides the authenticated workspace and Express gateway through which users enter and access the RouteNinja application.

## Module 4 scope

Module 4 currently owns:

- User registration and login
- Password hashing with bcrypt
- JWT authentication and protected routes
- User profile management
- Dashboard and navigation foundation
- Vehicle and workspace records planned for the next stages
- Saved routes, route history, and user preferences planned for the next stages
- Express gateway orchestration

Module 4 does **not** implement the specialized business logic of the other modules:

- **Module 1:** geocoding, address validation, coordinates, and road-network matrices
- **Module 2:** Nearest Neighbor, 2-Opt, TSP, matrix validation, and route calculation
- **Module 3:** explanations, alternatives, simulations, fuel/cost/emissions estimates, and risk analysis

## Current implementation status

### Completed and verified

- PostgreSQL authentication migration
- `workspace.users` and `workspace.user_profiles` tables
- Express gateway health endpoint
- User registration
- bcrypt password hashing
- User login
- JWT generation and verification
- Protected authentication endpoint
- Profile retrieval
- Profile update
- Password change
- Invalid and unauthenticated request handling

### Planned next

- Dashboard endpoints and React dashboard shell
- Navigation to Modules 1, 2, and 3
- Vehicle management
- Saved route and route history workflows
- User preferences
- Gateway integration with the other services

## Technology stack

- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Database schema:** `workspace`
- **Authentication:** bcryptjs and jsonwebtoken
- **Frontend:** React (planned/in progress)
- **API style:** REST/JSON
- **API prefix:** `/api/v1`

## Project structure

```text
backend/
└── gateway/
    ├── package.json
    ├── .env                 # Local only; never commit
    └── src/
        ├── config/
        │   └── db.js
        ├── controllers/
        │   ├── accountController.js
        │   └── authControllers.js
        ├── middleware/
        │   └── authMiddleware.js
        ├── routes/
        │   ├── accountRoutes.js
        │   └── authRoutes.js
        └── server.js

database/
└── migrations/
    └── 001_create_authentication_workspace.sql

docs/
└── module-plans/
    ├── MODULE_4/
    │   └── baseline.md
    └── MODULE_4_WORKSPACE.md
```

## Local setup

### Requirements

- Node.js and npm
- PostgreSQL
- A PostgreSQL database with permission to create the `workspace` schema and `pgcrypto` extension

### Install gateway dependencies

From `backend/gateway`:

```powershell
npm install
```

### Configure environment variables

Create `backend/gateway/.env` locally. Do not commit this file.

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=your_database_name
JWT_SECRET=your_long_random_secret
```

### Apply the database migration

Run the migration using your PostgreSQL tool or client:

```text
database/migrations/001_create_authentication_workspace.sql
```

The migration creates:

- `workspace.users`
- `workspace.user_profiles`

Passwords must be stored as bcrypt hashes, never as plaintext.

### Start the gateway

From `backend/gateway`:

```powershell
npm.cmd run dev
```

The gateway runs on:

```text
http://localhost:3000
```

PowerShell users may need `npm.cmd` instead of `npm` when script execution is restricted.

## API endpoints

### Health check

```text
GET /health
```

### Authentication

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
GET  /api/v1/auth/me       # Requires a JWT
```

Example registration body:

```json
{
  "email": "user@example.com",
  "password": "your-password",
  "displayName": "RouteNinja User"
}
```

Example login body:

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

### Account management

```text
GET   /api/v1/account/profile   # Requires a JWT
PATCH /api/v1/account/profile   # Requires a JWT
PATCH /api/v1/account/password  # Requires a JWT
```

Send the token using:

```text
Authorization: Bearer <jwt>
```

The authenticated user ID is taken from the verified JWT. Clients must not provide a user ID to select another user's account data.

## Validation commands

From the repository root:

```powershell
node --check backend/gateway/src/controllers/authControllers.js
node --check backend/gateway/src/controllers/accountController.js
node --check backend/gateway/src/middleware/authMiddleware.js
node --check backend/gateway/src/routes/authRoutes.js
node --check backend/gateway/src/routes/accountRoutes.js
node --check backend/gateway/src/server.js
```

The current authentication flow has been manually verified for registration, login, protected access, profile retrieval, profile updates, password changes, and invalid authentication cases.

## Branch

Current development branch:

```text
feature/MODULE_4
```

This branch is focused on Module 4 and should not contain the internal implementation logic of Modules 1, 2, or 3.
