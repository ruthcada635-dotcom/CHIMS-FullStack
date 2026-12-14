# Barangay Lupi Community Health Information Management System (CHIMS)

Barangay Lupi CHIMS is a web-based system that helps manage health-related records in Barangay Lupi: residents, senior citizens, consultations, medicines, inventory, health programs, and announcements. It was built for **WS1 (Web Systems and Technologies)** as a full-stack CRUD project on top of our Database course project.

**Major table (full CRUD):** `Resident`
**Live app:** https://chims-full-stack-client.vercel.app/
**Live API:** `https://chims-full-stack-server.vercel.app/api/health (health check: `/api/health`)
**GitHub:** https://github.com/ruthcada635-dotcom/CHIMS-FullStack
> Demo accounts: use fictional data only. Credentials are shared with the instructor in Classroom, not in this repository.

---

## Team and Roles

| Member | Role | Main contributions |
|---|---|---|
| Ruth Angella Cada | Project Lead, Front End, Back End, Database, Deployment, Documentation and Testing | Shared work with Maya on every part of the system: React pages, forms and validation; Express API, authentication and role checks; safe SQL; MySQL to PostgreSQL conversion and Supabase setup; Vercel deployment; README and testing |
| Maya Pendon | Front End, Back End, Database, Deployment, Documentation and Testing | Shared work with Ruth on every part of the system: React pages, forms and validation; Express API, authentication and role checks; safe SQL; MySQL to PostgreSQL conversion and Supabase setup; Vercel deployment; README and testing |

---

## Features

The system has three workspaces: **Public**, **Administrator**, and **Barangay Health Worker (BHW)**.

- **Public Information Portal**: health center information, operating hours, health programs, published announcements, and medicine availability.
- **Staff Login**: secure login for administrators and BHW personnel (bcrypt + JSON Web Tokens).
- **Resident Management (major table)**: list, search, filter (Active / Archived), add, edit, archive, restore, and permanently delete resident records.
- **Senior Citizen Management**: records linked to registered residents.
- **Health Consultation Management**: records and manages resident consultations.
- **Medicine Management**: medicine catalog and available stock.
- **Medicine Distribution and Prescription Verification**: records distributed medicines and checks prescription references when required.
- **Inventory Management**: medicine batches, stock receipts, and read-only inventory transactions.
- **Health Program and Announcement Management**: administrators publish and manage community programs and announcements.
- **Health Center Information**: stores and updates center details and operating hours.
- **User Account Management**: administrators create and manage staff accounts.

Stock receipts and distributions use database transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) with row locking so inventory stays consistent, and the system checks available stock before recording a distribution. Archived residents are marked inactive instead of being deleted, which keeps linked health records intact. Inventory transactions can be viewed but not edited.

---

## Technologies Used

| Component | Technology |
|---|---|
| Front end | React 19, Vite, lucide-react |
| Back end | Node.js, Express 5 |
| Database | PostgreSQL |
| Database hosting | Supabase (Transaction pooler, port 6543) |
| Authentication | bcryptjs, JSON Web Tokens |
| API testing | Postman |
| Deployment | Vercel (two projects: `client` and `server`) |

Supabase is used only as the database. All CRUD goes through our own Express API. We do not use `@supabase/supabase-js` or the Supabase anon key in React.

---

## Major Table: `resident`

The `resident` table is the main record the health center adds to every day. It gets full CRUD. Supporting tables (such as `app_user`) are used for the `registered_by` link and are managed separately.

| Column | Type | Rules |
|---|---|---|
| `resident_id` | INTEGER, identity | Primary key, auto-generated |
| `registered_by` | INTEGER | Foreign key to `app_user(user_id)`. Set by the server from the logged-in user. |
| `household_code` | VARCHAR(50) | Optional |
| `full_name` | VARCHAR(150) | Required |
| `birth_date` | DATE | Required by the app, valid date, cannot be in the future |
| `sex` | VARCHAR(30) | Required, must be `Male`, `Female`, or `Other` (checked by the app and the API) |
| `contact_number` | VARCHAR(30) | Optional |
| `purok` | VARCHAR(80) | Required by the app |
| `is_active` | BOOLEAN | Default `TRUE`. `FALSE` means archived. |

The sample data includes 15 fictional residents.

---

## API Routes

All routes except `/`, `/api/health`, `/api/auth/login`, and `/api/public/overview` require a valid JWT in the `Authorization: Bearer <token>` header. Errors return JSON in the form `{ "error": "message" }`.

### Resident routes (major table)

| Method | Route | Purpose | Success | Errors |
|---|---|---|---|---|
| GET | `/api/residents` | List residents. Accepts `?q=` (search) and `?status=active\|archived` | 200 + array | 400, 401, 403, 500 |
| GET | `/api/residents/:id` | One resident | 200 + object | 400, 401, 404, 500 |
| POST | `/api/residents` | Create a resident | 201 + new record | 400, 401, 403, 500 |
| PUT | `/api/residents/:id` | Update a resident | 200 + updated record | 400, 401, 404, 500 |
| DELETE | `/api/residents/:id` | Archive a resident (admin only) | 204, no body | 400, 403, 404, 500 |
| POST | `/api/residents/:id/restore` | Restore an archived resident (admin only) | 200 + object | 400, 403, 404, 500 |
| DELETE | `/api/residents/:id/permanent` | Permanently delete an archived resident (admin only) | 204, no body | 400, 403, 404, 409, 500 |

### Other routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | API and database health check |
| POST | `/api/auth/login` | Staff login, returns a token |
| GET | `/api/auth/me` | Current logged-in user |
| GET | `/api/public/overview` | Public center info, programs, announcements, medicine availability |
| GET | `/api/dashboard/summary` | Dashboard counts (staff only) |
| GET, GET one, POST, PUT | `/api/:module` and `/api/:module/:id` | Same pattern for `seniors`, `consultations`, `medicines`, `programs`, `announcements`, `center`, `verifications`, `transactions` (read-only), `batches` and `distributions` (workflow only), and `users` (admin) |
| DELETE | `/api/announcements/:id` | Delete an announcement (admin only) |
| POST | `/api/users/create` | Create a staff account (admin only) |
| POST | `/api/inventory/stock-in` | Receive stock and create an inventory transaction |
| POST | `/api/inventory/distribute` | Distribute medicine, reduce stock, record verification |

Module names are checked against a fixed allowlist in `server/config/resources.js`. Request values are never used as table or column names.

---

## Security Summary

- **SR1** Every value in every query goes through `pool.query(sql, [values])` with `$1, $2` placeholders. Table and column names come only from the hardcoded allowlist.
- **SR2** Credentials live in environment variables. `.env` is in `.gitignore` and `.env.example` is committed with no real values.
- **SR3** The server validates every POST and PUT, even when the browser has already checked.
- **SR4** React renders user data as normal `{value}` output only. `dangerouslySetInnerHTML` is not used.
- **SR5** Users see short, generic error messages. Details are written to the server log with `console.error`.
- **SR6** Every `/:id` is checked to be a positive whole number before it reaches SQL.
- **SR7** The deployed database password is unique and is not shared publicly.
- Role checks (`admin` and `staff`/BHW) run on the server, not only in the interface. Passwords are stored as bcrypt hashes. Tokens expire after 8 hours, and the account's current role and status are re-checked on every request.

---

## Requirements

- Node.js 20 or newer
- npm
- A Supabase PostgreSQL project (or any compatible PostgreSQL database)
- Git

## Installation and Setup (Run Locally)

### 1. Clone the repository

```bash
git clone https://github.com/ruthcada635-dotcom/CHIMS.git
cd CHIMS
```

### 2. Set up the database

Open your Supabase project, go to **SQL Editor**, and run one of these on an **empty** database:

| File | Use |
|---|---|
| `database/setup_new_database.sql` | Creates the 12 tables, relationships, fictional sample data, and resets the ID counters |
| `database/supabase_schema.sql` | Creates the 12 tables only, with no sample data |

`database/db_project.sql` is the original MySQL export from our Database project, kept as a record. `database/migrate_bigint_to_integer.sql` is only for databases that still use BIGINT columns. Review it before running it, and back up first.

### 3. Configure environment variables

Copy `server/.env.example` to `server/.env` and fill in the values. Copy `client/.env.example` to `client/.env`.

| File | Variable | Description |
|---|---|---|
| `server/.env` | `PORT` | API port (default `5000`) |
| `server/.env` | `DATABASE_URL` | Supabase **Transaction pooler** connection string (port 6543) |
| `server/.env` | `JWT_SECRET` | Long random secret used to sign login tokens |
| `server/.env` | `CLIENT_URL` | Allowed front-end URL for CORS (`http://localhost:5173` locally) |
| `client/.env` | `VITE_API_URL` | API base URL (`http://localhost:5000` locally), no trailing slash or `/api` |

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never upload real `.env` files or share database credentials or secrets.

