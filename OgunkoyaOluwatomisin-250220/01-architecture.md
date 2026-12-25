# 01 — Architecture: Layers, Components & Technology Choices

**Project:** InvenTrack — Web-based Inventory Management Platform
**Author:** Member One
**Scope:** Architectural layer and step, backend components, and technology justification (BU-SEN 209, Week 5).

---

## 1. Architectural Layer and Step

### 1.1 Layer

InvenTrack follows a **three-tier architecture**:

| Tier | Responsibility | InvenTrack mapping |
|---|---|---|
| **Presentation** | User interface and client apps | Web dashboard (React); future mobile clients |
| **Application (backend)** | Business logic, auth, API, middleware | Node.js API server (the focus of this document) |
| **Data** | Persistent storage | Single relational database (PostgreSQL) |

The PRD mandates that clients never connect directly to the database and that all operations are abstracted behind API authorization layers. A three-tier separation enforces exactly that: the presentation tier talks only to the application tier, and the application tier is the sole owner of the data tier.

### 1.2 Step

This document sits at the **logical / component design step** of the architectural process. At this step we:

- identify the layers and their boundaries,
- decompose the backend into its constituent components,
- justify the technology choices against the PRD's functional and non-functional requirements.

We are **not** yet at the deployment / infrastructure step (hosting, scaling topology).

---

## 2. Backend Components

The backend is decomposed into the following components. Each maps directly to a requirement in the PRD.

### 2.1 API Layer (Entry Point)
- Single HTTP entry point for all clients (web dashboard, future mobile apps).
- Routes requests to the appropriate service.
- Enforces the PRD rule that clients never touch the database directly.

### 2.2 Centralized Middleware
- Runs on **every** incoming request before route execution, as required by the NFRs.
- Responsibilities:
  - **Logging** — request/access logging.
  - **Credential validation** — verifies the JWT on every restricted request.
  - **Payload sanitization** — input sanitization before any route logic runs.

### 2.3 Authentication & Session Module
- Email + password authentication.
- Passwords stored as **salted hashes** (never plain text).
- Issues a **signed JWT** on successful login.
- Stateless session verification on each restricted request.

### 2.4 Role-Based Access Control (RBAC) Module
- Distinguishes roles: **admin / merchant** (write access) vs. **customer / public** (read-only).
- Restricts catalog modifications (create, update unit cost, change thresholds, delete) to authenticated merchant/admin accounts.
- Restricts public accounts to read-only catalog queries.

### 2.5 Inventory CRUD Service
- Full Create, Read, Update, Delete for inventory records.
- Stock updates recalculate total quantities in real time and persist state to the database.

### 2.6 Transactional Stock Adjustment Service
- Processes orders and returns **atomically** within a transactional boundary.
- Prevents race conditions and duplicate record mutations (e.g., two concurrent orders decrementing the same item).

### 2.7 Analytics Service (Single-Pass Valuation & Alerts)
- Executes a **single-pass** algorithm over the inventory dataset to simultaneously compute:
  - total monetary value: Σ (price × quantity),
  - count of low-stock items (quantity < 5).
- Uses **O(1) hash lookups** rather than nested linear iteration, per the PRD's computational-efficiency requirement.
- Flags items below the low-stock threshold.

### 2.8 Data Access Layer
- The only component that talks to the database.
- Abstracted behind the API authorization layer (no client database connections, no schema exposure).
- Implemented via a typed ORM/query layer (Prisma) to keep transactional operations explicit.

---

## 3. Reasons for Technology Choices

Each choice below states the **decision** and the **reason**, tied to a PRD requirement.

### 3.1 Backend Runtime — Node.js
- **Decision:** Node.js runtime with asynchronous event processing.
- **Reason:** The PRD's NFR explicitly requires a Node.js runtime for concurrent request handling. Node's non-blocking event loop suits I/O-heavy inventory operations (DB reads/writes) and supports the **<200ms stock-update latency** target. One language (JavaScript/TypeScript) across frontend and backend also simplifies the stack.

### 3.2 Authentication — JWT + Salted Password Hashing
- **Decision:** Signed JWT on login; salted password hashes at rest.
- **Reason:** JWT enables **stateless** verification on every restricted request — no server-side session store needed, which fits the availability and scaling goals. Salted hashing satisfies the NFR that passwords are never stored in plain text. Together they support the business goal of **zero unauthorized privilege-escalation incidents**.

### 3.3 Security Boundary — Centralized Middleware
- **Decision:** One centralized middleware checkpoint for all requests.
- **Reason:** The NFR requires every request to pass through centralized checkpoints for logging, credential validation, and sanitization. Centralizing this logic gives one auditable security boundary instead of scattered per-route checks — easier to defend and maintain.

### 3.4 Stock Updates — Transactional / Atomic Access
- **Decision:** All stock adjustments run inside a database transaction.
- **Reason:** The PRD requires atomic stock updates within a transactional boundary to prevent race conditions and duplicate mutations. This drives the choice of a **relational database with ACID transactions** (PostgreSQL) rather than a non-transactional store.

### 3.5 Database Engine — PostgreSQL
- **Decision:** PostgreSQL as the single relational database.
- **Reason:** ACID transactions directly satisfy the transactional-stock-adjustment requirement. The relational schema fits the structured data (users, products, stock records, orders). It is the most popular open-source relational DB — well-documented, widely hosted, and easy to defend.

### 3.6 Frontend — React
- **Decision:** React for the web dashboard.
- **Reason:** Most popular web UI library; well-suited to the dashboard views (catalog, alerts, valuation summary). Out of scope beyond noting it is the presentation-tier choice.

### 3.7 ORM / Query Layer — Prisma
- **Decision:** Prisma as the typed query layer.
- **Reason:** Makes transactional operations explicit and keeps the data layer abstracted behind the API. Keeps the O(1) lookup and transaction logic clean and defensible.

---
