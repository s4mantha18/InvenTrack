# InvenTrack: Architecture Decisions

Proposed decisions, 24 December 2026. Assumptions: a small team, an MVP budget and users mainly in Nigeria.

## 1. System shape

Decision: a modular monolith. One Node.js API with separate internal modules, one PostgreSQL database, and clients that connect only through the API.

```
Web dashboard (mobile app later)
        |  HTTPS / REST
Node.js API
  middleware: logging -> login check -> role check -> input validation
  modules: auth, catalog, stock, analytics
        |  private network
PostgreSQL database
```

### Reasons

- Stock adjustments must be atomic. This is simple with one app and one database, and much harder across microservices.
- The PRD asks for centralized middleware and a single database shared by web and mobile clients.
- There is less to deploy, monitor and pay for, and fewer network hops against the 200 ms target.
- A module, such as future AI forecasting, can be split out if it needs to scale separately.

## 2. Database and hosting

Database: PostgreSQL, for transactions, exact decimal money (NUMERIC) and constraints such as quantity >= 0. Core tables: users, items and stock_movements.

Hosting: Render, Frankfurt region, the closest of Render’s five regions to Nigeria. Put the API and database in the same region.

| **Piece** | **Plan**               | **Cost per month (USD)**           |
|-----------|------------------------|------------------------------------|
| API       | Starter web service    | $7                                |
| Database  | Smallest paid Postgres | $6, plus $0.30 per GB of storage |
| Dashboard | Static site            | Free                               |

Prices are from third-party articles found in December 2026. Confirm them on Render’s pricing page before budgeting.

- Do not keep real data on the free database, which expires 30 days after creation.
- Paid databases include point-in-time recovery.
- The starting setup does not guarantee 99.9% availability (about 43 minutes of downtime in a 30-day month). Automatic database failover requires a Pro or Accelerated database instance, which costs considerably more. A second API instance is also advisable.
- Launch small, monitor uptime, and upgrade before merchants depend on the service.

## 3. Build or buy

| **Capability**                                          | **Decision**                           | **Reason**                        |
|---------------------------------------------------------|----------------------------------------|-----------------------------------|
| Catalog CRUD and dashboard                              | Build                                  | Core product                      |
| Atomic stock adjustments                                | Build                                  | Core business logic               |
| Role permissions                                        | Build                                  | Specific to InvenTrack            |
| Low-stock flags and valuation                           | Build                                  | Simple, central calculations      |
| Password hashing and JWT                                | Use libraries (argon2, jose)           | Never write your own cryptography |
| Input validation and database toolkit                   | Use libraries (zod; Prisma or Drizzle) | Mature, saves time                |
| Hosting, database, backups                              | Buy (Render)                           | Less operational work             |
| Password reset email, error tracking, uptime monitoring | Buy                                    | Not a differentiator              |

Login is the closest call. Build it with the libraries above because the PRD specifies password hashing and JWTs. If that is not a fixed requirement, a managed service such as Supabase Auth or Clerk means less security work.

## 4. Recommended PRD changes

- Threshold: store a reorder threshold per item, defaulting to 5, instead of a fixed quantity < 5.
- Customer orders: customers are described as placing orders but limited to read-only access. Leave customer ordering out of the MVP.
- Valuation: one SQL query with SUM and COUNT is enough. Hash lookups add nothing here.
- Latency: define the 200 ms target as server processing time.
- Duplicates: give each stock adjustment a unique request ID so a retry is not applied twice.
- Audit log: record stock movements from the start, even if the history screen waits for Phase 2.

## 5. Proposed answers to open questions

- Locations: a single warehouse for the MVP.
- Supplier alerts: dashboard notifications only.
- Scanners: manual search for the MVP.