### 4. Install dependencies

```bash
npm run install:all
```

### 5. Run the application

```bash
npm run dev
```

| Service | Address |
|---|---|
| Front end | http://localhost:5173 |
| Back end API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |

### 6. Create the first administrator account

```bash
cd server
node scripts/create-admin.js
```

The script asks for a name, username, and password, and stores the password as a bcrypt hash. The administrator can then log in and create more accounts under **User Accounts**. BHW accounts use the database role `staff`.

---

## Deployment (Vercel + Supabase)

The front end and back end are deployed as **two separate Vercel projects** from the same GitHub repository. The database is on Supabase.

**1. Server project**
- Root Directory: `server`
- Environment variables: `DATABASE_URL` (Transaction pooler URI), `JWT_SECRET`, `CLIENT_URL` (the deployed client URL, with no trailing slash)
- After deploying, open `/api/health` and confirm `status: ok`.

**2. Client project**
- Root Directory: `client`
- Environment variable: `VITE_API_URL` (the deployed API URL, with no trailing slash or `/api`)
- `client/vercel.json` rewrites all routes to `index.html` so refreshing a page does not return a 404.

**3.** After the client URL exists, add it as `CLIENT_URL` on the server project and **redeploy the server**.

**Note:** Supabase Free projects pause after a week of low activity. Before using or presenting the app, open the Supabase dashboard and click **Resume project** if it says Paused.

