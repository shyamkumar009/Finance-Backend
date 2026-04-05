# Finance Data Processing and Access Control Backend

A production-structured REST API for financial record management, role-based access control, and dashboard analytics. Built with **Node.js**, **Express**, **MongoDB**, and **Mongoose**.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Role System](#role-system)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [Seeding Demo Data](#seeding-demo-data)
- [Running Tests](#running-tests)
- [API Reference](#api-reference)
  - [Auth](#auth)
  - [Users](#users)
  - [Transactions](#transactions)
  - [Dashboard](#dashboard)
- [Access Control Matrix](#access-control-matrix)
- [Optional Features Implemented](#optional-features-implemented)
- [Design Decisions & Tradeoffs](#design-decisions--tradeoffs)
- [Assumptions](#assumptions)

---

## Tech Stack

| Layer        | Technology                    |
|--------------|-------------------------------|
| Runtime      | Node.js                       |
| Framework    | Express.js                    |
| Database     | MongoDB (document database)   |
| ODM          | Mongoose                      |
| Auth         | JWT (jsonwebtoken)            |
| Validation   | express-validator             |
| Rate Limiting| express-rate-limit            |
| Password     | bcryptjs                      |
| Testing      | Jest + Supertest              |
| Logging      | Morgan (dev mode)             |

---

## Architecture Overview

The application follows a **layered architecture** with clear separation of concerns:

```
Request → Route → Middleware (auth, validation, rate limit) → Controller → Service → Model → MongoDB
                                                                                  ↓
                                                                          AppError / Response Helper
```

- **Routes** — define endpoints and attach middleware chains
- **Middleware** — handle authentication, role authorization, input validation, rate limiting, and error formatting
- **Controllers** — thin layer that reads request data and calls services, then sends responses
- **Services** — contain all business logic, database queries, and aggregations
- **Models** — define MongoDB schemas, indexes, and instance methods
- **Utils** — reusable helpers: `AppError`, `catchAsync`, `response`

This structure means business logic lives in services (testable in isolation), controllers stay clean, and routes are declarative.

---

## Role System

Three roles with distinct permissions:

| Role        | Description                                              |
|-------------|----------------------------------------------------------|
| `viewer`    | Can only view/list financial transactions                |
| `analyst`   | Can view transactions + access all dashboard insights    |
| `admin`     | Full access: manage users, create/edit/delete records    |

Roles are enforced via the `restrictTo(...roles)` middleware applied at the route level.

---

## Project Structure

```
finance-backend/
├── src/
│   ├── app.js                  # Express app setup, route mounting, error handling
│   ├── config/
│   │   └── database.js         # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── transactionController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── auth.js             # JWT protect + restrictTo role guard
│   │   ├── errorHandler.js     # Global error handler
│   │   ├── rateLimiter.js      # API + auth rate limits
│   │   └── validators.js       # express-validator rules
│   ├── models/
│   │   ├── User.js             # User schema with soft delete + role
│   │   └── Transaction.js      # Transaction schema with soft delete + indexes
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── transactionRoutes.js
│   │   └── dashboardRoutes.js
│   ├── services/
│   │   ├── authService.js      # register, login, token signing
│   │   ├── userService.js      # user CRUD + soft delete
│   │   └── transactionService.js # transaction CRUD + aggregations
│   └── utils/
│       ├── AppError.js         # Operational error class
│       ├── catchAsync.js       # Async error wrapper
│       ├── response.js         # Consistent response format helper
│       └── seeder.js           # Demo data seeder
├── tests/
│   ├── auth.test.js
│   ├── transactions.test.js
│   └── dashboard.test.js
├── .env.example
├── package.json
└── README.md
```

---

## Setup & Installation

### Prerequisites

- Node.js v18+
- MongoDB running locally or a MongoDB Atlas URI

### Steps

```bash
# 1. Clone the repository
git clone <repo-url>
cd finance-backend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

---

## Environment Variables

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/finance_db
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

## Running the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server will start at: `http://localhost:3000`

Health check: `GET http://localhost:3000/health`

---

## Seeding Demo Data

Populates the database with 3 demo users and 60 sample transactions:

```bash
npm run seed
```

**Demo credentials:**

| Role    | Email                   | Password     |
|---------|-------------------------|--------------|
| Admin   | admin@finance.com       | password123  |
| Analyst | analyst@finance.com     | password123  |
| Viewer  | viewer@finance.com      | password123  |

---

## Running Tests

Integration tests use a separate test database (`finance_test`).

```bash
npm test
```

Tests cover:
- Registration and login flows
- Token validation (missing, invalid, expired)
- Role-based access enforcement for all endpoints
- Input validation (bad amounts, invalid types, missing fields)
- Soft delete behavior
- Dashboard aggregation correctness

---

## API Reference

All API responses follow this structure:

```json
{
  "status": "success" | "fail" | "error",
  "message": "Human-readable message",
  "data": { ... },
  "meta": { "total": 50, "page": 1, "limit": 10, "totalPages": 5 }
}
```

---

### Auth

#### Register
```
POST /api/auth/register
```
Body:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secure123",
  "role": "analyst"
}
```
> `role` defaults to `viewer` if omitted.

Response `201`:
```json
{
  "status": "success",
  "data": {
    "token": "<jwt>",
    "user": { "_id": "...", "name": "Jane Doe", "email": "...", "role": "analyst" }
  }
}
```

---

#### Login
```
POST /api/auth/login
```
Body:
```json
{
  "email": "jane@example.com",
  "password": "secure123"
}
```
Response `200`: same shape as register.

---

#### Get Current User
```
GET /api/auth/me
Authorization: Bearer <token>
```
Response `200`: returns the authenticated user's profile.

---

### Users

> All user routes require `Authorization: Bearer <token>` with **admin** role.

#### List Users
```
GET /api/users?page=1&limit=10&role=analyst&status=active&search=jane
```

#### Get User by ID
```
GET /api/users/:id
```

#### Update User
```
PATCH /api/users/:id
```
Body (all optional):
```json
{
  "name": "Updated Name",
  "role": "analyst",
  "status": "inactive"
}
```

#### Delete User (Soft Delete)
```
DELETE /api/users/:id
```
Marks user as deleted and inactive. Does not remove from database.

---

### Transactions

> Requires authentication. Role restrictions apply per operation (see access matrix).

#### List Transactions
```
GET /api/transactions
```
Query parameters:

| Parameter   | Type   | Description                            |
|-------------|--------|----------------------------------------|
| `page`      | number | Page number (default: 1)               |
| `limit`     | number | Results per page (default: 10, max: 100)|
| `type`      | string | Filter by `income` or `expense`        |
| `category`  | string | Filter by category name                |
| `startDate` | string | ISO date — filter from this date       |
| `endDate`   | string | ISO date — filter until this date      |
| `search`    | string | Search in notes field                  |
| `sortBy`    | string | Sort field (default: `date`)           |
| `order`     | string | `asc` or `desc` (default: `desc`)      |

#### Get Transaction by ID
```
GET /api/transactions/:id
```

#### Create Transaction (Admin only)
```
POST /api/transactions
```
Body:
```json
{
  "amount": 3500.00,
  "type": "income",
  "category": "salary",
  "date": "2024-04-01",
  "notes": "April salary"
}
```

Valid categories: `salary`, `freelance`, `investment`, `gift`, `food`, `transport`, `utilities`, `healthcare`, `entertainment`, `education`, `shopping`, `rent`, `insurance`, `tax`, `other`

#### Update Transaction (Admin only)
```
PATCH /api/transactions/:id
```
Body: any subset of transaction fields.

#### Delete Transaction (Admin only, Soft Delete)
```
DELETE /api/transactions/:id
```

---

### Dashboard

> Requires `analyst` or `admin` role. Viewers are not permitted.

#### Financial Summary
```
GET /api/dashboard/summary?startDate=2024-01-01&endDate=2024-12-31
```
Response:
```json
{
  "data": {
    "summary": {
      "totalIncome": 45000,
      "totalExpenses": 12300,
      "netBalance": 32700,
      "totalRecords": 38
    }
  }
}
```

#### Category Totals
```
GET /api/dashboard/categories?type=expense&startDate=2024-01-01&endDate=2024-12-31
```
Response:
```json
{
  "data": {
    "categories": [
      { "category": "rent", "type": "expense", "total": 5000, "count": 5 },
      { "category": "food", "type": "expense", "total": 1200, "count": 12 }
    ]
  }
}
```

#### Monthly Trends
```
GET /api/dashboard/trends?year=2024
```
Response:
```json
{
  "data": {
    "trends": [
      { "month": 1, "type": "income", "total": 5000, "count": 2 },
      { "month": 1, "type": "expense", "total": 1200, "count": 5 }
    ]
  }
}
```

#### Recent Activity
```
GET /api/dashboard/recent?limit=5
```
Returns the most recently created transactions.

---

## Access Control Matrix

| Endpoint                        | Viewer | Analyst | Admin |
|---------------------------------|--------|---------|-------|
| POST /auth/register             | ✅     | ✅      | ✅    |
| POST /auth/login                | ✅     | ✅      | ✅    |
| GET /auth/me                    | ✅     | ✅      | ✅    |
| GET /users                      | ❌     | ❌      | ✅    |
| PATCH /users/:id                | ❌     | ❌      | ✅    |
| DELETE /users/:id               | ❌     | ❌      | ✅    |
| GET /transactions               | ✅     | ✅      | ✅    |
| GET /transactions/:id           | ✅     | ✅      | ✅    |
| POST /transactions              | ❌     | ❌      | ✅    |
| PATCH /transactions/:id         | ❌     | ❌      | ✅    |
| DELETE /transactions/:id        | ❌     | ❌      | ✅    |
| GET /dashboard/summary          | ❌     | ✅      | ✅    |
| GET /dashboard/categories       | ❌     | ✅      | ✅    |
| GET /dashboard/trends           | ❌     | ✅      | ✅    |
| GET /dashboard/recent           | ❌     | ✅      | ✅    |

---

## Optional Features Implemented

| Feature            | Details                                                              |
|--------------------|----------------------------------------------------------------------|
| JWT Authentication | Tokens signed with HS256, 7-day expiry, verified on every protected route |
| Pagination         | All list endpoints support `page` + `limit` with total/totalPages meta |
| Search Support     | User list supports name/email search; transactions support notes search |
| Soft Delete        | Both users and transactions are soft-deleted (`isDeleted`, `deletedAt`) |
| Rate Limiting      | 100 req/15min globally; 10 req/15min on auth routes                 |
| Integration Tests  | 30+ test cases across auth, transactions, and dashboard             |

---

## Design Decisions & Tradeoffs

**MongoDB over a relational DB**
Financial records here are self-contained documents. MongoDB's aggregation pipeline is expressive and efficient for dashboard queries (grouping, summing, trending) without requiring complex JOINs. If the system were to grow into double-entry bookkeeping or strong referential integrity requirements, PostgreSQL would be a stronger choice.

**Soft Delete**
Records and users are never permanently removed. This supports audit trails, data recovery, and regulatory compliance patterns. A `isDeleted: false` query filter is applied globally via Mongoose middleware so deleted records are invisible to normal queries by default.

**Service Layer**
Business logic is in service files, not controllers. Controllers are intentionally thin — they parse the request and hand off to services. This makes services independently testable and keeps route handlers readable.

**Role enforcement at route level**
`restrictTo()` middleware is applied at the route definition rather than inside controller logic. This makes access control visible and auditable by just reading the route file, rather than having to trace into controller code.

**`catchAsync` wrapper**
All async controllers are wrapped with `catchAsync` so unhandled promise rejections are forwarded to the global error handler automatically, avoiding `try/catch` repetition.

**Consistent error formatting**
A single `globalErrorHandler` middleware converts Mongoose errors (CastError, ValidationError, duplicate key) into clean, user-facing `AppError` instances. In development, full stack traces are returned; in production, only safe messages are exposed.

---

## Assumptions

- A single user can hold one role at a time. There is no role inheritance or multi-role support.
- Analysts can read all transactions created by any user, not just their own. This is appropriate for a finance team context.
- Viewers exist as a read-only stakeholder role (e.g. external auditors or executives who need to see records but not insights).
- Transaction amounts are stored in a single currency. Currency conversion is out of scope.
- There is no file upload or attachment support for transaction receipts.
- Deleted records are excluded from all standard queries but remain in the database for potential audit recovery.
"# Finance-Backend" 
