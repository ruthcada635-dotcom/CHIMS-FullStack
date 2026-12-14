# Barangay Lupi Community Health Information Management System (CHIMS)

Barangay Lupi CHIMS is a web-based system designed to help manage health-related records and information in Barangay Lupi. It includes features for managing residents, senior citizens, health consultations, medicines, inventory, and other health center information.

The system has three main workspaces: Public, Administrator, and Barangay Health Worker (BHW). Each workspace has different features depending on the user's role.

## Features

- **Public Information Portal** – Displays health center information, operating hours, health programs, and published announcements.
- **Staff Login** – Provides secure login for administrators and BHW personnel.
- **Resident Management** – Allows staff to register, view, update, and archive resident records.
- **Senior Citizen Management** – Maintains senior citizen records linked to registered residents.
- **Health Consultation Management** – Records and manages resident consultations.
- **Medicine Management** – Maintains the medicine list and available stock.
- **Medicine Distribution** – Records distributed medicines and their recipients.
- **Prescription Verification** – Records prescription verification when required.
- **Inventory Management** – Tracks medicine batches, stock receipts, distributions, and inventory transactions.
- **Health Program Management** – Allows administrators to manage community health programs.
- **Announcement Management** – Allows administrators to publish and manage announcements.
- **Health Center Information** – Stores and updates health center details and operating hours.
- **User Account Management** – Allows administrators to create and manage staff accounts.

Medicine stock receipts and distributions use database transactions to keep inventory records consistent. The system also checks available stock before recording a distribution.

Archived residents are marked as inactive instead of being permanently deleted. Inventory transaction records can be viewed but cannot be edited through the application.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Database Hosting | Supabase |
| Authentication | bcrypt, JSON Web Tokens |
| API Testing | Postman |
| Deployment | Vercel |

## Requirements

- Node.js 20 or newer
- npm
- A Supabase PostgreSQL project or compatible PostgreSQL database
- Git

## Installation and Setup

### 1. Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/ruthcada635-dotcom/CHIMS.git
cd CHIMS
```

Open the project folder in VS Code.

### 2. Set Up the Database

Open the Supabase project and go to **SQL Editor**.

For a new or empty database, run:

```text
database/setup_new_database.sql
```

This creates the 12 CHIMS tables, their relationships, and fictional sample records.

If sample records are not needed, run:

```text
database/supabase_schema.sql
```

**Note:** Do not run the setup script over an existing database schema. If using an existing database, create a backup first. The `database/migrate_bigint_to_integer.sql` file is provided for databases that still use BIGINT columns. Review it before running the migration.

### 3. Configure Environment Variables

Create the environment files using the provided examples.

Copy `server/.env.example` and rename the copy to `server/.env`.

Add the required values:

```env
PORT=5000
DATABASE_URL=your_supabase_connection_string
JWT_SECRET=your_secure_random_secret
CLIENT_URL=http://localhost:5173
```

The variables are used for the backend port, database connection, authentication secret, and frontend access.

A random JWT secret can be generated using:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

For the frontend, copy `client/.env.example` and rename the copy to `client/.env`.

The default API address is:

```env
VITE_API_URL=http://localhost:5000
```

**Important:** Actual `.env` files contain private credentials and should never be uploaded to GitHub or shared publicly.

### 4. Install Dependencies

Open a terminal in the main project folder and run:

```bash
npm run install:all
```

### 5. Run the Application

Start the application using:

```bash
npm run dev
```

Once running, access the application through:

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| API Health Check | http://localhost:5000/api/health |

The API health check can be used to check the backend and database connection.

## Creating the First Administrator Account

After setting up the database, create the first administrator account.

In the project root, open a terminal and run:

```bash
cd server
node scripts/create-admin.js
```

The script will ask for the administrator's name, username, and password. The password is stored as a bcrypt hash.

Once created, the administrator can log in through the **Staff Login** page and create additional accounts through the User Accounts module.

For BHW accounts, use the database role `staff`.

## Database Tables

The system uses the following 12 tables:

| Table | Purpose |
|---|---|
| `APP_USER` | Stores administrator and staff accounts. |
| `RESIDENT` | Stores resident information. |
| `SENIOR_CITIZEN` | Stores senior citizen records linked to residents. |
| `HEALTH_CONSULTATION` | Stores health consultation records. |
| `MEDICINE` | Stores the medicine catalog. |
| `MEDICINE_BATCH` | Tracks medicine batches and stock quantities. |
| `MEDICINE_DISTRIBUTION` | Records distributed medicines and recipients. |
| `PRESCRIPTION_VERIFICATION` | Stores prescription verification records. |
| `INVENTORY_TRANSACTION` | Keeps track of inventory transactions. |
| `HEALTH_PROGRAM` | Stores community health programs. |
| `ANNOUNCEMENT` | Stores public announcements. |
| `HEALTH_CENTER_INFO` | Stores health center details and operating hours. |

## User Roles and Permissions

### Public Visitors
- View health center information and operating hours.
- View published announcements.
- View active health programs.

Public visitors cannot access private resident, consultation, staff, prescription, or inventory records.

### Barangay Health Worker (BHW)

The database uses the role `staff`, which appears as BHW in the application.

BHW personnel can:
- Register and update residents.
- Manage senior citizen records.
- Record health consultations.
- Record medicine distributions.
- View medicines and medicine batches.
- View inventory transaction history.
- View health programs, announcements, and health center information.

Some modules, such as medicine management and inventory history, are read-only for BHW accounts.

### Administrator

Administrators have access to all BHW features, along with additional permissions to:
- Create and manage staff accounts.
- Manage the medicine catalog.
- Receive and manage medicine stock.
- Manage announcements.
- Update health center information.

Access to restricted features is also checked by the backend API.

## Deployment

The application is prepared for deployment using Vercel, with Supabase handling the PostgreSQL database.

The frontend and backend are deployed as separate Vercel projects.

**Frontend**
- Import the CHIMS GitHub repository into Vercel.
- Set the Root Directory to `client`.
- Add `VITE_API_URL` using the deployed backend API address.
- Deploy the project.

**Backend**
- Import the same GitHub repository as another Vercel project.
- Set the Root Directory to `server`.
- Add the required environment variables:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `CLIENT_URL` using the deployed frontend URL.
- Deploy the backend and check its API health endpoint.

The Vercel configuration files are included in the project. The deployment settings should be checked before making the application publicly available.

The health center database does not have a separate field for its current open or closed status. Because of this, the public page displays the saved operating hours instead of showing an unverified live status.

## Notes and Limitations

Barangay Lupi CHIMS is an academic project intended for learning and demonstration purposes. It is not a certified clinical records system.

Fictional records should be used when demonstrating the application. Before using actual resident or patient information, proper privacy and security measures, backups, and access controls should be established.

Never upload actual `.env` files or expose database credentials and authentication secrets.