---

## Changes from the Database Project

Our original schema was written for MySQL. To run on Supabase (PostgreSQL), we made these changes in `database/supabase_schema.sql`. The original is kept in `database/db_project.sql`.

| MySQL (original) | PostgreSQL (Supabase) | Reason |
|---|---|---|
| `INT UNSIGNED AUTO_INCREMENT` | `INTEGER GENERATED BY DEFAULT AS IDENTITY` | PostgreSQL has no `AUTO_INCREMENT` or `UNSIGNED` |
| `ENUM('admin','staff')` | `VARCHAR(10)` with `CHECK (role IN ('admin','staff'))` | PostgreSQL ENUM replaced by a CHECK constraint |
| `DATETIME` | `TIMESTAMP` | Equivalent type in PostgreSQL |
| `ENGINE=InnoDB`, `CREATE DATABASE`, `USE` | Removed | MySQL-only syntax |
| Inline `INDEX` inside `CREATE TABLE` | Separate `CREATE INDEX` statements | PostgreSQL syntax |
| Application-level checks | Row Level Security enabled on all tables | Blocks Supabase's public Data API. Only our Express API connects to the database. |
| Sample data with explicit IDs | `setval(...)` after the inserts | Resets ID counters so the next Add does not fail with a duplicate key |

Table names, column names, and relationships were kept. Business rules that used triggers or procedures in the design (such as stock checking) are implemented in Express routes with transactions.

---

## Screenshots


| View | Screenshot |
|---|---|
| Resident list with search | `![<img width="1911" height="1032" alt="Screenshot 2026-12-15 035947" src="https://github.com/user-attachments/assets/d6839bdc-82c1-465e-b6d1-04bf346ef709" />

| Add / Edit resident form (with a validation error) | <img width="1906" height="1016" alt="Screenshot 2026-12-15 040031" src="https://github.com/user-attachments/assets/61228122-3c43-4036-bcf2-ee268c67bf61" />

| Mobile view (360 px wide) | <img width="1913" height="1042" alt="Screenshot 2026-12-15 040140" src="https://github.com/user-attachments/assets/1425aff0-0585-4999-8c3c-c962b21824ad" />


---

## Testing

The manual test checklist is in `docs/TESTING.md`. It covers login, role permissions, resident create/edit/archive, stock receipt and distribution, validation errors, and mobile layout.

---

## Notes and Limitations

Barangay Lupi CHIMS is an academic project for learning and demonstration. It is not a certified clinical records system. Use fictional records when demonstrating the app. Before using real resident or patient data, proper privacy, security, backup, and access controls must be in place.
